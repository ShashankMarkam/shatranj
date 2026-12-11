import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Icon } from '../app/Icon';
import { AVATAR_ICONS, Avatar, NAME_MAX, resizePhoto, saveProfile, useProfile, validUsername } from '../profile/profile';

export default function EditProfile() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const saved = useProfile();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [avatar, setAvatar] = useState('');
  const [error, setError] = useState('');
  const loaded = useRef(false);
  const file = useRef<HTMLInputElement>(null);

  // fill the form once, when the saved profile has been read
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    setName(saved.name); setUsername(saved.username); setAvatar(saved.avatar);
  }, [saved]);

  const pickPhoto = async (f?: File) => {
    if (!f) return;
    try { setAvatar(await resizePhoto(f)); setError(''); } catch { setError(t('profile.errPhoto')); }
  };

  const save = async () => {
    const n = name.trim();
    const u = username.trim().toLowerCase().replace(/^@/, '');
    if (!n || n.length > NAME_MAX) return setError(t('profile.errName'));
    if (u && !validUsername(u)) return setError(t('profile.errUsername'));
    await saveProfile({ name: n, username: u, avatar });
    navigate('/me');
  };

  return (
    <section className="stack edit-profile">
      <TopBack to="/me" title={t('profile.title')} preview={false} />
      <div className="center"><Avatar avatar={avatar} size={96} /></div>

      <div className="field">
        <span className="field-label">{t('profile.chooseIcon')}</span>
        <ul className="icon-grid">
          {AVATAR_ICONS.map((ic, i) => (
            <li key={ic}>
              <button type="button" className={`icon-pick${avatar === ic ? ' on' : ''}`} aria-pressed={avatar === ic} aria-label={t('profile.iconN', { n: i + 1 })} onClick={() => setAvatar(ic)}>
                <Icon name={ic} size={30} />
              </button>
            </li>
          ))}
        </ul>
        <div className="row-gap">
          <button type="button" className="btn secondary compact" onClick={() => file.current?.click()}>{t('profile.upload')}</button>
          {avatar.startsWith('data:') && <button type="button" className="btn secondary compact" onClick={() => setAvatar('')}>{t('profile.removePhoto')}</button>}
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { void pickPhoto(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
      </div>

      <label className="field">
        <span className="field-label">{t('profile.name')}</span>
        <input className="input" value={name} maxLength={NAME_MAX} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="field">
        <span className="field-label">{t('profile.username')}</span>
        <input className="input" value={username} maxLength={21} autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e) => setUsername(e.target.value)} />
        <span className="muted small">{t('profile.usernameHint')}</span>
      </label>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="sticky-actions"><button type="button" className="btn" onClick={() => void save()}>{t('profile.save')}</button></div>
    </section>
  );
}
