"""Records Sheru's lines with the open Kokoro voice "am_michael" (Apache-2.0), on this PC.

    node scripts/voice-lines.mjs
    python scripts/voice-record.py <folder with kokoro-v1.0.onnx and voices-v1.0.bin> [part] [parts]
    node scripts/voice-lines.mjs --index

Needs: pip install kokoro-onnx, and ffmpeg. Finished lines are skipped, so it can be stopped and started again.
"""
import json, os, re, subprocess, sys
from pathlib import Path
import numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro

model, part, parts = Path(sys.argv[1]), int(sys.argv[2]) if len(sys.argv) > 2 else 0, int(sys.argv[3]) if len(sys.argv) > 3 else 1
out = Path(__file__).resolve().parent.parent / 'public' / 'voice'
todo = json.loads(Path('D:/shatranj-shala-data/voice/todo.json').read_text(encoding='utf8'))[part::parts]
opt = ort.SessionOptions(); opt.intra_op_num_threads = max(2, (os.cpu_count() or 4) // (parts + 1))
k = Kokoro.from_session(ort.InferenceSession(str(model / 'kokoro-v1.0.onnx'), opt, providers=['CPUExecutionProvider']), str(model / 'voices-v1.0.bin'))
SOUNDS = {'A': 'ˈeɪ', 'Shatranj': 'ʃətɹˈʌnʤ', 'Sheru': 'ʃˈɛɹu', 'en passant': 'ˌɑn pæsˈɑnt'}
BOB = k.tokenizer.phonemize('Bob', 'en-us').strip()

def phonemes(say):
    marks = re.findall(r'‹(.+?)›', say)
    ph = k.tokenizer.phonemize(re.sub(r'‹.+?›', 'Bob', say), 'en-us')
    bob = BOB if ph.count(BOB) >= len(marks) else BOB.replace('ˈ', '')
    if ph.count(bob) < len(marks): raise ValueError(f'lost a word in {say!r}: {ph}')
    for m in marks: ph = ph.replace(bob, SOUNDS[m], 1)
    return ph

for n, line in enumerate(todo):
    file = out / f"{line['key']}.mp3"
    if file.exists(): continue
    try: a, sr = k.create(phonemes(line['say']), voice='am_michael', speed=1.0, is_phonemes=True)
    except Exception as e: print('SKIP', line['say'], e, flush=True); continue
    loud = np.flatnonzero(np.abs(a) > .01)
    a = a[max(0, loud[0] - sr // 60):loud[-1] + sr // 12]
    a = a * min(.11 / np.sqrt(np.mean(a[np.abs(a) > .02] ** 2)), .9 / np.abs(a).max()) # every line equally loud, never clipped
    tmp = Path(f'D:/shatranj-shala-data/voice/{part}.part') # outside public/, so a build never meets half a file
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '32k', '-f', 'mp3', str(tmp)], input=a.astype(np.float32).tobytes(), check=True)
    tmp.rename(file)
    if n % 25 == 0: print(part, n, '/', len(todo), flush=True)
print('part', part, 'finished', flush=True)
