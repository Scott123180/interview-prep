import type { PracticeSetup, PracticeSource, Pushback, Question } from '@interview-prep/shared';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import type { RequestError } from '../api/request.ts';
import { dataOf, useApi } from '../api/useApi.ts';
import { createSession, getQuestionsOf } from './api.ts';
import { ChoiceGroup } from './ChoiceGroup.tsx';
import { defaultSetup, LENGTH_OPTIONS, lengthKey, type Prefill, type SetupOptions, typeOptions } from './setupForm.ts';

type Change = (change: Partial<PracticeSetup>) => void;
interface PartProps {
  options: SetupOptions;
  setup: PracticeSetup;
  change: Change;
}

const PUSHBACK: { value: Pushback; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

function TypeChoice({ options, setup, change }: PartProps) {
  const choices = typeOptions(options.taxonomy).map((t) => ({ value: t.id, label: t.name, hint: t.description, unavailable: t.later && `Coming in ${t.later}` }));
  const onChange = (type: string) => change({ type, source: setup.source.kind === 'collection' || setup.source.kind === 'random' ? setup.source : { kind: 'category' } });
  return <ChoiceGroup legend="Interview type" name="type" value={setup.type} choices={choices} onChange={onChange} wide />;
}

function LevelChoice({ options, setup, change }: PartProps) {
  return (
    <fieldset className="choice-group">
      <legend>Level</legend>
      {(['em', 'ic'] as const).map((track) => (
        <div key={track} role="group" aria-label={options.scale.tracks[track].name} className="choices">
          <span className="choice-track">{options.scale.tracks[track].name}</span>
          {options.scale.tracks[track].levels.map((l) => (
            <label key={l.id} className="choice">
              <input type="radio" name="level" value={l.id} checked={setup.level === l.id} onChange={() => change({ level: l.id })} />
              <span className="choice-label">{l.name}</span>
            </label>
          ))}
        </div>
      ))}
    </fieldset>
  );
}

function InterviewerChoice({ options, setup, change }: PartProps) {
  const persona = options.personas.find((p) => p.id === setup.persona);
  if (options.personas.length === 0) return <p className="notice-warning">No interviewer personas found. Add one in personas/ in your library (a Markdown file with kind: interviewer).</p>;
  const onPersona = (id: string) => change({ persona: id, pushback: options.personas.find((p) => p.id === id)?.pushback ?? setup.pushback });
  return (
    <div className="setup-pair">
      <ChoiceGroup legend="Interviewer" name="persona" value={setup.persona} choices={options.personas.map((p) => ({ value: p.id, label: p.name }))} onChange={onPersona} hint={persona?.description} />
      <ChoiceGroup legend="Pushback" name="pushback" value={setup.pushback} choices={PUSHBACK} onChange={(v) => change({ pushback: v as Pushback })} />
    </div>
  );
}

const SOURCE_CHOICES = [
  { value: 'category', label: 'Category' },
  { value: 'collection', label: 'Collection' },
  { value: 'question', label: 'One question' },
  { value: 'random', label: 'Random' },
];

function sourceOf(kind: string, options: SetupOptions, questions: readonly { id: string }[]): PracticeSource {
  if (kind === 'collection') return { kind, collection: options.collections[0]?.id ?? '' };
  if (kind === 'question') return { kind, question: questions[0]?.id ?? '' };
  return kind === 'random' ? { kind } : { kind: 'category' };
}

function SourceDetail({ options, setup, change, questions }: PartProps & { questions: readonly { id: string; title: string }[] }) {
  const { source } = setup;
  const category = options.taxonomy.categories.find((c) => c.id === setup.type);
  const select = (label: string, value: string, items: { value: string; label: string }[], onChange: (v: string) => void) => (
    <div className="field">
      <label htmlFor={`source-${label}`}>{label}</label>
      <select id={`source-${label}`} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        {items.map((i) => <option key={i.value} value={i.value}>{i.label}</option>)}
      </select>
    </div>
  );
  if (source.kind === 'category') {
    const items = [{ value: '', label: `All of ${category?.name ?? setup.type}` }, ...(category?.subcategories ?? []).map((s) => ({ value: s.id, label: s.name }))];
    return select('Subcategory', source.subcategory ?? '', items, (v) => change({ source: v ? { kind: 'category', subcategory: v } : { kind: 'category' } }));
  }
  if (source.kind === 'collection') return select('Collection', source.collection, options.collections.map((c) => ({ value: c.id, label: c.name })), (v) => change({ source: { kind: 'collection', collection: v } }));
  if (source.kind === 'question') return select('Question', source.question, questions.map((q) => ({ value: q.id, label: q.title })), (v) => change({ source: { kind: 'question', question: v } }));
  return null;
}

function SourceChoice({ options, setup, change, prefilled }: PartProps & { prefilled: Question | undefined }) {
  const listed = dataOf(useApi(() => getQuestionsOf(setup.type), setup.type).state)?.questions ?? [];
  const questions = prefilled && prefilled.category === setup.type && !listed.some((q) => q.id === prefilled.id) ? [prefilled, ...listed] : listed;
  const onKind = (kind: string) => change({ source: sourceOf(kind, options, questions) });
  const first = questions[0]?.id;
  const waiting = setup.source.kind === 'question' && !setup.source.question;
  useEffect(() => {
    if (waiting && first) change({ source: { kind: 'question', question: first } });
  }, [waiting, first, change]);
  return (
    <div className="setup-pair">
      <ChoiceGroup legend="Questions from" name="source" value={setup.source.kind} choices={SOURCE_CHOICES} onChange={onKind} hint="Never practiced questions come first." />
      <SourceDetail options={options} setup={setup} change={change} questions={questions} />
    </div>
  );
}

function Timing({ setup, change }: Omit<PartProps, 'options'>) {
  const lengths = LENGTH_OPTIONS.map((o) => ({ value: lengthKey(o.length), label: o.label }));
  const onLength = (key: string) => change({ length: LENGTH_OPTIONS.find((o) => lengthKey(o.length) === key)!.length });
  return (
    <>
      <ChoiceGroup legend="Length" name="length" value={lengthKey(setup.length)} choices={lengths} onChange={onLength} />
      <ChoiceGroup legend="Feedback" name="feedback" value={setup.feedback} onChange={() => undefined} choices={[
        { value: 'end', label: 'At the end' },
        { value: 'after-each', label: 'After each answer', unavailable: 'Coming with the feedback report' },
        { value: 'hints', label: 'Live coach hints', unavailable: 'Coming in M4' },
      ]} />
      <ChoiceGroup legend="Answer by" name="answer-by" value="typing" onChange={() => undefined} choices={[
        { value: 'push', label: 'Push to talk', unavailable: 'Coming in M5' },
        { value: 'hands-free', label: 'Hands-free', unavailable: 'Coming in M5' },
        { value: 'typing', label: 'Typing' },
      ]} />
    </>
  );
}

/** Why Start was refused; with no library, the way to Settings (spec edge cases). */
function Refusal({ error }: { error: RequestError }) {
  return (
    <p role="alert" className="status status-error">
      {error.message} {error.code === 'no_library' && <Link to="/settings">Open Settings</Link>}
    </p>
  );
}

const ready = (setup: PracticeSetup) => setup.persona !== '' && !(setup.source.kind === 'question' && !setup.source.question) && !(setup.source.kind === 'collection' && !setup.source.collection);

/** The All options form (contracts/ui.md /practice; FR-002 to FR-010). */
export function SetupForm({ options, prefill }: { options: SetupOptions; prefill: Prefill }) {
  const navigate = useNavigate();
  const [setup, setSetup] = useState(() => defaultSetup(options, prefill));
  const [state, setState] = useState<{ busy: boolean; error?: RequestError }>({ busy: false });
  const change: Change = useCallback((c) => setSetup((s) => ({ ...s, ...c })), []);
  async function start() {
    setState({ busy: true });
    const result = await createSession(setup);
    if (result.ok) return navigate(`/live/${encodeURIComponent(result.data.id)}`);
    setState({ busy: false, error: result.error });
  }
  const parts = { options, setup, change };
  return (
    <form className="setup-form" onSubmit={(e) => { e.preventDefault(); void start(); }}>
      <TypeChoice {...parts} />
      <div className="setup-pair">
        <LevelChoice {...parts} />
        <ChoiceGroup legend="Practice for" name="practice-for" value="generic" onChange={() => undefined} choices={[{ value: 'generic', label: 'Generic level only' }]} hint="Practice for a role arrives in M3." />
      </div>
      <InterviewerChoice {...parts} />
      <SourceChoice {...parts} prefilled={prefill.question} />
      <Timing setup={setup} change={change} />
      <p className="hint">Your typed answers go to the AI provider set for the Interviewer job in Settings. Your scratchpad stays on this computer.</p>
      <div className="actions">
        <button type="submit" className="button-primary" disabled={state.busy || !ready(setup)}>Start interview</button>
        {state.error && <Refusal error={state.error} />}
      </div>
    </form>
  );
}
