import type { Competency, RehearseResult, StoryRole, StorySource, StoryView } from '@interview-prep/shared';
import { type FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { createStory, deleteStory, getBank, getDraft, getStory, rehearseStory, updateStory } from './api.ts';
import { lastRehearsedText } from './format.ts';
import { StoryFields } from './StoryFields.tsx';
import { emptyForm, formErrors, formOf, sameForm, serverErrors, type StoryForm, toInput } from './storyForm.ts';

interface EditorProps {
  initial: StoryForm;
  competencies: readonly Competency[];
  roles: readonly StoryRole[];
  view?: StoryView | undefined;
  meta?: { source: StorySource; sourceRef: string } | undefined;
  note?: string | undefined;
}

const SOURCE_TEXT: Readonly<Record<StorySource, string>> = { manual: 'written here', feedback: 'saved from a feedback report', inbox: 'drafted from the inbox', coach: 'from the coach' };

function Facts({ view }: { view: StoryView }) {
  const { story, rehearsals } = view;
  const score = rehearsals.lastScore === null ? '' : ` · last score ${rehearsals.lastScore.toFixed(1)}/5`;
  return (
    <p className="hint story-facts">
      {`Last rehearsed: ${lastRehearsedText(story.lastRehearsed)} · Rehearsed ${rehearsals.count} ${rehearsals.count === 1 ? 'time' : 'times'}${score} · Source: ${SOURCE_TEXT[story.source]}`}
      {rehearsals.lastSession && <> · <Link to={`/feedback/${encodeURIComponent(rehearsals.lastSession)}`}>last rehearsal</Link></>}
    </p>
  );
}

/** The live screen's note when no question fits the story (spec US4 scenario 2). */
function rehearsalNotice(result: RehearseResult, competencies: readonly Competency[]): { notice: string } | null {
  if (!result.fallback) return null;
  const name = competencies.find((c) => c.id === result.competency)?.name;
  const question = result.session.questions[0]?.title;
  return { notice: `No question in your bank fits ${name ?? 'this story'}, so you get a behavioral question instead${question ? `: ${question}` : ''}.` };
}

function useEditor(props: EditorProps) {
  const { initial, view, meta } = props;
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState((useLocation().state as { status?: string } | null)?.status ?? '');
  const [busy, setBusy] = useState(false);
  const [current, setCurrent] = useState(view);
  const slug = view?.story.slug;
  async function save(event: FormEvent) {
    event.preventDefault();
    const local = formErrors(form);
    setErrors(local);
    if (Object.keys(local).length > 0) return setStatus('Check the marked fields.');
    setBusy(true);
    const result = slug ? await updateStory(slug, toInput(form)) : await createStory(toInput(form), meta ?? {});
    setBusy(false);
    if (!result.ok) return (setErrors(serverErrors(result.error.fields)), setStatus(result.error.message));
    if (!slug) return navigate(`/story-bank/${encodeURIComponent(result.data.story.slug)}`, { replace: true, state: { status: 'Saved' } });
    setSaved(form);
    setCurrent(result.data);
    setStatus('Saved');
  }
  async function rehearse() {
    setBusy(true);
    const result = await rehearseStory(slug!);
    setBusy(false);
    if (result.ok) return navigate(`/live/${encodeURIComponent(result.data.session.id)}`, { state: rehearsalNotice(result.data, props.competencies) });
    setStatus(result.error.message);
  }
  async function remove() {
    if (!window.confirm(`Delete “${saved.title}”? Its file is removed from your library.`)) return;
    const result = await deleteStory(slug!);
    if (result.ok) return navigate('/story-bank', { state: { status: `Deleted “${saved.title}”.` } });
    setStatus(result.error.message);
  }
  return { form, setForm, errors, status, busy, current, dirty: !sameForm(form, saved), save, rehearse, remove };
}

function Editor(props: EditorProps) {
  const e = useEditor(props);
  const { note } = props;
  const view = e.current;
  const draft = view?.story.draft ?? false;
  const savedStory = view !== undefined && !draft;
  return (
    <form className="story-form" onSubmit={(ev) => void e.save(ev)} noValidate>
      {note && <p className="notice-info">{note}</p>}
      {draft && <p className="notice-info">Draft from the inbox — Save marks it ready.</p>}
      {view && <Facts view={view} />}
      <StoryFields form={e.form} errors={e.errors} onChange={(patch) => e.setForm({ ...e.form, ...patch })} competencies={props.competencies} roles={props.roles} />
      <div className="actions">
        <button type="submit" className={savedStory ? 'button' : 'button-primary'} disabled={e.busy}>Save story</button>
        {view && <button type="button" className={savedStory ? 'button-primary' : 'button'} disabled={e.busy || e.dirty} onClick={() => void e.rehearse()}>Rehearse this story</button>}
        {view && <button type="button" className="button-ghost" disabled={e.busy} onClick={() => void e.remove()}>Delete</button>}
      </div>
      {view && e.dirty && <p className="hint">Save your changes to rehearse this version.</p>}
      <p role="status" className={Object.keys(e.errors).length > 0 ? 'status status-error' : 'status'}>{e.status}</p>
    </form>
  );
}

function Existing({ slug }: { slug: string }) {
  const { state } = useApi(() => getStory(slug), slug);
  useDocumentTitle(state.kind === 'ok' ? state.data.story.title : 'Story');
  if (state.kind === 'loading') return <p className="hint">Loading the story…</p>;
  if (state.kind === 'error') return <><h1 id="screen-title">Story not found</h1><p role="alert" className="status status-error">{state.error.message}</p></>;
  const view = state.data;
  return (
    <>
      <h1 id="screen-title">{view.story.title}</h1>
      <Editor key={view.story.updated ?? view.story.slug} initial={formOf(view.story)} competencies={view.competencies} roles={view.roles} view={view} />
    </>
  );
}

function New() {
  useDocumentTitle('New story');
  const [params] = useSearchParams();
  const session = params.get('session');
  const question = params.get('question');
  const bank = useApi(getBank).state;
  const draft = useApi(() => (session && question ? getDraft(session, question) : Promise.resolve({ ok: true as const, data: null })), `${session}:${question}`).state;
  if (bank.kind === 'loading' || draft.kind === 'loading') return <p className="hint">Loading…</p>;
  if (bank.kind === 'error') return <p role="alert" className="status status-error">{bank.error.message}</p>;
  if (!bank.data.library) return <p className="hint">Choose a library folder in Settings to keep your stories. <Link to="/settings">Open Settings</Link></p>;
  const prefill = draft.kind === 'ok' ? draft.data : null;
  return (
    <>
      <h1 id="screen-title">New story</h1>
      {draft.kind === 'error' && <p role="alert" className="status status-error">{draft.error.message}</p>}
      <Editor initial={prefill ? formOf(prefill.input) : emptyForm(params.get('competency'))} competencies={bank.data.competencies} roles={bank.data.roles}
        meta={prefill ? { source: prefill.source, sourceRef: prefill.sourceRef } : undefined} note={prefill ? `From your answer in the ${prefill.from}. Check each part and save.` : undefined} />
    </>
  );
}

/** The story editor (wireframe `story-bank` note 2): new, prefilled from feedback, or a saved story with Rehearse. */
export function StoryEditorScreen() {
  const slug = useParams().slug;
  return (
    <section className="screen" aria-labelledby="screen-title">
      <Link to="/story-bank" className="back-link">← Story bank</Link>
      {slug ? <Existing slug={slug} /> : <New />}
    </section>
  );
}
