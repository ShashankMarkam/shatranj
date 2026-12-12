import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const REASONS = ['cheating', 'abuse', 'offensive', 'other'] as const;

/** After a game: report the opponent, or block them (two taps). */
export function ReportBlock({ username, gameId }: { username: string; gameId: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [armed, setArmed] = useState(false);
  const [done, setDone] = useState<'' | 'reported' | 'blocked' | 'error'>('');
  async function call(url: string, body: unknown, ok: 'reported' | 'blocked') {
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      setDone(r.ok ? ok : 'error');
    } catch {
      setDone('error');
    }
    setOpen(false);
    setArmed(false);
  }
  if (done === 'reported' || done === 'blocked') return <p className="muted small" role="status">{t(`report.${done}`)}</p>;
  return (
    <div className="stack">
      {done === 'error' && <p role="alert" className="error">{t('report.err')}</p>}
      {open ? (
        <div className="grid2">
          {REASONS.map((r) => (
            <button key={r} type="button" className="btn secondary compact" onClick={() => void call('/api/report', { username, gameId, reason: r }, 'reported')}>{t(`report.reason.${r}`)}</button>
          ))}
        </div>
      ) : (
        <div className="grid2">
          <button type="button" className="btn secondary compact" onClick={() => setOpen(true)}>{t('report.btn', { name: `@${username}` })}</button>
          <button type="button" className="btn secondary danger compact" onClick={() => (armed ? void call('/api/friends', { action: 'block', username }, 'blocked') : setArmed(true))}>
            {armed ? t('report.blockSure') : t('report.block')}
          </button>
        </div>
      )}
    </div>
  );
}
