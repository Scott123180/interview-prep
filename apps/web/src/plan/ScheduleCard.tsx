import type { ScheduleView } from '@interview-prep/shared';
import { Link } from 'react-router';

/** Behind or at risk: the states that ask for a re-plan (D-211). */
export const needsReplan = (schedule: ScheduleView) => schedule.state === 'behind' || schedule.state === 'at-risk';

/** The plan screen's schedule state with its reasons (014, contracts/ui.md Prep plan). */
export function ScheduleCard({ schedule }: { schedule: ScheduleView }) {
  return (
    <section className={`card schedule schedule-${schedule.state}`} aria-labelledby="schedule-title">
      <h2 id="schedule-title">Schedule</h2>
      <p><strong>{schedule.label}</strong></p>
      {schedule.reasons.length > 0 && <ul className="schedule-reasons">{schedule.reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
      <Link to="/plan/catch-up" className="button button-small">{needsReplan(schedule) ? 'Re-plan' : 'Re-plan options'}</Link>
    </section>
  );
}

/** Today's calm banner when behind or at risk (wireframe `today` note 1). */
export function ScheduleBanner({ schedule }: { schedule: ScheduleView }) {
  if (!needsReplan(schedule)) return null;
  return (
    <aside className="card behind-banner" aria-label="Behind schedule">
      <b>{schedule.headline}</b>
      <span className="hint">No problem — the coach has a lighter version ready.</span>
      <Link to="/plan/catch-up" className="button button-small">Re-plan</Link>
    </aside>
  );
}
