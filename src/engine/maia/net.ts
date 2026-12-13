import { CONV_POLICY_MAP } from './tables';
import type { Conv, MaiaNet } from './pb';

const STRIDE = 112; // a 10x10 padded plane plus room for the last taps to read past its end

/** 3x3 convolution with zero padding on an 8x8 board. Tensors are [channel][rank][file] flattened. */
function conv3(x: Float32Array, inC: number, c: Conv, relu: boolean): Float32Array {
  // Pad each channel to 10x10 once. Then one tap is a single flat loop, which is far faster than rows of eight.
  const pad = new Float32Array(inC * STRIDE);
  const live: number[] = []; // most input planes are empty
  for (let ch = 0; ch < inC; ch++) {
    let any = false;
    for (let y = 0; y < 8; y++) for (let f = 0; f < 8; f++) { const v = x[ch * 64 + y * 8 + f]; if (v !== 0) { pad[ch * STRIDE + (y + 1) * 10 + f + 1] = v; any = true; } }
    if (any) live.push(ch);
  }
  const out = new Float32Array(c.out * 64);
  const acc = new Float32Array(80); // rank*10 + file; the two columns past file 7 are scratch
  for (let o = 0; o < c.out; o++) {
    acc.fill(c.b[o]);
    for (const ch of live) {
      const wi = (o * inC + ch) * 9;
      for (let ky = 0; ky < 3; ky++) {
        for (let kx = 0; kx < 3; kx++) {
          const w = c.w[wi + ky * 3 + kx];
          const src = ch * STRIDE + ky * 10 + kx;
          for (let p = 0; p < 80; p++) acc[p] += w * pad[src + p];
        }
      }
    }
    for (let y = 0; y < 8; y++) for (let f = 0; f < 8; f++) { const v = acc[y * 10 + f]; out[o * 64 + y * 8 + f] = relu && v < 0 ? 0 : v; }
  }
  return out;
}

const sigmoid = (v: number) => 1 / (1 + Math.exp(-v));

/** Squeeze and excite, then add the block's input and apply ReLU (lc0's converter: MakeSqueezeAndExcite, MakeConvBlock). */
function seAdd(x: Float32Array, skip: Float32Array, se: NonNullable<MaiaNet['blocks'][number]['se']>, filters: number): Float32Array {
  const mean = new Float32Array(filters);
  for (let c = 0; c < filters; c++) { let s = 0; for (let i = 0; i < 64; i++) s += x[c * 64 + i]; mean[c] = s / 64; }
  const hidden = se.b1.length;
  const h = new Float32Array(hidden);
  for (let j = 0; j < hidden; j++) { let s = se.b1[j]; for (let c = 0; c < filters; c++) s += se.w1[j * filters + c] * mean[c]; h[j] = s > 0 ? s : 0; }
  const g = new Float32Array(2 * filters);
  for (let k = 0; k < 2 * filters; k++) { let s = se.b2[k]; for (let j = 0; j < hidden; j++) s += se.w2[k * hidden + j] * h[j]; g[k] = s; }
  const out = new Float32Array(x.length);
  for (let c = 0; c < filters; c++) {
    const gate = sigmoid(g[c]);
    const beta = g[filters + c];
    for (let i = 0; i < 64; i++) { const v = gate * x[c * 64 + i] + beta + skip[c * 64 + i]; out[c * 64 + i] = v > 0 ? v : 0; }
  }
  return out;
}

/** Run the network on 112 input planes (112 x 64 numbers) and return one number for each of the 1858 moves. */
export function policyLogits(net: MaiaNet, planes: Float32Array): Float32Array {
  let x = conv3(planes, 112, net.input, true);
  for (const b of net.blocks) {
    const a = conv3(x, net.filters, b.c1, true);
    const c = conv3(a, net.filters, b.c2, !b.se);
    x = b.se ? seAdd(c, x, b.se, net.filters) : x;
  }
  const p = conv3(conv3(x, net.filters, net.policy1, true), net.filters, net.policy, false);
  const out = new Float32Array(1858);
  for (let i = 0; i < CONV_POLICY_MAP.length; i++) if (CONV_POLICY_MAP[i] >= 0) out[CONV_POLICY_MAP[i]] = p[i];
  return out;
}
