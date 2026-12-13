import { Fragment, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TERMS, type Term } from '../content/terms';

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * A sentence where the first use of each chess word can be tapped for its meaning ("tap to explain").
 * shortcut: matches by word list per language, so a word the list lacks stays plain; add it to term.<id>.word.
 */
export function Explained({ text }: { text: string }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState<Term | null>(null);
  const found = useMemo(() => {
    const byWord = new Map<string, Term>();
    for (const id of TERMS) for (const w of t(`term.${id}.word`).split('|')) if (w.trim()) byWord.set(w.trim().toLowerCase(), id);
    const alts = [...byWord.keys()].sort((a, b) => b.length - a.length).map(esc).join('|');
    try {
      // lookbehind needs a recent browser; on an old one the text simply stays plain
      return alts ? { re: new RegExp(`(?<![\\p{L}\\p{M}])(${alts})(?![\\p{L}\\p{M}])`, 'giu'), byWord } : null;
    } catch {
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t changes with the language
  }, [i18n.language]);
  if (!found) return <>{text}</>;
  const seen = new Set<Term>();
  return (
    <>
      {text.split(found.re).map((part, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
        const id = found.byWord.get(part.toLowerCase());
        if (!id || seen.has(id)) return <Fragment key={i}>{part}</Fragment>;
        seen.add(id);
        return <button key={i} type="button" className="term" aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)}>{part}</button>;
      })}
      {open && <span className="term-def" role="note"><strong>{t(`term.${open}.word`).split('|')[0]}</strong> {t(`term.${open}.def`)}</span>}
    </>
  );
}
