import type { ConfirmItem, ImportResult, ImportRow, PreviewResponse, ResearchQuestionsResult } from '@interview-prep/shared';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import type { RequestError, Result } from '../api/request.ts';
import { dataOf, useApi } from '../api/useApi.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { getQuestionsPreview, markImported, privacyLine } from '../inbox/index.ts';
import { confirmReportedQuestions, getReportedQuestions } from '../roles/index.ts';
import { confirmImport, getPasteInfo, getTaxonomy, previewImport, previewPasted } from './api.ts';
import { ChooseSourceStep } from './ChooseSourceStep.tsx';
import { DoneStep } from './DoneStep.tsx';
import { type Choice, choose, confirmItems, doneCounts, initialReview, type Review, toggle } from './review.ts';
import { ReviewStep } from './ReviewStep.tsx';
import { plural, titleOf } from './rowText.ts';
import { pathOf, readSelection, sourceLabel, visibleFiles } from './selection.ts';

type Step = 'choose' | 'review' | 'done';
const STEPS: { id: Step; label: string }[] = [
  { id: 'choose', label: '1 · Choose source' },
  { id: 'review', label: '2 · Review' },
  { id: 'done', label: '3 · Done' },
];

/** A refused import in plain words, naming each problem row by its title (FR-021). */
function refusal(error: RequestError, rows: ImportRow[]): string {
  const details = (error.fields ?? []).map((f) => {
    const [, index, field] = /^items\.(\d+)\.(.+)$/.exec(f.field) ?? [];
    const row = index === undefined ? undefined : rows[Number(index)];
    return row ? `${titleOf(row)}: ${field} — ${f.message}` : f.message;
  });
  return error.code === 'validation_failed' ? ['Nothing was imported.', ...details].join(' ') : error.message;
}

/** Where the questions under review came from: files, pasted text (010), an inbox suggestion (010) or a role's research (018). */
type Origin = { kind: 'files' } | { kind: 'paste'; dropped: number } | { kind: 'inbox'; item: string; suggestion: string; source: string } | { kind: 'research'; slug: string; source: string };

const researchTab = (slug: string) => `/roles/${encodeURIComponent(slug)}?tab=research`;

/** The research endpoint answers with the questions it wrote; the done step lists their folders. */
function asImportResult(result: ResearchQuestionsResult): ImportResult {
  const folders = [...new Set(result.questions.map((q) => q.path.split('/').slice(0, -1).join('/')))];
  return { collection: result.collection, questions: result.questions, folders };
}

/** Confirm the checked rows where they came from: the research endpoint marks them unverified (D-292). */
async function confirmFrom(origin: Origin, source: string, items: ConfirmItem[]): Promise<Result<ImportResult>> {
  if (origin.kind !== 'research') return confirmImport({ source, items });
  const response = await confirmReportedQuestions(origin.slug, items);
  return response.ok ? { ok: true, data: asImportResult(response.data) } : response;
}

/** The import flow's state and actions: chosen files or pasted text, preview, review, result. */
function useImportFlow() {
  const [step, setStep] = useState<Step>('choose');
  const [files, setFiles] = useState<File[]>([]);
  const [preview, setPreview] = useState<PreviewResponse>();
  const [review, setReview] = useState<Review>({});
  const [result, setResult] = useState<ImportResult>();
  const [status, setStatus] = useState({ message: '', isError: false });
  const [busy, setBusy] = useState(false);
  const [origin, setOrigin] = useState<Origin>({ kind: 'files' });

  const add = (more: File[]) => setFiles((current) => {
    const seen = new Set(current.map(pathOf));
    return [...current, ...visibleFiles(more).filter((f) => !seen.has(pathOf(f)))];
  });
  const fail = (message: string) => setStatus({ message, isError: true });

  async function read() {
    setBusy(true);
    setStatus({ message: `Reading ${plural(files.length, 'file')}…`, isError: false });
    let selection: Awaited<ReturnType<typeof readSelection>>;
    let response: Awaited<ReturnType<typeof previewImport>> | undefined;
    try {
      selection = await readSelection(files);
      response = selection.ok ? await previewImport(selection.files) : undefined;
    } catch {
      // A chosen file that changed or vanished since it was picked cannot be read.
      return fail('A chosen file could not be read. Choose the files again.');
    } finally {
      setBusy(false);
    }
    if (!selection.ok) return fail(selection.message);
    if (!response?.ok) return fail(response?.error.message ?? '');
    toReview(response.data, { kind: 'files' });
  }

  function toReview(found: PreviewResponse, from: Origin) {
    setPreview(found);
    setReview(initialReview(found.rows));
    setOrigin(from);
    setStatus({ message: '', isError: false });
    setStep('review');
  }

  /** One extraction call on press; a failure stays on step 1 with its message (FR-026, FR-014). */
  async function find(text: string) {
    setBusy(true);
    setStatus({ message: 'Finding questions… this can take a minute.', isError: false });
    const response = await previewPasted(text);
    setBusy(false);
    if (!response.ok) return fail(response.error.message);
    toReview(response.data.preview, { kind: 'paste', dropped: response.data.dropped });
  }

  /** Open an inbox item's questions at the review step (FR-025). */
  async function fromInbox(item: string, suggestion: string) {
    setBusy(true);
    const response = await getQuestionsPreview(item, suggestion);
    setBusy(false);
    if (!response.ok) return fail(response.error.message);
    toReview(response.data.preview, { kind: 'inbox', item, suggestion, source: response.data.source });
  }

  /** Open a role's reported questions at the review step (018 FR-021). */
  async function fromResearch(slug: string) {
    setBusy(true);
    const response = await getReportedQuestions(slug);
    setBusy(false);
    if (!response.ok) return fail(response.error.message);
    toReview(response.data.preview, { kind: 'research', slug, source: response.data.source });
  }

  async function importChecked() {
    const rows = preview?.rows ?? [];
    const items = confirmItems(rows, review);
    const confirmedRows = rows.filter((r) => review[r.key]?.checked && r.draft);
    setBusy(true);
    setStatus({ message: `Importing ${plural(items.length, 'question')}…`, isError: false });
    const source = origin.kind === 'files' ? sourceLabel(files) : origin.kind === 'paste' ? 'pasted text' : origin.source;
    const response = await confirmFrom(origin, source, items);
    const recorded = response.ok && origin.kind === 'inbox' ? await markImported(origin.item, origin.suggestion, response.data.collection.id) : undefined;
    setBusy(false);
    if (!response.ok) return fail(refusal(response.error, confirmedRows));
    setResult(response.data);
    setStatus(recorded && !recorded.ok ? { message: `Imported, but the inbox could not mark the suggestion: ${recorded.error.message}`, isError: true } : { message: '', isError: false });
    setStep('done');
  }

  function restart() {
    setFiles([]);
    setPreview(undefined);
    setResult(undefined);
    setOrigin({ kind: 'files' });
    setStep('choose');
  }

  const onToggle = (row: ImportRow, checked: boolean) => setReview((r) => toggle(r, row, checked));
  const onChoose = (row: ImportRow, choice: Choice) => setReview((r) => choose(r, row, choice));
  return { step, setStep, files, add, clear: () => setFiles([]), preview, review, result, status, busy, origin, read, find, fromInbox, fromResearch, importChecked, restart, onToggle, onChoose };
}

/** The review summary for questions that did not come from files. */
function summaryOf(origin: Origin, preview: PreviewResponse): string | undefined {
  if (origin.kind === 'files') return undefined;
  const found = `Found ${plural(preview.questionCount, 'question')} in ${origin.kind === 'paste' ? 'pasted text' : `“${origin.source}”`}.`;
  if (origin.kind !== 'paste' || origin.dropped === 0) return found;
  return `${found} ${origin.dropped} ${origin.dropped === 1 ? 'was' : 'were'} left out because ${origin.dropped === 1 ? 'its quote is' : 'their quotes are'} not in the text.`;
}

/** Import questions (wireframe `import`): choose source → review → done. */
export function ImportScreen() {
  useDocumentTitle('Import questions');
  const flow = useImportFlow();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const inboxItem = search.get('inbox');
  const inboxSuggestion = search.get('suggestion');
  const researchSlug = search.get('research');
  const taxonomy = dataOf(useApi(getTaxonomy).state);
  const pasteInfo = dataOf(useApi(getPasteInfo).state);
  useEffect(() => {
    if (inboxItem && inboxSuggestion) void flow.fromInbox(inboxItem, inboxSuggestion);
    else if (researchSlug) void flow.fromResearch(researchSlug);
    // Opened once per inbox or research link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inboxItem, inboxSuggestion, researchSlug]);
  const { origin } = flow;
  const back = origin.kind === 'inbox' ? { to: '/inbox', label: 'Back to inbox' } : origin.kind === 'research' ? { to: researchTab(origin.slug), label: 'Back to research' } : undefined;
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else heading.current?.focus();
  }, [flow.step]);

  const title = flow.step === 'done' && flow.result ? `Imported ${plural(flow.result.questions.length, 'question')}.` : STEPS.find((s) => s.id === flow.step)!.label;
  return (
    <section className="screen" aria-labelledby="screen-title">
      <Link className="back-link" to="/question-bank">← Question bank</Link>
      <h1 id="screen-title">Import questions</h1>
      <ol className="steps" aria-label="Import steps">
        {STEPS.map((s) => <li key={s.id} aria-current={s.id === flow.step ? 'step' : undefined}>{s.label}</li>)}
      </ol>
      <h2 ref={heading} tabIndex={-1} className="step-title">{title}</h2>
      {flow.step === 'choose' && (
        <ChooseSourceStep files={flow.files} busy={flow.busy} onAdd={flow.add} onClear={flow.clear} onRead={() => void flow.read()}
          privacy={pasteInfo ? privacyLine(pasteInfo.extraction, 'Find questions sends the text', 'Find questions') : ''}
          onFind={(text) => void flow.find(text)} />
      )}
      {flow.step === 'review' && flow.preview && (
        <ReviewStep preview={flow.preview} review={flow.review} taxonomy={taxonomy} busy={flow.busy} onToggle={flow.onToggle} onChoose={flow.onChoose}
          summary={summaryOf(flow.origin, flow.preview)} onImport={() => void flow.importChecked()} onBack={() => (back ? void navigate(back.to) : flow.setStep('choose'))} />
      )}
      {flow.step === 'done' && flow.result && flow.preview && <DoneStep result={flow.result} skipped={doneCounts(flow.preview.rows, flow.review)} onMore={flow.restart} back={back} />}
      <p role="status" className={flow.status.isError ? 'status status-error' : 'status'}>{flow.status.message}</p>
    </section>
  );
}
