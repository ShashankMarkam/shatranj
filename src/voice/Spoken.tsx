import { useEffect, useRef, useSyncExternalStore, type HTMLAttributes, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { usePrefs, voiceAllowed } from '../prefs/prefs';
import { updateSettings } from '../progress/settings';
import { hush, isTalking, onTalking, readLines, say, setVoiceOn } from './voice';

/** Text that Sheru says out loud when it appears or changes. Only what is new is spoken. */
export function Spoken({ as: Tag = 'div', children, ...rest }: { as?: 'div' | 'p'; children: ReactNode } & HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLDivElement & HTMLParagraphElement>(null);
  const before = useRef('');
  useEffect(() => {
    if (!ref.current) return;
    const now = readLines(ref.current);
    const text = now.flat().join('\n');
    if (text === before.current) return;
    const old = new Set(before.current.split('\n'));
    before.current = text;
    say(now.map((p) => p.filter((s) => !old.has(s))), ref.current);
  });
  useEffect(() => {
    const el = ref.current;
    return () => { before.current = ''; if (el) hush(el); };
  }, []);
  return <Tag ref={ref} {...rest} data-spoken="">{children}</Tag>;
}

/** Sheru's picture. A tap turns his voice on (and says the line beside him) or off. English only: that is what is recorded. */
export function SheruFace({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation();
  const prefs = usePrefs();
  const { sheruVoice } = prefs;
  const talking = useSyncExternalStore(onTalking, isTalking);
  if (!voiceAllowed(prefs, i18n.language)) return <>{children}</>;
  return (
    <button type="button" className={`sheru-face${sheruVoice && talking ? ' talking' : ''}`} aria-pressed={sheruVoice} aria-label={t('voice.label')} title={t(sheruVoice ? 'voice.off' : 'voice.on')}
      onClick={(e) => {
        const on = !sheruVoice;
        void updateSettings({ sheruVoice: on });
        setVoiceOn(on);
        const line = e.currentTarget.closest('.bub, .says, .intro-say, .lf-intro')?.querySelector('[data-spoken]');
        if (on && line) say(readLines(line), line);
      }}>
      {children}
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 9.5h3l4-3.5v12l-4-3.5H5z" fill="currentColor" />{sheruVoice ? <path d="M15.5 9.2c1.5 1.6 1.5 4 0 5.6M18 6.8c2.8 3 2.8 7.4 0 10.4" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
      </svg>
    </button>
  );
}
