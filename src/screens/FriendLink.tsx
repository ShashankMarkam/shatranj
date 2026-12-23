import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Ico } from '../ui/Ico';

/** Your own friend link: whoever opens it sends you a friend request. */
export function FriendLink({ username, children }: { username: string; children?: ReactNode }) {
  const { t } = useTranslation();
  const [state, setState] = useState<'' | 'copied' | 'manual'>('');
  const link = `${location.origin}/u/${username}?add=1`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setState('copied');
    } catch {
      setState('manual'); // clipboard blocked: show the link so it can be selected by hand
    }
  }
  return (
    <>
      <div className="friend-link">
        <a className="btn icon-only" href={`https://wa.me/?text=${encodeURIComponent(t('fr.waText', { url: link }))}`} target="_blank" rel="noreferrer" aria-label={t('fr.wa')} title={t('fr.wa')}><Ico name="send" size={24} /></a>
        <button type="button" className="btn secondary" aria-label={t('player.link')} title={t('player.link')} onClick={() => void copy()}><Ico name={state === 'copied' ? 'check' : 'clipboard'} /></button>
        {children}
        <span className="sr-only" role="status">{state === 'copied' ? t('live.copied') : ''}</span>
      </div>
      {state === 'manual' && <input className="input" readOnly value={link} aria-label={t('player.link')} onFocus={(e) => e.currentTarget.select()} />}
    </>
  );
}
