import { type AnswerBy, CODING_TYPE, type FeedbackTiming, FULL_LOOP, liveFeedbackUnavailable, SMALL_TALK_UNAVAILABLE, type PracticeSetup, type PracticeSource, type Pushback, type Question, type RoleSummary } from '@interview-prep/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import type { RequestError } from '../api/request.ts';
import { dataOf, useApi } from '../api/useApi.ts';
import { type TtsAvailability, useTtsAvailability } from '../speech/index.ts';
import { effectiveMode, type SttAvailability, useSttAvailability, voiceChoices } from '../voice/index.ts';
import { createLoop, createSession, getQuestionsOf, getRole } from './api.ts';
import { ChoiceGroup } from '../ui/ChoiceGroup.tsx';
import { GENERAL, nextRound, PracticeFor } from './PracticeFor.tsx';
import { applyRole, clearRole } from './rolePrefill.ts';
import { LoopRounds, loopRequest, useLoopPlan } from './LoopRounds.tsx';
import { type Chosen, feedbackFor, smallTalkOffered, defaultMinutes, defaultSetup, LENGTH_OPTIONS, lengthForType, lengthKey, personasFor, type Prefill, type SetupOptions, typeOptions } from './setupForm.ts';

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
  const source = setup.source.kind === 'collection' || setup.source.kind === 'random' ? setup.source : { kind: 'category' as const };
  // A full loop starts at 45 minutes per round (D-381); other types keep the length, timed rounds by phase.
  const onChange = (type: string) => change({ type, source, feedback: feedbackFor(type, setup.feedback), length: type === FULL_LOOP ? { kind: 'minutes', minutes: defaultMinutes(type) } : lengthForType(type, setup.length) });
  return <ChoiceGroup legend="Interview type" name="type" value={setup.type} choices={choices} onChange={onChange} wide />;
}

/** Coding mode: this form is the mock interview; Solo practice opens Solve problems on the chosen pattern (036, FR-040). */
function CodingMode({ setup }: Pick<PartProps, 'setup'>) {
  if (setup.type !== CODING_TYPE) return null;
  const pattern = setup.source.kind === 'category' ? setup.source.subcategory : undefined;
  const to = `/practice?${new URLSearchParams({ tab: 'solve', ...(pattern ? { pattern } : {}) }).toString()}`;
  return (
    <div className="setup-mode" role="group" aria-label="Coding mode">
      <span className="solo-filter-label">Mode</span>
      <span className="ws-chip ws-chip-on" aria-current="true">Mock interview</span>
      <Link className="button-ghost" to={to}>Solo practice: no interviewer →</Link>
    </div>
  );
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
  const offered = personasFor(options.personas, setup.role?.slug);
  const persona = offered.find((p) => p.id === setup.persona);
  if (offered.length === 0) return <p className="notice-warning">No interviewer personas found. Add one in personas/ in your library (a Markdown file with kind: interviewer).</p>;
  const onPersona = (id: string) => change({ persona: id, pushback: options.personas.find((p) => p.id === id)?.pushback ?? setup.pushback });
  return (
    <div className="setup-pair">
      <ChoiceGroup legend="Interviewer" name="persona" value={setup.persona} choices={offered.map((p) => ({ value: p.id, label: p.role ? `${p.name} (from research)` : p.name }))} onChange={onPersona} hint={persona?.description} />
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
      <ChoiceGroup legend={setup.type === FULL_LOOP ? 'Length per round' : 'Length'} name="length" value={lengthKey(setup.length)} choices={lengths} onChange={onLength} />
      <FeedbackChoice setup={setup} change={change} />
    </>
  );
}

/** Feedback timing (029): notes after each answer and live coach hints for conversation interviews only (D-475). */
function FeedbackChoice({ setup, change }: Omit<PartProps, 'options'>) {
  const unavailable = liveFeedbackUnavailable(setup.type, setup.type === FULL_LOOP);
  const choices = [
    { value: 'end', label: 'At the end' },
    { value: 'after-each', label: 'After each answer', unavailable },
    { value: 'hints', label: 'Live coach hints', unavailable },
  ];
  return <ChoiceGroup legend="Feedback" name="feedback" value={setup.feedback} choices={choices} onChange={(v) => change({ feedback: v as FeedbackTiming })} />;
}

/** Answer by: voice when speech to text is available, push to talk by default (016, D-243). */
function AnswerByChoice({ value, stt, change }: { value: AnswerBy; stt: SttAvailability; change: Change }) {
  const choices = voiceChoices(stt.available);
  const hint = stt.available === false ? <>Voice answers need speech to text. {stt.reason} Set it up in <Link to="/settings#speech-title">Settings</Link>.</> : undefined;
  return <ChoiceGroup legend="Answer by" name="answer-by" value={value} choices={choices} onChange={(v) => change({ answerBy: v as AnswerBy })} hint={hint} />;
}

/** Interviewer voice: on by default when voices are available (017, D-270). */
function InterviewerVoiceChoice({ value, tts, change }: { value: boolean; tts: TtsAvailability; change: Change }) {
  const hint = tts.available === false
    ? <>{tts.reason} <Link to="/settings#voices-title">Set up voices in Settings</Link></>
    : "The interviewer's questions are spoken aloud, made on this computer.";
  return (
    <div className="field">
      <label className="checkbox">
        <input type="checkbox" checked={value} disabled={tts.available !== true} aria-describedby="interviewer-voice-hint" onChange={(e) => change({ interviewerVoice: e.target.checked })} />
        Interviewer voice
      </label>
      <p id="interviewer-voice-hint" className="hint">{hint}</p>
    </div>
  );
}

/** Small talk before the first question (028): unticked by default, offered before conversation interviews (D-463, D-464). */
function SmallTalkChoice({ checked, offered, loop, change }: { checked: boolean; offered: boolean; loop: boolean; change: Change }) {
  const hint = offered ? 'A minute or two of warm-up chat before the first question, rated separately.' : SMALL_TALK_UNAVAILABLE;
  return (
    <div className="field">
      <label className="checkbox">
        <input type="checkbox" checked={offered && checked} disabled={!offered} aria-describedby="small-talk-hint" onChange={(e) => change({ smallTalk: e.target.checked })} />
        {loop ? 'Start round 1 with small talk' : 'Start with small talk'}
      </label>
      <p id="small-talk-hint" className="hint">{hint}</p>
    </div>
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

const GENERAL_PRIVACY = 'Your typed answers go to the AI provider set for the Interviewer job in Settings. Your scratchpad stays on this computer.';
const VOICE_PRIVACY = 'Voice is transcribed on this computer; only the text you send goes to the AI provider.';
const NOTES_PRIVACY = 'Notes after each answer send the question and your answers to the provider set for the Grader job.';
const HINTS_PRIVACY = "A coach hint sends the question, your answers so far, your draft and your stories' titles, competencies and results to the provider set for the Coach job.";

/** What notes and hints send (029, FR-004); hints can be asked for in every conversation interview. */
function feedbackPrivacy(setup: PracticeSetup): string {
  // A loop's conversation rounds offer hints on request too (D-475).
  if (setup.type === FULL_LOOP) return ` ${HINTS_PRIVACY}`;
  if (liveFeedbackUnavailable(setup.type, false)) return '';
  return setup.feedback === 'after-each' ? ` ${NOTES_PRIVACY} ${HINTS_PRIVACY}` : ` ${HINTS_PRIVACY}`;
}
const ROLE_PRIVACY = "Sent to the interviewer: your typed answers, and this role's company, title, level, confirmed themes and round. Your scratchpad stays on this computer.";

/** The form's first values; a role from the address or an earlier setup is applied (FR-007). */
function initial(options: SetupOptions, prefill: Prefill): { setup: PracticeSetup; chosen: Chosen | null } {
  const setup = defaultSetup(options, prefill);
  const role = prefill.role;
  if (!role) return { setup: prefill.setup ? clearRole(setup, options) : setup, chosen: null };
  const hinted = applyRole(setup, options, role.detail.role, role.round);
  // A question or type in the address wins over the type the round names (D-183).
  const asked = setup.source.kind === 'question' || (prefill.type !== undefined && setup.type === prefill.type);
  const applied = asked ? { ...hinted, setup: { ...hinted.setup, type: setup.type, source: setup.source } } : hinted;
  // Practice again keeps the earlier choices; only its round follows what the Round select can show.
  const kept = { ...setup, role: role.round ? { slug: role.detail.role.slug, round: role.round } : { slug: role.detail.role.slug } };
  return { setup: prefill.setup ? kept : applied.setup, chosen: { detail: role.detail, notes: applied.notes, round: role.round } };
}

/** "Practice for" state: picking a role loads it and applies it; General drops it (FR-001–FR-006). */
function useRoleChoice(options: SetupOptions, setup: PracticeSetup, setSetup: (s: PracticeSetup) => void, start: Chosen | null) {
  const [chosen, setChosen] = useState<Chosen | null>(start);
  const [loading, setLoading] = useState(false);
  // The latest setup and role request: a role arriving late applies to the form as it is then, and only the last pick counts.
  const latest = useRef(setup);
  useEffect(() => {
    latest.current = setup;
  }, [setup]);
  const request = useRef(0);
  const apply = (detail: Chosen['detail'], round: string | undefined) => {
    const applied = applyRole(latest.current, options, detail.role, round);
    setSetup(applied.setup);
    setChosen({ detail, notes: applied.notes, round });
  };
  async function onRole(slug: string) {
    const mine = ++request.current;
    if (slug === GENERAL) {
      setLoading(false);
      setChosen(null);
      return setSetup(clearRole(latest.current, options));
    }
    setLoading(true);
    const result = await getRole(slug);
    if (mine !== request.current) return;
    setLoading(false);
    if (result.ok) apply(result.data, nextRound(result.data));
  }
  const onRound = (round: string | undefined) => chosen && apply(chosen.detail, round);
  return { chosen, loading, onRole: (slug: string) => void onRole(slug), onRound };
}

const ready = (setup: PracticeSetup) => setup.persona !== '' && !(setup.source.kind === 'question' && !setup.source.question) && !(setup.source.kind === 'collection' && !setup.source.collection);

/** The All options form (contracts/ui.md /practice; FR-002 to FR-010). */
export function SetupForm({ options, prefill, roles }: { options: SetupOptions; prefill: Prefill; roles: readonly RoleSummary[] }) {
  const navigate = useNavigate();
  // The answer mode is chosen fresh each time, not carried over from an earlier setup (D-243).
  // A story rehearsal (019) starts from the story bank only: this form has no story control, so a
  // hidden story would turn any session into a rehearsal, or fail once the story is deleted.
  // A loop link (023) is set only by the loop service: POST /sessions refuses it, so "Practice
  // again" or "Retry" from a loop round would fail if it were carried over.
  const [start0] = useState(() => {
    const first = initial(options, prefill);
    const { answerBy: _earlier, story: _story, loop: _loop, ...setup } = first.setup;
    return { ...first, setup };
  });
  const [setup, setSetup] = useState<PracticeSetup>(start0.setup);
  const stt = useSttAvailability();
  const answerBy = effectiveMode(setup.answerBy, stt.available);
  const tts = useTtsAvailability();
  const interviewerVoice = tts.available === true && setup.interviewerVoice !== false;
  const role = useRoleChoice(options, setup, setSetup, start0.chosen);
  const [state, setState] = useState<{ busy: boolean; error?: RequestError }>({ busy: false });
  const change: Change = useCallback((c) => setSetup((s) => ({ ...s, ...c })), []);
  const isLoop = setup.type === FULL_LOOP;
  const loop = useLoopPlan(options, setup.level, role.chosen);
  const included = loop.plan.rounds.filter((r) => r.type !== null).length;
  const firstRound = loop.plan.rounds.find((r) => r.type !== null)?.type;
  const smallTalk = smallTalkOffered(setup.type, firstRound) && setup.smallTalk === true;
  async function start() {
    setState({ busy: true });
    const { smallTalk: _wanted, ...rest } = setup;
    const chosen = { ...rest, feedback: feedbackFor(setup.type, setup.feedback), answerBy, interviewerVoice, ...(smallTalk ? { smallTalk: true } : {}) };
    if (isLoop) {
      const result = await createLoop(loopRequest(chosen, loop.plan.rounds));
      if (result.ok) return navigate(`/live/${encodeURIComponent(result.data.session.id)}`);
      return setState({ busy: false, error: result.error });
    }
    const result = await createSession(chosen);
    if (result.ok) return navigate(`/live/${encodeURIComponent(result.data.id)}`);
    setState({ busy: false, error: result.error });
  }
  const parts = { options, setup, change };
  const canStart = isLoop ? included > 0 : ready(setup);
  return (
    <form className="setup-form" onSubmit={(e) => { e.preventDefault(); void start(); }}>
      <TypeChoice {...parts} />
      <CodingMode setup={setup} />
      <div className="setup-pair">
        <LevelChoice {...parts} />
        <PracticeFor roles={roles} {...role} hideRound={isLoop} />
      </div>
      {isLoop ? (
        <LoopRounds options={options} setup={setup} chosen={role.chosen} plan={loop.plan} onChange={loop.change} />
      ) : (
        <>
          <InterviewerChoice {...parts} />
          <SourceChoice {...parts} prefilled={prefill.question} />
        </>
      )}
      <Timing setup={setup} change={change} />
      <AnswerByChoice value={answerBy} stt={stt} change={change} />
      <InterviewerVoiceChoice value={interviewerVoice} tts={tts} change={change} />
      <SmallTalkChoice checked={setup.smallTalk === true} offered={smallTalkOffered(setup.type, firstRound)} loop={isLoop} change={change} />
      <p className="hint">{role.chosen ? ROLE_PRIVACY : GENERAL_PRIVACY}{answerBy !== 'typing' && ` ${VOICE_PRIVACY}`}{feedbackPrivacy(setup)}</p>
      <div className="actions">
        <button type="submit" className="button-primary" disabled={state.busy || !canStart} aria-describedby={isLoop && included === 0 ? 'loop-empty-hint' : undefined}>{isLoop ? 'Start loop' : 'Start interview'}</button>
        {isLoop && included === 0 && loop.plan.rounds.length > 0 && <p id="loop-empty-hint" className="hint">Pick a type for at least one round.</p>}
        {state.error && <Refusal error={state.error} />}
      </div>
    </form>
  );
}
