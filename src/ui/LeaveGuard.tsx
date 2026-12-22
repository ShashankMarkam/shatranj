import { useBlocker } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Sheet } from './Sheet';
import { Ico } from './Ico';

/** Asks before you leave a page where leaving loses something. `allow` is where the page itself sends you when it is done. */
export function LeaveGuard({ when, title, body, stay, leave, allow }: { when: boolean; title: string; body: string; stay: string; leave: string; allow?: string }) {
  const { t } = useTranslation();
  const b = useBlocker(({ currentLocation, nextLocation }) => when && nextLocation.pathname !== currentLocation.pathname && !(allow && nextLocation.pathname.startsWith(allow)));
  if (b.state !== 'blocked') return null;
  return (
    <Sheet title={title} onClose={() => b.reset()}>
      <p className="muted">{body}</p>
      <button type="button" className="btn btn-ico" onClick={() => b.reset()}><Ico name="book" /><span>{stay || t('common.cancel')}</span></button>
      <button type="button" className="btn secondary btn-ico" onClick={() => b.proceed()}><Ico name="door" /><span>{leave}</span></button>
    </Sheet>
  );
}
