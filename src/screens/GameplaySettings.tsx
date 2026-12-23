import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { AnimationPicker, PlayToggles } from '../ui/GameOptions';

/** How games behave. The same switches open from the gear inside a game. */
export default function GameplaySettings() {
  const { t } = useTranslation();
  return (
    <section className="stack">
      <TopBack to="/me?tab=settings" title={t('gp.page')} />
      <AnimationPicker />
      <PlayToggles />
    </section>
  );
}
