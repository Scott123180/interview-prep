import { hoursText, type PlanView, WEEKDAY_LABELS } from '@interview-prep/shared';
import { Link } from 'react-router';
import type { RequestError } from '../api/request.ts';
import { planSubtitle, shortDate } from './format.ts';
import type { IntakeOptions } from './IntakeScreen.tsx';
import type { IntakeValues } from './intakeForm.ts';

interface Build {
  busy: boolean;
  result?: PlanView;
  error?: RequestError;
}

function Choices({ values, options }: { values: IntakeValues; options: IntakeOptions }) {
  const level = (track: 'em' | 'ic') => options.scale.tracks[track].levels.find((l) => l.id === values.targetLevels[track])?.name ?? values.targetLevels[track];
  const roles = options.roles.filter((r) => values.roles.includes(r.slug)).map((r) => r.company);
  const days = values.days.map((d) => WEEKDAY_LABELS[d]).join(', ');
  return (
    <dl className="facts">
      <dt>Direction</dt><dd>{values.tracks.map((t) => `${options.scale.tracks[t].name}: ${level(t)}`).join('; ')}</dd>
      <dt>How long</dt><dd>{values.horizon === 'weeks' ? `${values.weeks} weeks` : `Until ${shortDate(values.until)}`}</dd>
      <dt>Time</dt><dd>{`${hoursText(Number(values.weeklyHours) * 60)} a week · ${days}`}</dd>
      <dt>Roles</dt><dd>{roles.length > 0 ? roles.join(', ') : 'None: foundation plan only'}</dd>
    </dl>
  );
}

/** The draft: foundation plus one line per overlay, and what was left out (FR-005). */
function Draft({ view }: { view: PlanView }) {
  const plan = view.plan!;
  const built = view.changes.find((c) => c.source === 'generation' || c.source === 'revision');
  const trimmed = built?.details.filter((d) => d.startsWith('Week ')).length ?? 0;
  return (
    <div className="card" aria-live="polite">
      <h2>{`Draft plan · ${planSubtitle(plan.layers.length, plan.weeklyMinutes)}`}</h2>
      <ul className="plain-list">
        {plan.layers.map((l) => <li key={l.id}><strong>{l.name}</strong> — {l.summary}</li>)}
      </ul>
      {trimmed > 0 && <p className="hint">{`${trimmed} ${trimmed === 1 ? 'item was' : 'items were'} left out to fit your time.`}</p>}
      <div className="actions"><Link to="/plan" className="button button-primary">Open my plan</Link></div>
    </div>
  );
}

/** Step 4: build (or rebuild) the plan, then the draft (contracts/ui.md). */
export function PlanStep({ values, options, build, onBuild, onBack }: { values: IntakeValues; options: IntakeOptions; build: Build; onBuild: () => void; onBack: () => void }) {
  if (build.result?.plan) return <Draft view={build.result} />;
  const rebuild = options.intake.hasPlan;
  return (
    <section className="card intake-step" aria-label="Your plan" aria-busy={build.busy}>
      <Choices values={values} options={options} />
      {rebuild && <p className="hint">Your current plan is replaced; undo it from What changed.</p>}
      {build.error && !build.error.fields && (
        <p role="alert" className="status status-error">{build.error.message} <button type="button" className="button" onClick={onBuild}>Try again</button></p>
      )}
      {build.busy && <p className="status" role="status">Building your plan… this can take a few minutes.</p>}
      <div className="actions">
        <button type="button" className="button button-primary" onClick={onBuild} disabled={build.busy}>{rebuild ? 'Rebuild my plan' : 'Build my plan'}</button>
        <button type="button" className="button" onClick={onBack} disabled={build.busy}>Back</button>
      </div>
    </section>
  );
}
