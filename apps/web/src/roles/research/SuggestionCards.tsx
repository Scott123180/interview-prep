import { type Brief, FINDING_LABELS, type FindingAction, type FindingKind, type FindingState } from '@interview-prep/shared';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Citations } from './Citations.tsx';

type Act = (kind: FindingKind, action: FindingAction) => void;
interface CardProps {
  brief: Brief;
  /** The role's values grading uses now, maybe from an earlier brief. */
  inUse: readonly { name: string }[];
  slug: string;
  company: string;
  busy: boolean;
  act: Act;
}

const TITLES: Record<FindingKind, string> = { values: 'Company values', persona: 'Interviewer persona', questions: 'Reported questions', level: 'Level hint', process: 'Process hint' };

function Card({ kind, state, busy, act, children, accepted, acceptLabel }: { kind: FindingKind; state: FindingState; busy: boolean; act: Act; children: ReactNode; accepted?: ReactNode; acceptLabel?: ReactNode }) {
  return (
    <section className="card research-suggestion" aria-labelledby={`suggestion-${kind}-title`}>
      <h3 id={`suggestion-${kind}-title`}>{TITLES[kind]}</h3>
      {children}
      <div className="actions">
        {state === 'pending' && acceptLabel}
        {state === 'pending' && <button type="button" className="button-ghost" disabled={busy} onClick={() => act(kind, 'dismiss')} aria-describedby={`suggestion-${kind}-title`}>Dismiss</button>}
        {state === 'accepted' && accepted}
        {state === 'dismissed' && <><span className="tag">Dismissed</span><button type="button" className="button-ghost" disabled={busy} onClick={() => act(kind, 'restore')}>Undo dismiss</button></>}
      </div>
    </section>
  );
}

function ValuesCard({ brief, inUse, busy, act }: CardProps) {
  const s = brief.suggestions.values;
  const earlier = inUse.length > 0 && s?.state !== 'accepted';
  const note = earlier && (
    <p className="notice-warning">
      {`Grading uses now: ${inUse.map((v) => v.name).join(' · ')} (from an earlier brief).`}{' '}
      <button type="button" className="button-ghost" disabled={busy} onClick={() => act('values', 'remove')}>Remove from grading</button>
    </p>
  );
  if (!s) return note ? <section className="card research-suggestion" aria-labelledby="suggestion-values-title"><h3 id="suggestion-values-title">{TITLES.values}</h3>{note}</section> : null;
  return (
    <Card kind="values" state={s.state} busy={busy} act={act}
      acceptLabel={<button type="button" className="button button-primary" disabled={busy} onClick={() => act('values', 'accept')}>{earlier ? 'Use these instead' : 'Add to grading'}</button>}
      accepted={<><span>Added to behavioral grading for this role ✓</span><button type="button" className="button-ghost" disabled={busy} onClick={() => act('values', 'remove')}>Remove from grading</button></>}>
      {note}
      <ul className="plain-list">
        {s.items.map((v) => <li key={v.name}><b>{v.name}</b>{v.description ? ` — ${v.description}` : ''} <Citations refs={v.sources} sources={brief.sources} /></li>)}
      </ul>
    </Card>
  );
}

function PersonaCard({ brief, busy, act, slug, company }: CardProps) {
  const s = brief.suggestions.persona;
  if (!s) return null;
  return (
    <Card kind="persona" state={s.state} busy={busy} act={act}
      acceptLabel={<button type="button" className="button button-primary" disabled={busy} onClick={() => act('persona', 'accept')}>Add persona</button>}
      accepted={<><span>Added to practice for this role ✓</span><Link to={`/practice?${new URLSearchParams({ role: slug }).toString()}`}>{`Practice for ${company}`}</Link></>}>
      <p><b>{s.name}</b> <span className="tag">{`${s.pushback} pushback`}</span></p>
      <p>{s.description} <Citations refs={s.sources} sources={brief.sources} /></p>
      {s.rounds.length > 0 && <p className="hint">{`Rounds: ${s.rounds.join(', ')}`}</p>}
    </Card>
  );
}

function QuestionsCard({ brief, busy, act, slug }: CardProps) {
  const s = brief.suggestions.questions;
  if (!s) return null;
  const name = `Reported: ${brief.company}`;
  const collection = s.collection ? `/question-bank?${new URLSearchParams({ tab: 'collections', collection: s.collection }).toString()}` : '/question-bank';
  return (
    <Card kind="questions" state={s.state} busy={busy} act={act}
      acceptLabel={<Link className="button button-primary" to={`/question-bank/import?${new URLSearchParams({ research: slug }).toString()}`}>Review questions</Link>}
      accepted={<Link to={collection}>{`Added to ${name}`}</Link>}>
      <p className="hint">Questions candidates report. They go through the import review and stay marked unverified.</p>
      <ul className="plain-list">
        {s.items.map((q, i) => <li key={i}>{q.text} <span className="tag">Unverified</span> <Citations refs={q.sources} sources={brief.sources} /></li>).slice(0, 12)}
      </ul>
      {s.items.length > 12 && <p className="hint">{`And ${s.items.length - 12} more in the review.`}</p>}
    </Card>
  );
}

function HintCard({ kind, brief, busy, act }: CardProps & { kind: 'level' | 'process' }) {
  const s = brief.suggestions[kind];
  if (!s) return null;
  return (
    <Card kind={kind} state={s.state} busy={busy} act={act}>
      <p>{s.text} <Citations refs={s.sources} sources={brief.sources} /></p>
      <p className="hint">Never applied automatically. Change the level or rounds on Overview.</p>
    </Card>
  );
}

/** The suggestions that can change the app, each with Accept / Dismiss (wireframe `role` note 6, FR-014). */
export function SuggestionCards(props: CardProps) {
  const s = props.brief.suggestions;
  if (!s.values && !s.persona && !s.questions && !s.level && !s.process && props.inUse.length === 0) return null;
  return (
    <section aria-labelledby="research-suggestions-title" className="research-suggestions">
      <h2 id="research-suggestions-title">Suggestions from research</h2>
      <p className="hint">Suggestions with their sources. Nothing changes until you accept it.</p>
      <div className="research-sections">
        <ValuesCard {...props} />
        <PersonaCard {...props} />
        <QuestionsCard {...props} />
        <HintCard {...props} kind="level" />
        <HintCard {...props} kind="process" />
      </div>
    </section>
  );
}

/** What the status line says after an action. */
export function actionStatus(kind: FindingKind, action: FindingAction): string {
  if (action === 'dismiss') return 'Dismissed.';
  if (action === 'restore') return `Brought back the ${FINDING_LABELS[kind]}.`;
  if (action === 'remove') return 'Values removed from grading.';
  return kind === 'values' ? 'Values added to grading.' : 'Persona added.';
}
