import { durationText, hoursText, PLAN_KIND_LABELS, type ReadinessView, type TodayView } from '@interview-prep/shared';
import { Link } from 'react-router';
import { ReadinessRows } from '../plan/index.ts';
import { ReadinessLabel } from '../ui/ReadinessLabel.tsx';
import { inboxLine, lastLine, shortDay } from './format.ts';

/** Today's sections around the pick (contracts/ui.md). */

const STATE_TEXT = { done: '✓ Done', skipped: 'Skipped' } as const;

/** The weekly check-in nudge (015, D-194, D-232). */
export function CheckIn({ view }: { view: TodayView }) {
  if (!view.coach.checkInDue) return null;
  return (
    <section className="card" aria-label="Weekly check-in">
      <p>Review your week with the coach. <Link to="/coach?mode=check-in">Check in</Link></p>
    </section>
  );
}

export function Nudges({ view }: { view: TodayView }) {
  if (view.unconfirmed.length === 0) return null;
  return (
    <section className="card" aria-label="Nudges">
      <ul className="today-list">
        {view.unconfirmed.map((r) => (
          <li key={r.slug}>
            {`Confirm ${r.company}’s level so practice grades at the right bar.`}
            <Link to={`/roles/${encodeURIComponent(r.slug)}`} aria-label={`Confirm level: ${r.company}`}>Confirm level</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function WeekBody({ plan }: { plan: NonNullable<TodayView['plan']> }) {
  if (plan.week === null) {
    return plan.ended ? <p>Your plan has ended. <Link to="/plan/start">Revise plan</Link></p> : <p className="hint">Your plan has not started this week.</p>;
  }
  const capacity = `${hoursText(plan.plannedMinutes)} planned / ${hoursText(plan.availableMinutes)} available`;
  return (
    <>
      <p><strong>{`Week ${plan.week} · ${plan.done} of ${plan.planned} done`}</strong></p>
      <p className="hint">{capacity}</p>
      <h3>Today</h3>
      {plan.items.length === 0 ? <p className="hint">Nothing planned for today.</p> : (
        <ul className="today-list">
          {plan.items.map((i) => (
            <li key={i.id}>
              <span className="tag">{i.layerName}</span> {i.title}
              <span className="hint">{i.status === 'todo' ? `${PLAN_KIND_LABELS[i.kind]} · ${durationText(i.minutes)}` : STATE_TEXT[i.status]}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function ThisWeek({ view }: { view: TodayView }) {
  if (!view.plan) return null;
  return (
    <section className="card" aria-labelledby="today-week-title">
      <h2 id="today-week-title">This week</h2>
      <WeekBody plan={view.plan} />
      <Link to="/plan">Open plan</Link>
    </section>
  );
}

export function ComingUp({ view }: { view: TodayView }) {
  return (
    <section className="card" aria-labelledby="today-coming-title">
      <h2 id="today-coming-title">Coming up</h2>
      {view.upcoming.length === 0 ? <p className="hint">Nothing in the next 14 days.</p> : (
        <ul className="today-list">
          {view.upcoming.map((u) => (
            <li key={`${u.slug}|${u.name}`}>
              <strong>{shortDay(u.date)}</strong>
              <Link to={`/roles/${encodeURIComponent(u.slug)}`}>{`${u.company} · ${u.name}`}</Link>
              <span className="tag tag-muted">{u.title}</span>
              {u.readiness && <ReadinessLabel readiness={u.readiness} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function LastSession({ view }: { view: TodayView }) {
  const last = view.lastSession;
  return (
    <section className="card" aria-labelledby="today-last-title">
      <h2 id="today-last-title">Last session</h2>
      {!last ? <p className="hint">No sessions yet.</p> : (
        <p>
          {lastLine(last)}{' '}
          <Link to={`/feedback/${encodeURIComponent(last.id)}`}>{last.graded ? 'Open report' : 'Get feedback'}</Link>
        </p>
      )}
    </section>
  );
}

export function Inbox({ view }: { view: TodayView }) {
  return (
    <section className="card" aria-labelledby="today-inbox-title">
      <h2 id="today-inbox-title">Inbox</h2>
      <p>{inboxLine(view.inbox.new)} <Link to="/inbox">Open inbox</Link></p>
    </section>
  );
}

export function ReadinessByRole({ view }: { view: TodayView }) {
  if (!view.plan) return null;
  const layers = [...new Map(view.readiness.map((r: ReadinessView) => [r.layer, r.layerName])).entries()];
  return (
    <section className="card" aria-labelledby="today-readiness-title">
      <h2 id="today-readiness-title">Readiness by role</h2>
      {layers.length === 0 && <p className="hint">No readiness targets in this plan.</p>}
      {layers.map(([id, name]) => (
        <div key={id}>
          <h3>{name}</h3>
          <ReadinessRows rows={view.readiness.filter((r) => r.layer === id)} />
        </div>
      ))}
    </section>
  );
}
