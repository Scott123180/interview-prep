import { LATER_TYPES, type Question, type Scale, type TaxonomyWithCounts } from '@interview-prep/shared';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { AttemptsCard } from '../history/index.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { deleteQuestion, getQuestion, getScale, getTaxonomy } from './api.ts';
import { categoryLabel } from './bankView.ts';
import { sourceLabel } from './format.ts';
import { dataOf, useApi } from '../api/useApi.ts';

const BANK = '/question-bank';

const trackLabel = (tracks: readonly string[]) => (tracks.length === 1 ? `${tracks[0]!.toUpperCase()} track` : `${tracks.map((t) => t.toUpperCase()).join(' and ')} tracks`);

function levelLabel(levels: readonly string[], scale: Scale | undefined): string {
  if (levels.length === 0) return 'Any level';
  const names = new Map([...(scale?.tracks.em.levels ?? []), ...(scale?.tracks.ic.levels ?? [])].map((l) => [l.id, l.name]));
  return levels.map((id) => names.get(id) ?? id).join(' · ');
}

function originNote(q: Question): string {
  if (q.origin === 'built-in') return 'Built-in question';
  return q.source === 'built-in' ? 'Your copy of a built-in question' : 'Your question';
}

function Facts({ q, taxonomy, scale }: { q: Question; taxonomy: TaxonomyWithCounts | undefined; scale: Scale | undefined }) {
  const facts = [categoryLabel(taxonomy, q.category, q.subcategory), trackLabel(q.tracks), levelLabel(q.levels, scale), ...(q.difficulty ? [q.difficulty] : []), ...q.tags, sourceLabel(q), ...(q.verified === false ? ['Unverified'] : [])];
  return (
    <ul className="tag-list" aria-label="About this question">
      {facts.map((fact, i) => <li key={`${i}-${fact}`} className="tag">{fact}</li>)}
    </ul>
  );
}

function ListCard({ id, title, items, empty }: { id: string; title: string; items: readonly string[]; empty: string }) {
  return (
    <section className="card" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {items.length > 0 ? <ul className="plain-list">{items.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="hint">{empty}</p>}
    </section>
  );
}

function Later({ id, title, text, milestone }: { id: string; title: string; text: string; milestone: string }) {
  return (
    <section className="card card-muted" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <p className="hint">{text}</p>
      <p className="badge">Coming in {milestone}</p>
    </section>
  );
}

const practiceLink = (id: string) => `/practice?${new URLSearchParams({ question: id }).toString()}`;

/** Practice this question: Practice prefilled with it (D-076); system design and coding wait for M7 (FR-011). */
function PracticeAction({ q }: { q: Question }) {
  const later = LATER_TYPES[q.category];
  if (!later) return <Link className="button" to={practiceLink(q.id)}>Practice this question</Link>;
  return (
    <>
      <button type="button" className="button" disabled aria-describedby="practice-later">Practice this question</button>
      <span id="practice-later" className="badge">Coming in {later}</span>
    </>
  );
}

/** Delete (library question) or revert (library copy of a built-in one), after confirmation (FR-022). */
function useDelete(q: Question, onError: (message: string) => void) {
  const navigate = useNavigate();
  const isCopy = q.source === 'built-in';
  const label = isCopy ? 'Revert to built-in' : 'Delete';
  async function run() {
    const ask = isCopy ? `Revert "${q.title}" to the built-in version? Your edits are deleted.` : `Delete "${q.title}"? Its file is removed from your library.`;
    if (!window.confirm(ask)) return;
    const result = await deleteQuestion(q.id);
    if (!result.ok) return onError(result.error.message);
    const status = result.data.restored ? `Reverted "${q.title}" to the built-in version.` : `Deleted "${q.title}".`;
    navigate(BANK, { state: { status } });
  }
  return { label, run };
}

function Detail({ q, taxonomy, scale }: { q: Question; taxonomy: TaxonomyWithCounts | undefined; scale: Scale | undefined }) {
  useDocumentTitle(q.title);
  const arrived = (useLocation().state as { status?: string } | null)?.status;
  const [status, setStatus] = useState({ message: arrived ?? '', isError: false });
  const remove = useDelete(q, (message) => setStatus({ message, isError: true }));
  return (
    <>
      <h1 id="screen-title">{q.title}</h1>
      <Facts q={q} taxonomy={taxonomy} scale={scale} />
      <p className="hint">{originNote(q)} · <code>{q.path}</code></p>
      {q.verified === false && (
        <p className="notice-warning">
          Reported by candidates, not verified.{q.sourceUrl && <> Source: <a href={q.sourceUrl} target="_blank" rel="noreferrer">{q.sourceUrl}</a></>}
        </p>
      )}
      <section className="card" aria-label="Question text"><p className="question-text">{q.text}</p></section>
      <div className="card-grid">
        <ListCard id="signals-title" title="What interviewers look for" items={q.signals} empty="None yet. Add the signals a strong answer shows with Edit." />
        <ListCard id="follow-ups-title" title="Likely follow-ups" items={q.followUps} empty="None yet. Add follow-ups the interviewer may ask with Edit." />
        <Later id="stories-title" title="Stories that fit" text="Your STAR stories that fit this question will show here." milestone="M6" />
      </div>
      <AttemptsCard questionId={q.id} practiceLink={LATER_TYPES[q.category] ? null : practiceLink(q.id)} />
      <div className="actions">
        <Link className="button-primary" to={`${BANK}/questions/${encodeURIComponent(q.id)}/edit`}>Edit</Link>
        <PracticeAction q={q} />
        <Link className="button-ghost" to={`/coach?${new URLSearchParams({ mode: 'prep', question: q.id }).toString()}`}>Prep with coach</Link>
        {q.origin === 'library' && <button type="button" className="button-ghost" onClick={() => void remove.run()}>{remove.label}</button>}
      </div>
      <p role="status" className={status.isError ? 'status status-error' : 'status'}>{status.message}</p>
    </>
  );
}

/** Question detail (wireframe `question`): metadata, file path, signals, follow-ups, actions. */
export function QuestionDetailScreen() {
  const id = useParams().id ?? '';
  const question = useApi(() => getQuestion(id), id);
  const taxonomy = useApi(getTaxonomy);
  const scale = useApi(getScale);
  return (
    <section className="screen" aria-labelledby="screen-title">
      <Link to={BANK} className="back-link">← Question bank</Link>
      {question.state.kind === 'loading' && <p className="hint">Loading the question…</p>}
      {question.state.kind === 'error' && <NotLoaded message={question.state.error.message} />}
      {question.state.kind === 'ok' && <Detail q={question.state.data} taxonomy={dataOf(taxonomy.state)} scale={dataOf(scale.state)} />}
    </section>
  );
}

function NotLoaded({ message }: { message: string }) {
  useDocumentTitle('Question not found');
  return (
    <>
      <h1 id="screen-title">Question not found</h1>
      <p>{message}</p>
      <p><Link to={BANK}>Back to the question bank</Link></p>
    </>
  );
}
