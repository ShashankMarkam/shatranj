import { Link } from 'react-router';
import { Icon } from '../app/Icon';
import { Ico } from '../ui/Ico';
import { useCoach } from './useCoach';
import { STEP_ICON, useStepName } from './words';

/** On every finish page: the next step of today's training, once it has begun. */
export function CoachNext() {
  const coach = useCoach();
  const name = useStepName();
  if (!coach?.next || !coach.done.some(Boolean)) return null;
  return <Link className="h-due" to={coach.next.to}><Icon name={STEP_ICON[coach.next.kind]} size={26} /><strong>{name(coach.next)}</strong><span className="muted small num">{coach.done.filter(Boolean).length + 1}/{coach.done.length}</span><Ico name="fwd" /></Link>;
}
