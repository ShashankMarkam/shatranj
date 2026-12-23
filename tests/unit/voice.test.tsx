import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { sentences, voiceKey } from '../../src/voice/lines';
import { isTalking, readLines, setVoiceOn } from '../../src/voice/voice';
import { SheruFace, Spoken } from '../../src/voice/Spoken';
import { Explained } from '../../src/ui/Explained';
import '../../src/i18n';
import en from '../../src/i18n/en.json';
// @ts-expect-error a plain script without types
import { lines, spoken } from '../../scripts/voice-lines.mjs';

vi.mock('../../src/progress/settings', () => ({ useSettings: () => ({ sheruVoice: false }), updateSettings: () => Promise.resolve() }));

describe('the lines Sheru says', () => {
  it('cuts a text into sentences, but not after a number', () => {
    expect(sentences('Not quite. Try again.  Where can it go?')).toEqual(['Not quite.', 'Try again.', 'Where can it go?']);
    expect(sentences('1. e4 is good. Play it')).toEqual(['1. e4 is good.', 'Play it']);
    expect(sentences('  ')).toEqual([]);
  });

  it('reads chess notation as words', () => {
    expect(spoken('Rh8+ attacks the king.')).toBe('Rook to H 8, check, attacks the king.');
    expect(spoken('Qxf7# is checkmate.')).toBe('Queen takes F 7 is checkmate.');
    expect(spoken('Tap a1.')).toBe('Tap ‹A› 1.');
    expect(spoken('e4 is on file e, rank 4. It is big.')).toBe('E 4 is on file e, rank 4. It is big.');
  });

  it('gives every line its own file name', () => {
    const all: string[] = lines();
    expect(new Set(all.map(voiceKey)).size).toBe(all.length);
    expect(all.some((s) => s.includes('{{'))).toBe(false);
  });

  it('lists exactly the recordings that exist', () => {
    if (!existsSync('public/voice/index.json')) return;
    const listed: string[] = JSON.parse(readFileSync('public/voice/index.json', 'utf8'));
    expect(readdirSync('public/voice').filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort()).toEqual(listed);
  });
});

describe('speaking', () => {
  const fetched: string[] = [];
  let state = 'running';
  beforeEach(() => {
    vi.useFakeTimers();
    fetched.length = 0;
    state = 'running';
    class Ctx {
      get state() { return state; }
      currentTime = 0; destination = {};
      resume = () => new Promise<void>((r) => setTimeout(() => { state = 'running'; r(); }, 900));
      decodeAudioData = () => Promise.resolve({});
      createBufferSource = () => { const s = { buffer: null, onended: null as null | (() => void), connect: () => undefined, stop: () => undefined, start: () => setTimeout(() => s.onended?.(), 1000) }; return s; };
    }
    vi.stubGlobal('AudioContext', Ctx);
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      fetched.push(url);
      return Promise.resolve({ ok: true, json: () => Promise.resolve(['Right!', 'Take the queen.', 'Find the move.'].map(voiceKey)), arrayBuffer: () => Promise.resolve(new ArrayBuffer(1)) });
    }));
    setVoiceOn(true);
  });
  afterEach(() => { setVoiceOn(false); vi.useRealTimers(); vi.unstubAllGlobals(); });
  const file = (s: string) => `/voice/${voiceKey(s)}.mp3`;

  it('says what is new, skips lines without a recording, and stops when it leaves the screen', async () => {
    const { rerender, unmount } = render(<Spoken><p>Find the move.</p><button>Skip</button></Spoken>);
    await vi.advanceTimersByTimeAsync(200);
    expect(fetched).toContain(file('Find the move.'));
    expect(isTalking()).toBe(true);
    await vi.advanceTimersByTimeAsync(2000);
    expect(isTalking()).toBe(false);
    fetched.length = 0;
    rerender(<Spoken><p>Right! Nf3 was not recorded. Take the queen.</p><p>Find the move.</p></Spoken>);
    await vi.advanceTimersByTimeAsync(200);
    expect(fetched).toEqual([file('Right!')]);
    unmount();
    expect(isTalking()).toBe(false);
  });

  it('has a recording listed for every lesson line exactly as it is shown', () => {
    const wanted = new Set<string>(lines());
    const texts = Object.entries(en as Record<string, string>).filter(([k]) => /^lesson\..+\.(prompt|hint|explain)$/.test(k)).map(([, v]) => v);
    const { container } = render(<Spoken>{texts.map((x, i) => <p key={i}><Explained text={x} /></p>)}</Spoken>);
    expect(readLines(container.firstElementChild!).flat().filter((s) => !wanted.has(s))).toEqual([]);
  });

  it('waits for the browser to wake its sound after the first tap', async () => {
    state = 'suspended';
    render(<Spoken><p>Take the queen.</p></Spoken>);
    await vi.advanceTimersByTimeAsync(500);
    expect(isTalking()).toBe(false);
    await vi.advanceTimersByTimeAsync(600);
    expect(isTalking()).toBe(true);
  });

  it('is silent when the voice is off', async () => {
    setVoiceOn(false);
    render(<Spoken><p>Take the queen.</p></Spoken>);
    await vi.advanceTimersByTimeAsync(500);
    expect(fetched).toEqual([]);
  });

  it('speaks the line beside him when his picture turns the voice on, and still stops when it leaves', async () => {
    setVoiceOn(false);
    vi.useRealTimers();
    // the review's bubble wraps his picture in a frame of its own
    const { unmount, getByRole } = render(<div className="bub"><span className="rv-face"><SheruFace><img alt="" /></SheruFace></span><Spoken><p>Take the queen.</p></Spoken></div>);
    fireEvent.click(getByRole('button', { pressed: false }));
    await waitFor(() => expect(isTalking()).toBe(true));
    unmount();
    expect(isTalking()).toBe(false);
  });

  it('leaves out labels and buttons', () => {
    const el = document.createElement('div');
    el.innerHTML = '<p class="eyebrow">Before you start</p><h1>Forks</h1><p>One <b>move</b>. Two targets.</p><p><button>Go</button></p>';
    expect(readLines(el)).toEqual([['Forks'], ['One move.', 'Two targets.'], []]);
  });
});
