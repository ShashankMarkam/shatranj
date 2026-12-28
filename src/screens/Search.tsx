import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Icon, type IconName } from '../app/Icon';
import { ALL_UNITS } from '../content/levels';
import { ALL_THEME_IDS, THEME_ICON } from '../puzzles/themes';
import { loadOpenings, type OpeningsData } from '../openings/data';

/** Every page someone might look for, by the title it already has. */
export const PAGES: [string, IconName, string][] = [
  ['/train/puzzle', 'surya', 'train.daily.title'], ['/train/daily', 'calendar', 'daily.past'], ['/train/custom', 'sliders', 'custom.title'], ['/train/mode/storm', 'bolt', 'tr.quick'],
  ['/train/review', 'eye', 'train.review'], ['/train/woodpecker', 'repeat', 'train.woodpecker'], ['/train/missed', 'alert', 'tr.mistakes'], ['/train/openings', 'kitaab', 'train.openings'],
  ['/train/endgames', 'ghoda', 'lp.endgames'], ['/train/calculation', 'hourglass', 'train.calculation'], ['/train/vision', 'board', 'train.vision'], ['/play/mini', 'pawn', 'mini.title'],
  ['/train/solo', 'rook', 'solo.title'], ['/train/clock', 'clock', 'clock.title'], ['/play/game', 'ghoda', 'pl.bots'], ['/play/friend', 'people', 'pl.friend'], ['/play/friends', 'chai', 'nav.friends'],
  ['/play/leaderboard', 'crown', 'lb.title'], ['/play/history', 'history', 'play.history'], ['/train/analysis', 'board', 'analyze.board'], ['/play/review', 'lupa', 'analyze.review'],
  ['/play/import', 'tray', 'analyze.import'], ['/train/editor', 'pencil', 'analyze.editor'], ['/train/openings/explore', 'compass', 'analyze.explorer'], ['/analyze/classics', 'trophy', 'classic.title'],
  ['/learn', 'cap', 'tab.learn'], ['/me/stamps', 'stamp', 'stamp.album'], ['/me/ratings', 'chart', 'ratings.title'], ['/me/recap', 'sparkle', 'recap.title'], ['/me/streak', 'diya', 'me.streak'],
  ['/me/profile', 'person', 'me.editProfile'], ['/me/account', 'person', 'account.h'], ['/me/privacy', 'lock', 'me.privacy'], ['/me/board', 'board', 'bset.title'], ['/me/display', 'palette', 'me.row.display'],
  ['/me/play', 'gear', 'gp.page'], ['/donate', 'heart', 'donate.title'], ['/me/language', 'globe', 'me.row.language'], ['/me/data', 'cloud', 'me.row.data'], ['/me/access', 'keys', 'acc.title'],
];

interface Hit { to: string; icon: IconName; label: string }

/** Find a page, a lesson, a puzzle theme or an opening by name. */
export default function Search() {
  const { t } = useTranslation();
  const [q, setQ] = useState('');
  const [openings, setOpenings] = useState<OpeningsData | null>(null);
  useEffect(() => {
    let live = true;
    loadOpenings().then((d) => live && setOpenings(d)).catch(() => undefined);
    return () => { live = false; };
  }, []);
  const needle = q.trim().toLowerCase();
  const match = (x: Hit) => x.label.toLowerCase().includes(needle);
  const pages: Hit[] = PAGES.map(([to, icon, key]) => ({ to, icon, label: t(key) }));
  const groups: [string, Hit[]][] = !needle ? [['search.pages', pages.slice(0, 8)]] : [
    ['search.pages', pages.filter(match)],
    ['search.lessons', ALL_UNITS.flatMap((u) => u.lessonIds).map((id) => ({ to: `/lesson/${id}`, icon: 'kitaab' as const, label: t(`lesson.${id}.title`, { defaultValue: '' }) })).filter((x) => x.label && match(x))],
    ['search.themes', ALL_THEME_IDS.map((id) => ({ to: `/train/${id}`, icon: THEME_ICON[id] ?? 'board', label: t(`ptheme.${id}`) })).filter(match)],
    ['search.openings', (openings?.families ?? []).map((f) => ({ to: `/train/openings/${f.id}`, icon: 'kitaab' as const, label: f.name })).filter(match)],
  ];
  const none = groups.every(([, hits]) => !hits.length);
  return (
    <section className="page">
      <TopBack to="/" title={t('search.title')} />
      <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search.ph')} aria-label={t('search.title')} autoFocus />
      {none && <p role="status">{t('search.none')}</p>}
      {groups.filter(([, hits]) => hits.length).map(([head, hits]) => (
        <section key={head} className="stack" aria-label={t(head)}>
          {needle && <h2>{t(head)}</h2>}
          <div className="list-rows card-rows">
            {hits.slice(0, 8).map((x) => <Link key={x.to + x.label} to={x.to}><Icon name={x.icon} size={28} /><strong>{x.label}</strong></Link>)}
          </div>
        </section>
      ))}
    </section>
  );
}
