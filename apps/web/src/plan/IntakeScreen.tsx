import { type IntakeView, type PlanView, type RoleSummary, type Scale, type TaxonomyWithCounts } from '@interview-prep/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import type { RequestError } from '../api/request.ts';
import { dataOf, useApi } from '../api/useApi.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { buildPlan, getIntake, getRoles, getScale, getTaxonomy } from './api.ts';
import { AboutStep, DirectionStep, SelfCheckStep } from './IntakeSteps.tsx';
import { emptyIntake, fromSaved, type IntakeErrors, intakeFieldId, type IntakeValues, stepErrors, stepOfField, STEPS, toInput } from './intakeForm.ts';
import { PlanStep } from './PlanStep.tsx';

export interface IntakeOptions {
  scale: Scale;
  taxonomy: TaxonomyWithCounts;
  roles: RoleSummary[];
  intake: IntakeView;
}

const isActive = (r: RoleSummary) => !r.archived && r.stage !== 'closed';

function StepList({ step }: { step: number }) {
  return (
    <ol className="steps" aria-label="Steps">
      {STEPS.map((name, i) => <li key={name} aria-current={i === step ? 'step' : undefined}>{`${i + 1} · ${name}`}</li>)}
    </ol>
  );
}

function ErrorList({ errors }: { errors: IntakeErrors }) {
  const messages = Object.values(errors);
  if (messages.length === 0) return null;
  return (
    <div role="alert" className="status status-error">
      <p>Fix these to go on:</p>
      <ul>{messages.map((m) => <li key={m}>{m}</li>)}</ul>
    </div>
  );
}

/** The stepper's state: values, step, errors, and the build (FR-001–FR-005). */
function useIntake(options: IntakeOptions) {
  const active = options.roles.filter(isActive).map((r) => r.slug);
  const [start] = useState(() => (options.intake.intake ? fromSaved(options.intake.intake, active) : { values: emptyIntake(), leftOut: false }));
  const [values, setValues] = useState<IntakeValues>(start.values);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<IntakeErrors>({});
  const [build, setBuild] = useState<{ busy: boolean; result?: PlanView; error?: RequestError }>({ busy: false });
  const show = (next: number, found: IntakeErrors) => {
    setStep(next);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) requestAnimationFrame(() => document.getElementById(intakeFieldId(first))?.focus());
  };
  const next = () => {
    const found = stepErrors(step, values);
    if (Object.keys(found).length > 0) return show(step, found);
    show(step + 1, {});
  };
  async function submit() {
    setBuild({ busy: true });
    const result = await buildPlan(toInput(values));
    if (result.ok) return setBuild({ busy: false, result: result.data });
    setBuild({ busy: false, error: result.error });
    const fields = result.error.fields ?? [];
    if (fields.length > 0) show(stepOfField(fields[0]!.field), Object.fromEntries(fields.map((f) => [f.field, f.message])));
  }
  const change = (patch: Partial<IntakeValues>) => setValues((v) => ({ ...v, ...patch }));
  return { values, change, step, errors, next, back: () => show(step - 1, {}), build, submit: () => void submit(), leftOut: start.leftOut };
}

function Wizard({ options }: { options: IntakeOptions }) {
  const s = useIntake(options);
  const props = { values: s.values, errors: s.errors, onChange: s.change, options };
  return (
    <>
      <StepList step={s.step} />
      {s.leftOut && <p className="notice-warning">Left out roles that are closed or archived.</p>}
      <ErrorList errors={s.errors} />
      {s.step === 0 && <DirectionStep {...props} onNext={s.next} />}
      {s.step === 1 && <AboutStep {...props} onNext={s.next} onBack={s.back} />}
      {s.step === 2 && <SelfCheckStep {...props} onNext={s.next} onBack={s.back} />}
      {s.step === 3 && <PlanStep values={s.values} options={options} build={s.build} onBuild={s.submit} onBack={s.back} />}
    </>
  );
}

function useOptions() {
  const states = [useApi(getIntake).state, useApi(getScale).state, useApi(getTaxonomy).state, useApi(getRoles).state] as const;
  const failed = states.find((x) => x.kind === 'error');
  if (failed?.kind === 'error') return { error: failed.error };
  const [intake, scale, taxonomy, roles] = [dataOf(states[0]), dataOf(states[1]), dataOf(states[2]), dataOf(states[3])];
  if (!intake || !scale || !taxonomy || !roles) return {};
  return { options: { intake, scale, taxonomy, roles: roles.roles } satisfies IntakeOptions };
}

/** Getting started (wireframe `plan-intake`, contracts/ui.md). */
export function IntakeScreen() {
  useDocumentTitle('Getting started');
  const { options, error } = useOptions();
  return (
    <section className="screen" aria-labelledby="screen-title">
      {options?.intake.hasPlan && <Link to="/plan" className="back-link">← Prep plan</Link>}
      <h1 id="screen-title">Let's build your prep plan</h1>
      {error && <p role="alert" className="status status-error">{error.message}</p>}
      {!error && !options && <p className="hint">Loading…</p>}
      {options && !options.intake.library && (
        <p className="notice-warning">Choose a library folder in Settings to keep your plan. <Link to="/settings">Open Settings</Link></p>
      )}
      {options?.intake.library && <Wizard options={options} />}
    </section>
  );
}
