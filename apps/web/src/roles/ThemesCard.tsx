import { type AiUsedInfo, PROVIDER_LABELS, type RoleDetail, type RoleThemes, type ThemesInput } from '@interview-prep/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import type { Result } from '../api/request.ts';
import { extractThemes, saveThemes } from './api.ts';
import { eventDay } from './format.ts';
import { ThemesEditor } from './ThemesEditor.tsx';

type Action = 'extract' | 'save';
type Mode =
  | { kind: 'idle' }
  | { kind: 'busy'; what: Action }
  | { kind: 'editing'; busy: boolean; error: string }
  | { kind: 'failed'; what: Action; message: string };
interface CardProps {
  detail: RoleDetail;
  onUpdate: (detail: RoleDetail) => void;
}

const providerName = (ai: AiUsedInfo) => (ai.provider === 'fake' ? 'the fake provider' : PROVIDER_LABELS[ai.provider]);
const settingText = (ai: AiUsedInfo) => `${providerName(ai)} · ${ai.model} · ${ai.effort}`;
const asInput = (themes: RoleThemes): ThemesInput => ({ themes: themes.themes.map((t) => ({ name: t.name, keywords: t.keywords, ...(t.quote ? { quote: t.quote } : {}) })) });

function ThemeList({ themes }: { themes: RoleThemes }) {
  return (
    <ul className="plain-list themes-list" aria-label="Themes">
      {themes.themes.map((t) => (
        <li key={t.name}>
          <b>{t.name}</b>
          <span className="hint">{t.keywords.join(', ')}</span>
          {t.quote ? <q>{t.quote}</q> : <span className="hint">Added by you</span>}
        </li>
      ))}
    </ul>
  );
}

function ThemesView({ detail }: { detail: RoleDetail }) {
  const themes = detail.themes!;
  return (
    <>
      <p><span className="tag">{themes.status === 'confirmed' ? 'Confirmed ✓' : 'Suggested · not confirmed'}</span></p>
      {detail.themesStale && <p className="notice-warning">The job description changed since these themes were extracted.</p>}
      <ThemeList themes={themes} />
      {themes.leftOut > 0 && <p className="hint">{`${themes.leftOut} left out: ${themes.leftOut === 1 ? 'its quote is' : 'their quotes are'} not in the job description.`}</p>}
      {themes.extractedWith && themes.extractedAt && <p className="hint">{`Extracted with ${settingText(themes.extractedWith)} on ${eventDay(themes.extractedAt)}.`}</p>}
    </>
  );
}

function Actions({ detail, mode, run, edit }: { detail: RoleDetail; mode: Mode; run: (what: Action) => void; edit: () => void }) {
  const { themes } = detail;
  const canExtract = detail.role.jobDescription !== null;
  const extractFailed = mode.kind === 'failed' && mode.what === 'extract';
  const extractLabel = extractFailed ? 'Try again' : themes ? 'Extract again' : 'Extract themes';
  if (mode.kind === 'busy') return <div className="actions"><button type="button" className="button-primary" disabled aria-busy="true">{mode.what === 'extract' ? 'Extracting themes…' : 'Saving themes…'}</button></div>;
  const primaryExtract = !themes || detail.themesStale || extractFailed;
  return (
    <div className="actions">
      {themes?.status === 'suggested' && !primaryExtract && <button type="button" className="button-primary" onClick={() => run('save')}>Confirm themes</button>}
      {themes && <button type="button" className="button" onClick={edit}>Edit</button>}
      {canExtract && <button type="button" className={primaryExtract ? 'button-primary' : 'button-ghost'} onClick={() => run('extract')}>{extractLabel}</button>}
    </div>
  );
}

/** Job description themes: extract on request, then confirm or edit (FR-009–FR-015). */
export function ThemesCard({ detail, onUpdate }: CardProps) {
  const [mode, setMode] = useState<Mode>({ kind: 'idle' });
  const slug = detail.role.slug;
  async function settle(what: Action, result: Promise<Result<RoleDetail>>, editing: boolean) {
    const answer = await result;
    if (!answer.ok) return setMode(editing ? { kind: 'editing', busy: false, error: answer.error.message } : { kind: 'failed', what, message: answer.error.message });
    setMode({ kind: 'idle' });
    onUpdate(answer.data);
  }
  function run(what: Action) {
    setMode({ kind: 'busy', what });
    void settle(what, what === 'extract' ? extractThemes(slug) : saveThemes(slug, asInput(detail.themes!)), false);
  }
  /** Saving from the editor keeps it open (and its edits) until the save succeeds (FR-013). */
  function saveEdited(input: ThemesInput) {
    setMode({ kind: 'editing', busy: true, error: '' });
    void settle('save', saveThemes(slug, input), true);
  }
  const noDescription = detail.role.jobDescription === null;
  return (
    <section className="card" aria-labelledby="themes-title">
      <h2 id="themes-title">Themes from the job description</h2>
      {detail.themesIssue && <p className="notice-warning">{`${detail.themesIssue.file}: ${detail.themesIssue.field}: ${detail.themesIssue.message}`}</p>}
      {noDescription && !detail.themes && <p className="hint">Add a job description to find its themes. <Link to={`/roles/${encodeURIComponent(slug)}/edit`}>Edit details</Link></p>}
      {mode.kind === 'editing' ? (
        <ThemesEditor themes={detail.themes} busy={mode.busy} failure={mode.error} onSave={saveEdited} onCancel={() => setMode({ kind: 'idle' })} />
      ) : (
        <>
          {detail.themes && <ThemesView detail={detail} />}
          {mode.kind === 'failed' && <p role="alert" className="status status-error">{mode.message}</p>}
          <Actions detail={detail} mode={mode} run={run} edit={() => setMode({ kind: 'editing', busy: false, error: '' })} />
        </>
      )}
      {!noDescription && <p className="hint">{`Sends the company, title and job description to ${settingText(detail.extraction)} (the Extraction job).`}</p>}
      <p className="hint">Confirmed themes steer which questions come first and are shared with the interviewer.</p>
    </section>
  );
}
