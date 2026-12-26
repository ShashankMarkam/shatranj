import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { showDate } from '../progress/dates';
import { RANKS, RANK_XP, rankOf } from '../progress/rank';
import { useStats } from '../progress/useStats';
import { STAMPS, STAMP_SETS, type StampSet } from '../stamps/catalog';
import { StampArt } from '../stamps/StampArt';
import { Piece } from '../ui/Piece';
import { Sheet } from '../ui/Sheet';
import { TopBack } from '../ui/TopBack';
import { Parts } from '../ui/Parts';
import { Icon, type IconName } from '../app/Icon';

const RANK_PIECE = ['wP', 'wN', 'wB', 'wR', 'wQ', 'wK'];
const SET_ICON: Record<StampSet, IconName> = { learn: 'kitaab', streak: 'diya', puzzle: 'goti', game: 'ghoda', app: 'palette' };

/** Your rank and every stamp, earned or still to earn. */
export default function Stamps() {
  const { t, i18n } = useTranslation();
  const { xp } = useStats();
  const rank = rankOf(xp);
  const earned = useLiveQuery(() => db.badges.toArray(), []);
  const earnedMap = new Map((earned ?? []).map((b) => [b.id, b.earnedAt]));
  const [openStamp, setOpenStamp] = useState<string | null>(null);
  return (
    <section className="stack">
      <TopBack to="/me" title={t('stamp.album')}><span className="muted small num">{t('stamp.count', { earned: STAMPS.filter((st) => earnedMap.has(st.id)).length, total: STAMPS.length })}</span></TopBack>
      <Parts className="album-parts always" label={t('stamp.album')} parts={[{ id: 'rank', tab: <Icon name="crown" size={28} />, name: t('stamp.ranks'), body: (
      <div className="card stack">
        <h3 className="album-h">{t('stamp.ranks')}</h3>
        <div className="meter" role="img" aria-label={t('me.rankProgress', { pct: rank.pct })}><i style={{ width: `${rank.pct}%` }} /></div>
        {rank.index + 1 < RANKS.length && <p className="muted tiny num">{t('rank.from', { n: `${xp} / ${RANK_XP[rank.index + 1]}` })}</p>}
        <ul className="rank-row">
          {RANKS.map((r, i) => (
            <li key={r} className={i === rank.index ? 'here' : i < rank.index ? 'earned' : 'locked'}>
              <span className="rank-disc" aria-hidden="true"><Piece code={RANK_PIECE[i]} size={52} /></span>
              <strong className="small">{t(`rank.${r}`)}</strong>
              <span className="muted tiny num">{t('rank.from', { n: RANK_XP[i] })}</span>
            </li>
          ))}
        </ul>
      </div>
      ) }, ...STAMP_SETS.map((set) => ({ id: set, tab: <Icon name={SET_ICON[set]} size={28} />, name: t(`stamp.set.${set}`), body: (
          <div className="card stack">
            <h3 className="album-h">{t(`stamp.set.${set}`)}</h3>
            <ul className="album">
              {STAMPS.filter((st) => st.set === set).map((st) => {
                const got = earnedMap.has(st.id);
                return (
                  <li key={st.id}>
                    <button type="button" className="album-item" onClick={() => setOpenStamp(st.id)} aria-label={`${t(`stamp.${st.id}.name`)}, ${got ? t('me.earned') : t('me.locked')}`}>
                      <StampArt id={st.id} earned={got} size={84} />
                      <span className="small">{t(`stamp.${st.id}.name`)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
      ) }))]} />

      {openStamp && (
        <Sheet title={t(`stamp.${openStamp}.name`)} onClose={() => setOpenStamp(null)}>
          <div className="center"><StampArt id={openStamp} earned={earnedMap.has(openStamp)} size={168} thump={earnedMap.has(openStamp)} /></div>
          <p className="stamp-why">{t(`stamp.${openStamp}.why`)}</p>
          <p className="muted"><strong>{t('stamp.how')}</strong> {t(`stamp.${openStamp}.how`)}</p>
          <p className="small">
            {earnedMap.has(openStamp)
              ? t('stamp.earnedOn', { date: showDate(earnedMap.get(openStamp) ?? '', i18n.language) })
              : t('stamp.locked')}
          </p>
        </Sheet>
      )}

    </section>
  );
}
