/// <reference lib="webworker" />
import { parseNet, type MaiaNet } from './pb';
import { policyLogits } from './net';

let net: MaiaNet | null = null;

/** The file is a gzip. A server may already have unpacked it on the way, so look at the first two bytes before unpacking. */
async function raw(buf: Uint8Array): Promise<Uint8Array> {
  if (buf[0] !== 0x1f || buf[1] !== 0x8b) return buf;
  return new Uint8Array(await new Response(new Blob([buf as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

self.addEventListener('message', async (e: MessageEvent<{ type: string; url?: string; id?: number; planes?: Float32Array }>) => {
  const m = e.data;
  try {
    if (m.type === 'load') {
      const res = await fetch(m.url!);
      if (!res.ok) throw new Error(`download ${res.status}`);
      net = parseNet(await raw(new Uint8Array(await res.arrayBuffer())));
      self.postMessage({ type: 'ready' });
    } else if (m.type === 'eval' && net) {
      const logits = policyLogits(net, m.planes!);
      self.postMessage({ type: 'logits', id: m.id, logits }, [logits.buffer]);
    }
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err) });
  }
});
