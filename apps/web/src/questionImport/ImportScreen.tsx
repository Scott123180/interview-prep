import type { ImportResult, ImportRow, PreviewResponse } from '@interview-prep/shared';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { RequestError } from '../api/request.ts';
import { dataOf, useApi } from '../api/useApi.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { confirmImport, getTaxonomy, previewImport } from './api.ts';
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

/** The import flow's state and actions: chosen files, preview, review, result. */
function useImportFlow() {
  const [step, setStep] = useState<Step>('choose');
  const [files, setFiles] = useState<File[]>([]);
  const [preview, setPreview] = useState<PreviewResponse>();
  const [review, setReview] = useState<Review>({});
  const [result, setResult] = useState<ImportResult>();
  const [status, setStatus] = useState({ message: '', isError: false });
  const [busy, setBusy] = useState(false);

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
    setPreview(response.data);
    setReview(initialReview(response.data.rows));
    setStatus({ message: '', isError: false });
    setStep('review');
  }

  async function importChecked() {
    const rows = preview?.rows ?? [];
    const items = confirmItems(rows, review);
    const confirmedRows = rows.filter((r) => review[r.key]?.checked && r.draft);
    setBusy(true);
    setStatus({ message: `Importing ${plural(items.length, 'question')}…`, isError: false });
    const response = await confirmImport({ source: sourceLabel(files), items });
    setBusy(false);
    if (!response.ok) return fail(refusal(response.error, confirmedRows));
    setResult(response.data);
    setStatus({ message: '', isError: false });
    setStep('done');
  }

  function restart() {
    setFiles([]);
    setPreview(undefined);
    setResult(undefined);
    setStep('choose');
  }

  const onToggle = (row: ImportRow, checked: boolean) => setReview((r) => toggle(r, row, checked));
  const onChoose = (row: ImportRow, choice: Choice) => setReview((r) => choose(r, row, choice));
  return { step, setStep, files, add, clear: () => setFiles([]), preview, review, result, status, busy, read, importChecked, restart, onToggle, onChoose };
}

/** Import questions (wireframe `import`): choose source → review → done. */
export function ImportScreen() {
  useDocumentTitle('Import questions');
  const flow = useImportFlow();
  const taxonomy = dataOf(useApi(getTaxonomy).state);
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
      {flow.step === 'choose' && <ChooseSourceStep files={flow.files} busy={flow.busy} onAdd={flow.add} onClear={flow.clear} onRead={() => void flow.read()} />}
      {flow.step === 'review' && flow.preview && (
        <ReviewStep preview={flow.preview} review={flow.review} taxonomy={taxonomy} busy={flow.busy} onToggle={flow.onToggle} onChoose={flow.onChoose}
          onImport={() => void flow.importChecked()} onBack={() => flow.setStep('choose')} />
      )}
      {flow.step === 'done' && flow.result && flow.preview && <DoneStep result={flow.result} skipped={doneCounts(flow.preview.rows, flow.review)} onMore={flow.restart} />}
      <p role="status" className={flow.status.isError ? 'status status-error' : 'status'}>{flow.status.message}</p>
    </section>
  );
}
