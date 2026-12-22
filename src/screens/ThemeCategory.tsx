import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../app/Icon';
import { TopBack } from '../ui/TopBack';
import { THEME_CATEGORIES, THEME_ICON } from '../puzzles/themes';
import { NotFound } from './ErrorPages';

/** Every puzzle theme of one kind, such as all tactics. */
export default function ThemeCategory() {
  const { t } = useTranslation();
  const { cat: id } = useParams();
  const cat = THEME_CATEGORIES.find((c) => c.id === id);
  if (!cat) return <NotFound />;
  return (
    <section className="page">
      <TopBack to="/train" title={t(`pcat.${cat.id}`)} />
      <div className="big-tiles many">
        {cat.themes.map((th) => <Link key={th} to={`/train/${th}`}><Icon name={THEME_ICON[th] ?? 'board'} size={44} /><strong>{t(`ptheme.${th}`)}</strong></Link>)}
      </div>
    </section>
  );
}
