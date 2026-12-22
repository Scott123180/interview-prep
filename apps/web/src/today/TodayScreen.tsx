import type { PicksView, TodayView } from '@interview-prep/shared';
import { Link } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { PickCard, usePicks } from '../picks/index.ts';
import { ScheduleBanner } from '../plan/index.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { getToday } from './api.ts';
import { greeting, longDate, rolesLine } from './format.ts';
import { CheckIn, ComingUp, Inbox, LastSession, Nudges, ReadinessByRole, ThisWeek } from './TodaySections.tsx';

function Pick() {
  const picks = usePicks();
  if (picks.state.kind === 'loading') return <p className="hint">Loading the coach’s pick…</p>;
  if (picks.state.kind === 'error') return <p role="alert" className="status status-error">{picks.state.error.message}</p>;
  const view: PicksView = picks.state.data;
  return <PickCard view={view} busy={picks.busy} actionError={picks.actionError} onNotToday={picks.notToday} onRetry={picks.retry} />;
}

function Body({ view }: { view: TodayView }) {
  if (!view.library) return <p>Choose a library folder in Settings to keep your plan and roles. <Link to="/settings">Open Settings</Link></p>;
  return (
    <>
      {view.plan && <ScheduleBanner schedule={view.plan.schedule} />}
      <Nudges view={view} />
      <CheckIn view={view} />
      <Pick />
      <div className="today-grid">
        <ThisWeek view={view} />
        <ComingUp view={view} />
        <LastSession view={view} />
        <Inbox view={view} />
      </div>
      <ReadinessByRole view={view} />
    </>
  );
}

/** Today (wireframe `today`): the coach's pick with the week, coming rounds, last session, inbox and readiness. */
export function TodayScreen() {
  useDocumentTitle('Today');
  const { state } = useApi(getToday);
  const today = state.kind === 'ok' ? state.data : null;
  return (
    <section className="screen" aria-labelledby="screen-title">
      <header className="screen-header">
        <div>
          <h1 id="screen-title">Today</h1>
          {today && <p className="lead">{`${greeting(new Date().getHours())}. It’s ${longDate(today.today)}.`}</p>}
          {today?.library && <p className="hint">{rolesLine(today.roles)}</p>}
        </div>
        <Link to="/coach">Ask the coach</Link>
      </header>
      {state.kind === 'loading' && <p className="hint">Loading your day…</p>}
      {state.kind === 'error' && <p role="alert" className="status status-error">{state.error.message}</p>}
      {today && <Body view={today} />}
    </section>
  );
}
