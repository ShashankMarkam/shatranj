// Reads a Leela Chess Zero network file (protobuf, gzipped) far enough to run its policy head. Field numbers are from lc0's proto/net.proto,
// batch-norm folding and the weight encodings are from lc0's network_legacy.cc and weights_adapter.cc (GPL-3.0). Maia networks are by CSSLab.

type Field = number | Uint8Array;
type Fields = Map<number, Field[]>;

/** Split one protobuf message into its fields: a number for varints, raw bytes for everything else. */
function fields(buf: Uint8Array): Fields {
  const out: Fields = new Map();
  let p = 0;
  const varint = (): number => {
    let v = 0;
    for (let shift = 0; ; shift += 7) {
      const b = buf[p++];
      v += (b & 0x7f) * 2 ** shift;
      if (b < 0x80) return v;
    }
  };
  while (p < buf.length) {
    const tag = varint();
    const no = Math.floor(tag / 8);
    const wire = tag % 8;
    let value: Field;
    if (wire === 0) value = varint();
    else if (wire === 2) { const n = varint(); value = buf.subarray(p, p + n); p += n; }
    else if (wire === 5) { value = buf.subarray(p, p + 4); p += 4; }
    else if (wire === 1) { value = buf.subarray(p, p + 8); p += 8; }
    else throw new Error(`unsupported protobuf wire type ${wire}`);
    (out.get(no) ?? out.set(no, []).get(no)!).push(value);
  }
  return out;
}

const bytes = (f: Fields, no: number): Uint8Array | undefined => f.get(no)?.[0] as Uint8Array | undefined;
const int = (f: Fields, no: number, dflt = 0): number => (f.get(no)?.[0] as number | undefined) ?? dflt;
const float = (b?: Uint8Array): number => (b ? new DataView(b.buffer, b.byteOffset, 4).getFloat32(0, true) : 0);

/** A layer's numbers. A missing encoding means LINEAR16, as in lc0. */
function layer(buf: Uint8Array | undefined): Float32Array {
  if (!buf) return new Float32Array(0);
  const f = fields(buf);
  const data = bytes(f, 3) ?? new Uint8Array(0);
  const enc = int(f, 4, 1);
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (enc === 1) { // LINEAR16: min * (1 - t) + max * t, with t = u / 65535
    const min = float(bytes(f, 1));
    const max = float(bytes(f, 2));
    const out = new Float32Array(data.length / 2);
    for (let i = 0; i < out.length; i++) { const t = view.getUint16(i * 2, true) / 0xffff; out[i] = min * (1 - t) + max * t; }
    return out;
  }
  if (enc === 4) { // FLOAT32
    const out = new Float32Array(data.length / 4);
    for (let i = 0; i < out.length; i++) out[i] = view.getFloat32(i * 4, true);
    return out;
  }
  throw new Error(`unsupported weight encoding ${enc}`);
}

/** A convolution with its batch norm folded in, so it is just weights [out][in][3 or 1][3 or 1] and a bias per output. */
export interface Conv { w: Float32Array; b: Float32Array; out: number }

function conv(buf: Uint8Array | undefined): Conv | null {
  if (!buf) return null;
  const f = fields(buf);
  const w = layer(bytes(f, 1));
  if (!w.length) return null;
  let b = layer(bytes(f, 2));
  const means = layer(bytes(f, 3));
  const stddivs = layer(bytes(f, 4));
  let gammas = layer(bytes(f, 5));
  let betas = layer(bytes(f, 6));
  if (!b.length) b = new Float32Array(means.length);
  if (means.length) {
    if (!betas.length) { betas = new Float32Array(means.length); gammas = new Float32Array(means.length).fill(1); }
    const outs = b.length;
    const per = w.length / outs;
    for (let o = 0; o < outs; o++) {
      const g = gammas[o] / Math.sqrt(stddivs[o] + 1e-5); // "stddivs" holds the variance
      for (let c = 0; c < per; c++) w[o * per + c] *= g;
      b[o] = -g * (means[o] - b[o]) + betas[o];
    }
  }
  return { w, b, out: b.length };
}

export interface Se { w1: Float32Array; b1: Float32Array; w2: Float32Array; b2: Float32Array }
export interface Block { c1: Conv; c2: Conv; se: Se | null }
export interface MaiaNet {
  filters: number;
  input: Conv;
  blocks: Block[];
  /** Convolutional policy head: two convolutions, then 80 planes x 64 squares. */
  policy1: Conv;
  policy: Conv;
}

/** Parse the raw (already gunzipped) bytes of a network file. Throws if it is not the kind of network this code can run. */
export function parseNet(raw: Uint8Array): MaiaNet {
  const net = fields(raw);
  const fmt = fields(bytes(fields(bytes(net, 4) ?? new Uint8Array(0)), 2) ?? new Uint8Array(0)); // Format.network_format
  const input = int(fmt, 1, 1), network = int(fmt, 3, 1), policyFmt = int(fmt, 4, 1), activation = int(fmt, 7, 0);
  if (input !== 1) throw new Error(`unsupported input format ${input}`);
  if (network !== 2 && network !== 4) throw new Error(`unsupported network structure ${network}`);
  if (policyFmt !== 2) throw new Error(`unsupported policy format ${policyFmt}`);
  if (activation !== 0) throw new Error(`unsupported activation ${activation}`);
  const w = fields(bytes(net, 10)!);
  const inputConv = conv(bytes(w, 1))!; // Weights.input = 1
  const filters = inputConv.out;
  const blocks: Block[] = (w.get(2) as Uint8Array[]).map((r) => {
    const rf = fields(r);
    const seBuf = bytes(rf, 3);
    let se: Se | null = null;
    if (seBuf) { const s = fields(seBuf); se = { w1: layer(bytes(s, 1)), b1: layer(bytes(s, 2)), w2: layer(bytes(s, 3)), b2: layer(bytes(s, 4)) }; }
    return { c1: conv(bytes(rf, 1))!, c2: conv(bytes(rf, 2))!, se };
  });
  return { filters, input: inputConv, blocks, policy1: conv(bytes(w, 11))!, policy: conv(bytes(w, 3))! };
}
