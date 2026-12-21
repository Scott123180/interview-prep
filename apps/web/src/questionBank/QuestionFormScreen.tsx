import type { Question, Scale, TaxonomyWithCounts } from '@interview-prep/shared';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import type { Result } from '../api/request.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { createQuestion, getQuestion, getScale, getTaxonomy, updateQuestion } from './api.ts';
import { fieldId, QuestionFormFields } from './QuestionFormFields.tsx';
import { clientErrors, emptyValues, type Errors, firstInvalid, type FormValues, fromQuestion, serverErrors, toDraft } from './questionForm.ts';
import { dataOf, useApi } from '../api/useApi.ts';

const BANK = '/question-bank';
const detailPath = (id: string) => `${BANK}/questions/${encodeURIComponent(id)}`;

interface FormProps {
  initial: FormValues;
  taxonomy: TaxonomyWithCounts;
  scale: Scale | undefined;
  cancelTo: string;
  save: (values: FormValues) => Promise<Result<Question>>;
}

/** The form with its submit flow: client checks, save, errors next to fields or open the saved question. */
function QuestionForm({ initial, taxonomy, scale, cancelTo, save }: FormProps) {
  const navigate = useNavigate();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  function fail(next: Errors, message: string) {
    setErrors(next);
    setStatus(message);
    const first = firstInvalid(next);
    if (first) document.getElementById(fieldId(first))?.focus();
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    const local = clientErrors(values);
    if (Object.keys(local).length > 0) return fail(local, 'Fix the highlighted fields; nothing was saved.');
    setBusy(true);
    setStatus('Saving…');
    const result = await save(values);
    setBusy(false);
    if (result.ok) return navigate(detailPath(result.data.id), { state: { status: `Saved to ${result.data.path} in your library.` } });
    const fields = serverErrors(result.error.fields ?? []);
    fail(fields, [result.error.message, fields.form].filter(Boolean).join(' '));
  }
  return (
    <form className="screen question-form" onSubmit={(e) => void submit(e)} noValidate>
      <QuestionFormFields values={values} errors={errors} taxonomy={taxonomy} scale={scale} onChange={(patch) => setValues((v) => ({ ...v, ...patch }))} />
      <div className="actions">
        <button type="submit" className="button-primary" disabled={busy}>Save question</button>
        <Link to={cancelTo} className="button-ghost">Cancel</Link>
      </div>
      <p role="status" className={Object.keys(errors).length > 0 ? 'status status-error' : 'status'}>{status}</p>
    </form>
  );
}

function NewQuestion({ taxonomy, scale }: { taxonomy: TaxonomyWithCounts; scale: Scale | undefined }) {
  const [params] = useSearchParams();
  return <QuestionForm initial={emptyValues(taxonomy, params.get('category'), params.get('subcategory'))} taxonomy={taxonomy} scale={scale} cancelTo={BANK} save={(v) => createQuestion(toDraft(v))} />;
}

function EditQuestion({ id, taxonomy, scale }: { id: string; taxonomy: TaxonomyWithCounts; scale: Scale | undefined }) {
  const question = useApi(() => getQuestion(id), id);
  if (question.state.kind === 'loading') return <p className="hint">Loading the question…</p>;
  if (question.state.kind === 'error') return <p className="status status-error">{question.state.error.message}</p>;
  const q = question.state.data;
  return (
    <>
      <p className="lead">{q.title}</p>
      <QuestionForm initial={fromQuestion(q)} taxonomy={taxonomy} scale={scale} cancelTo={detailPath(id)} save={(v) => updateQuestion(id, toDraft(v))} />
    </>
  );
}

/** Add question (`/question-bank/new`) and Edit question (`/question-bank/questions/:id/edit`). */
export function QuestionFormScreen() {
  const id = useParams().id;
  const title = id === undefined ? 'Add question' : 'Edit question';
  useDocumentTitle(title);
  const taxonomy = useApi(getTaxonomy);
  const scale = useApi(getScale);
  const loaded = dataOf(taxonomy.state);
  return (
    <section className="screen" aria-labelledby="screen-title">
      <Link to={id === undefined ? BANK : detailPath(id)} className="back-link">{id === undefined ? '← Question bank' : '← Back to the question'}</Link>
      <h1 id="screen-title">{title}</h1>
      {taxonomy.state.kind === 'error' && <p className="status status-error">{taxonomy.state.error.message}</p>}
      {!loaded && taxonomy.state.kind === 'loading' && <p className="hint">Loading…</p>}
      {loaded && (id === undefined ? <NewQuestion taxonomy={loaded} scale={dataOf(scale.state)} /> : <EditQuestion id={id} taxonomy={loaded} scale={dataOf(scale.state)} />)}
    </section>
  );
}
