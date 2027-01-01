import { useState } from 'react';
import { useTranslation } from 'react-i18next';

type Feature = 'report' | 'puzzle' | 'learning' | 'analysis' | 'settings' | 'review' | 'bot';
/** Non-blocking, repeatable help. Never overlays the board or gives help during rated play. */
export function FirstUseTip({ feature }: { feature: Feature }) {
  const { t } = useTranslation();
  const key = 'shatranj-help-v1:' + feature;
  const [open, setOpen] = useState(() => { try { return !localStorage.getItem(key); } catch { return true; } });
  return <details className="first-use-tip" open={open} onToggle={e => {setOpen(e.currentTarget.open); if (!e.currentTarget.open) { try { localStorage.setItem(key, '1'); } catch { /* optional local preference */ } }}}>
    <summary>{t('overhaul.help')}</summary>
    <p>{t(`overhaul.tip.${feature}`)}</p>
    <button type="button" className="btn secondary compact" onClick={() => { setOpen(false); try { localStorage.setItem(key, '1'); } catch { /* optional local preference */ } }}>{t('overhaul.gotIt')}</button>
  </details>;
}
