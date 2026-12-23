import { useState } from 'react';
import { Ico } from '../ui/Ico';
import { useTranslation } from 'react-i18next';
import { Confirm } from '../ui/Confirm';

const REASONS = ['cheating', 'abuse', 'leaving', 'offensive', 'other'] as const;

/** After a game: report the opponent, or block them (two taps). */
export function ReportBlock({ username, gameId, startOpen = false }: { username: string; gameId?: string; startOpen?: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(startOpen);
  const [why, setWhy] = useState<(typeof REASONS)[number]>('cheating');
  const [armed, setArmed] = useState(false);
  const [done, setDone] = useState<'' | 'reported' | 'blocked' | 'error'>('');
  async function call(url: string, body: unknown, ok: 'reported' | 'blocked') {
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      setDone(r.ok ? ok : 'error');
    } catch {
      setDone('error');
    }
    setArmed(false);
  }
  if (done === 'reported' || done === 'blocked') return <p className="muted small" role="status">{t(`report.${done}`)}</p>;
  if (!open) return <button type="button" className="link-btn small muted" onClick={() => setOpen(true)}>{t('report.open', { name: `@${username}` })}</button>;
  return (
    <div className="stack" style={{ textAlign: 'left' }}>
      {armed && <Confirm title={t('report.blockQ', { name: `@${username}` })} body={t('report.blockBody')} yes={t('report.block')} icon="userx" onYes={() => void call('/api/friends', { action: 'block', username }, 'blocked')} onNo={() => setArmed(false)} />}
      {done === 'error' && <p role="alert" className="error">{t('report.err')}</p>}
      <div className="panel" role="radiogroup" aria-label={t('report.why')}>
        {REASONS.map((r) => (
          <label key={r} className="panel-row slim"><input type="radio" name="report-reason" checked={why === r} onChange={() => setWhy(r)} /><span className="grow">{t(`report.reason.${r}`)}</span></label>
        ))}
      </div>
      <p className="muted small">{t(gameId ? 'report.what' : 'report.whatPlayer')}</p>
      <button type="button" className="btn btn-ico" onClick={() => void call('/api/report', { username, gameId, reason: why }, 'reported')}><Ico name="send" /><span>{t('report.send')}</span></button>
      <button type="button" className="btn danger-outline btn-ico" onClick={() => setArmed(true)}><Ico name="userx" /><span>{t('report.block')}</span></button>
    </div>
  );
}
