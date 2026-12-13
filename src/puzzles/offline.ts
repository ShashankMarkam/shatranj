import { loadIndex } from './store';

/** Fetch every puzzle theme once, so the service worker keeps them and puzzles work without internet. About 22 MB. */
export async function savePuzzlesOffline(onProgress: (done: number, total: number) => void): Promise<void> {
  const files = (await loadIndex()).themes.map((th) => th.file);
  let done = 0;
  for (const file of files) {
    const res = await fetch(`${import.meta.env.BASE_URL}puzzles/${file}`);
    if (!res.ok) throw new Error(`${file}: ${res.status}`);
    await res.arrayBuffer();
    onProgress(++done, files.length);
  }
}
