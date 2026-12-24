import { Flair } from '../profile/Flair';
import { FLAIRS } from '../profile/flairs';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Ico } from '../ui/Ico';
import AnimalArt from '../profile/AnimalArt';
import { AVATAR_ICONS, Avatar, NAME_MAX, saveProfile, validUsername } from '../profile/profile';
import { PhotoCrop } from '../profile/PhotoCrop';
import { db } from '../progress/db';
import { useAccount } from '../sync/account';

export default function EditProfile() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // set by a page that needed a username first (a friend link), so saving returns there
  const back = (useLocation().state as { back?: string } | null)?.back;
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [avatar, setAvatar] = useState('');
  const [flair, setFlair] = useState('');
  const [error, setError] = useState('');
  const [cropping, setCropping] = useState<File | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const { signedIn } = useAccount();

  // Fill the form from what is saved. Read the database directly: the live hook answers empty first, which used to leave every field blank.
  useEffect(() => {
    let live = true;
    void db.settings.get('main').then((r) => {
      if (!live) return;
      setName(r?.displayName ?? ''); setUsername(r?.username ?? ''); setAvatar(r?.avatar ?? ''); setFlair(r?.flair ?? '');
    });
    return () => { live = false; };
  }, []);

  const save = async () => {
    const n = name.trim();
    const u = username.trim().toLowerCase().replace(/^@/, '');
    if (n.length > NAME_MAX) return setError(t('profile.errName'));
    if (u && !validUsername(u)) return setError(t('profile.errUsername'));
    // Signed in: claim the username on the server first, so a taken name is caught here and not discovered mid-game.
    if (signedIn && u) {
      try {
        const r = await fetch('/api/me', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: u, displayName: n, avatar, flair }) });
        if (r.status === 409) return setError(t('profile.errTaken'));
        if (!r.ok) return setError(t('profile.errSave'));
      } catch {
        return setError(t('profile.errNetwork'));
      }
    }
    await saveProfile({ name: n, username: u, avatar, flair });
    navigate(back ?? '/me', { replace: Boolean(back) });
  };

  return (
    <section className="pg edit-profile">
      <TopBack to="/me" title={t('profile.title')} />
      <div className="two-up">
      <div className="stack">
      <div className="ep-me">
        <Avatar avatar={avatar} size={88} />
        <strong className="ep-name">{name.trim() || t('me.guest')} <Flair id={flair} size={24} /></strong>
        {username && <span className="muted small">@{username.trim().toLowerCase().replace(/^@/, '')}</span>}
      </div>
      <label className="field">
        <span className="field-label">{t('profile.name')}</span>
        <input className="input" value={name} maxLength={NAME_MAX} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />
        <span className="muted small">{t('profile.nameHint')}</span>
      </label>
      <label className="field">
        <span className="field-label">{t('profile.username')}</span>
        <input className="input" value={username} maxLength={21} autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e) => setUsername(e.target.value)} />
        <span className="muted small">{t('profile.usernameHint')}</span>
        <span className="muted small">{t('profile.publicNote')}</span>
      </label>
      </div>
      <div className="stack">
      <div className="field">
        <span className="field-label">{t('profile.chooseIcon')}</span>
        <ul className="icon-grid">
          {AVATAR_ICONS.map((ic, i) => (
            <li key={ic}>
              <button type="button" className={`icon-pick${avatar === ic ? ' on' : ''}`} aria-pressed={avatar === ic} aria-label={t('profile.iconN', { n: i + 1 })} onClick={() => setAvatar(ic)}>
                <AnimalArt id={ic} size={46} />
              </button>
            </li>
          ))}
        </ul>
        <div className="row-gap">
          <button type="button" className="btn secondary compact" onClick={() => file.current?.click()}>{t('profile.upload')}</button>
          {avatar.startsWith('data:') && <button type="button" className="btn secondary compact" onClick={() => setAvatar('')}>{t('profile.removePhoto')}</button>}
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { setCropping(e.target.files?.[0] ?? null); e.target.value = ''; }} />
        </div>
      </div>
      <div className="field">
        <span className="field-label" id="flair-label">{t('profile.flair')}</span>
        <span className="muted small">{t('profile.flairHint')}</span>
        <div className="flair-grid" role="group" aria-labelledby="flair-label">
          <button type="button" className="flair-pick" aria-pressed={flair === ''} onClick={() => setFlair('')}>{t('profile.flairNone')}</button>
          {FLAIRS.map((f) => <button key={f} type="button" className="flair-pick" aria-label={t(`flair.${f}`)} aria-pressed={flair === f} onClick={() => setFlair(f)}><Flair id={f} size={28} /></button>)}
        </div>
      </div>
      </div>
      </div>
      {cropping && <PhotoCrop file={cropping} onCancel={() => setCropping(null)} onDone={(url) => { setAvatar(url); setCropping(null); setError(''); }} />}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="pg-foot"><button type="button" className="btn btn-ico" onClick={() => void save()}><Ico name="save" /><span>{t('profile.save')}</span></button></div>
    </section>
  );
}
