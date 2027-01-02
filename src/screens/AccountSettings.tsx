import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Ico } from '../ui/Ico';
import { Sheet } from '../ui/Sheet';
import { GoogleButton } from './GoogleButton';
import { RESET_WORD, resetAll, resetConfirmed } from '../progress/reset';
import { accountsEnabled, deleteCloudCopy, leave, signOut, stopSync, syncNow, useAccount } from '../sync/account';

const DELETE_WORD = 'DELETE';

/** Account: sign in, sync, delete the account, reset this device. */
export default function AccountSettings() {
  const { t } = useTranslation();
  const { signedIn, name, status } = useAccount();
  const [busy, setBusy] = useState(false);
  const [word, setWord] = useState('');
  const [deleted, setDeleted] = useState<boolean | null>(null);
  const [resetting, setResetting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState('');
  const field = { autoCapitalize: 'characters', autoCorrect: 'off', autoComplete: 'off', spellCheck: false } as const;
  return (
    <section className="stack">
      <TopBack to="/me?tab=settings" title={t('account.h')} />
      {accountsEnabled && (
        <div className="panel">
          <div className="panel-row"><span className="grow"><strong>{signedIn ? (name ? t('account.as', { name }) : t('account.signedIn')) : t('ac.guest')}</strong><span className="muted small">{t(signedIn ? `account.status.${status}` : 'account.intro')}</span></span></div>
          {(!signedIn || status === 'expired') && <div className="panel-row"><GoogleButton /></div>}
          {signedIn && (
            <div className="panel-row"><div className="grid2" style={{ width: '100%' }}>
              <button type="button" className="btn secondary compact btn-ico" disabled={status === 'syncing'} onClick={() => void syncNow()}><Ico name="refresh" /><span>{t('account.syncNow')}</span></button>
              <button type="button" className="btn secondary compact btn-ico" onClick={() => void leave()}><Ico name="x" /><span>{t('account.signOut')}</span></button>
            </div></div>
          )}
        </div>
      )}
      <div className="panel">
        <button type="button" className="panel-row row-btn" onClick={() => { setTyped(''); setResetting(true); }}><span className="grow"><strong>{t('me.reset')}</strong><span className="muted small">{t('ac.reset.sub')}</span></span><span className="chev"><Ico name="fwd" size={18} /></span></button>
        {signedIn && <button type="button" className="panel-row row-btn" onClick={() => { setWord(''); setDeleting(true); }}><span className="grow"><strong>{t('account.deleteCloud')}</strong><span className="muted small">{t('ac.delete.short')}</span></span><span className="chev"><Ico name="fwd" size={18} /></span></button>}
      </div>
      {deleted !== null && <p className={deleted ? 'muted small' : 'error'} role="status">{t(deleted ? 'account.deleted' : 'profile.errNetwork')}</p>}
      {resetting && (
        <Sheet title={t('me.reset')} onClose={() => !busy && setResetting(false)}>
          <p className="muted">{t('reset.warn')} {signedIn && t('ac.reset.cloud')}</p>
          <label className="field"><span className="field-label">{t('reset.type', { word: RESET_WORD })}</span><input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} {...field} /></label>
          <button type="button" className="btn danger btn-ico" disabled={!resetConfirmed(typed) || busy} onClick={() => { setBusy(true); void stopSync().then(signOut).then(resetAll).then(() => { window.location.href = '/'; }); }}><Ico name="trash" /><span>{t('reset.confirm')}</span></button>
          <button type="button" className="btn secondary btn-ico" disabled={busy} onClick={() => setResetting(false)}><span>{t('common.cancel')}</span></button>
        </Sheet>
      )}
      {deleting && (
        <Sheet title={t('account.deleteCloud')} onClose={() => !busy && setDeleting(false)}>
          <p className="muted">{t('ac.delete.sub')}</p>
          <label className="field"><span className="field-label">{t('reset.type', { word: DELETE_WORD })}</span><input className="input" value={word} onChange={(e) => setWord(e.target.value)} {...field} /></label>
          <button type="button" className="btn danger btn-ico" disabled={word.trim() !== DELETE_WORD || busy} onClick={() => { setBusy(true); void deleteCloudCopy().then((ok) => { setDeleted(ok); setWord(''); setDeleting(false); }).finally(() => setBusy(false)); }}><Ico name="trash" /><span>{t('ac.delete.do')}</span></button>
          <button type="button" className="btn secondary btn-ico" disabled={busy} onClick={() => setDeleting(false)}><span>{t('common.cancel')}</span></button>
        </Sheet>
      )}
    </section>
  );
}
