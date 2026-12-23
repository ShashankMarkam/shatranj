/** Move sounds, made with Web Audio so the app ships no audio files (and no one else's sounds). */
export type SoundTheme = 'soft' | 'wood' | 'chime';
export type SoundKind = 'move' | 'capture' | 'check' | 'end' | 'right' | 'wrong';

/** f: pitch in Hz, or the filter cutoff for a noise tap; d: seconds; at: delay; g: loudness 0 to 1. */
interface Tone { f: number; d: number; t?: OscillatorType | 'noise'; g?: number; at?: number }

const SOUNDS: Record<SoundTheme, Record<SoundKind, Tone[]>> = {
  soft: {
    move: [{ f: 230, d: 0.08 }],
    capture: [{ f: 180, d: 0.12, t: 'triangle' }, { f: 110, d: 0.14, at: 0.02 }],
    check: [{ f: 660, d: 0.12, t: 'triangle' }, { f: 880, d: 0.16, at: 0.1, t: 'triangle' }],
    end: [{ f: 392, d: 0.2 }, { f: 330, d: 0.2, at: 0.16 }, { f: 262, d: 0.4, at: 0.32 }],
    right: [{ f: 523, d: 0.12 }, { f: 784, d: 0.22, at: 0.1 }],
    wrong: [{ f: 170, d: 0.22, t: 'sawtooth', g: 0.25 }],
  },
  wood: {
    move: [{ f: 1100, d: 0.05, t: 'noise' }],
    capture: [{ f: 800, d: 0.09, t: 'noise' }, { f: 500, d: 0.08, t: 'noise', at: 0.05 }],
    check: [{ f: 1200, d: 0.06, t: 'noise' }, { f: 1200, d: 0.06, t: 'noise', at: 0.09 }],
    end: [{ f: 600, d: 0.1, t: 'noise' }, { f: 450, d: 0.1, t: 'noise', at: 0.14 }, { f: 300, d: 0.2, t: 'noise', at: 0.28 }],
    right: [{ f: 1400, d: 0.05, t: 'noise' }, { f: 1800, d: 0.06, t: 'noise', at: 0.08 }],
    wrong: [{ f: 350, d: 0.14, t: 'noise' }],
  },
  chime: {
    move: [{ f: 880, d: 0.18, g: 0.5 }, { f: 1760, d: 0.1, g: 0.15 }],
    capture: [{ f: 660, d: 0.22, g: 0.5 }, { f: 1320, d: 0.12, g: 0.2 }],
    check: [{ f: 1046, d: 0.2 }, { f: 1318, d: 0.3, at: 0.12 }],
    end: [{ f: 784, d: 0.3 }, { f: 659, d: 0.3, at: 0.2 }, { f: 523, d: 0.6, at: 0.4 }],
    right: [{ f: 988, d: 0.14 }, { f: 1319, d: 0.3, at: 0.1 }],
    wrong: [{ f: 294, d: 0.3, t: 'triangle', g: 0.35 }],
  },
};

let on = true;
let theme: SoundTheme = 'soft';
let ctx: AudioContext | null = null;

export function setSoundPrefs(p: { on: boolean; theme: SoundTheme }): void {
  on = p.on;
  theme = p.theme;
}

/** One audio context for the whole app: the first tap wakes it. */
export function audioContext(): AudioContext | null {
  const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!C) return null;
  ctx ??= new C();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(c: AudioContext, x: Tone): void {
  const start = c.currentTime + (x.at ?? 0);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime((x.g ?? 0.6) * 0.5, start + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + x.d);
  gain.connect(c.destination);
  if (x.t === 'noise') {
    const buf = c.createBuffer(1, Math.ceil(c.sampleRate * x.d), c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = x.f;
    src.buffer = buf;
    src.connect(lp).connect(gain);
    src.start(start);
    return;
  }
  const osc = c.createOscillator();
  osc.type = x.t ?? 'sine';
  osc.frequency.value = x.f;
  osc.connect(gain);
  osc.start(start);
  osc.stop(start + x.d + 0.02);
}

/** Play one sound. Quietly does nothing when sound is off or the browser has no audio. */
export function playSound(kind: SoundKind, force?: SoundTheme): void {
  if (!on && !force) return;
  try {
    const c = audioContext();
    if (c) for (const x of SOUNDS[force ?? theme][kind]) tone(c, x);
  } catch {
    /* sound is a nicety; never block play */
  }
}
