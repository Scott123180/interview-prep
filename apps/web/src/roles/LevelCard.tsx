import { EVIDENCE_SOURCE_LABELS, type Evidence, type LevelMapping, type LevelSuggestion, PROVIDER_LABELS, type RoleDetail } from '@interview-prep/shared';
import { useState } from 'react';
import { confirmLevel, suggestLevel } from './api.ts';
import { levelNameIn } from './format.ts';

type Candidate = LevelSuggestion | LevelMapping;
type Mode = { kind: 'idle' } | { kind: 'busy' } | { kind: 'choosing'; pick: string } | { kind: 'failed'; message: string };

/** The pending candidate: a suggestion beside a confirmed level, else a suggested level. */
function candidateOf(detail: RoleDetail): Candidate | null {
  const { level, suggestion } = detail.role;
  return suggestion ?? (level?.status === 'suggested' ? level : null);
}

function sentTo(detail: RoleDetail): string {
  const { provider, model, effort } = detail.calibration;
  const name = provider === 'fake' ? 'the fake provider' : PROVIDER_LABELS[provider];
  return `Suggest level sends this role's company, title, level name and job description, with the app's scale, to ${name} (${model}, ${effort} effort). Nothing is looked up on the web.`;
}

function EvidenceList({ evidence }: { evidence: readonly Evidence[] }) {
  if (evidence.length === 0) return null;
  return (
    <ul className="plain-list evidence" aria-label="Evidence">
      {evidence.map((e, i) => <li key={i}><b>{`${EVIDENCE_SOURCE_LABELS[e.source]}:`}</b> {e.text}</li>)}
    </ul>
  );
}

function Scale({ detail }: { detail: RoleDetail }) {
  const { level } = detail.role;
  const candidate = candidateOf(detail);
  const currentId = level?.id;
  return (
    <ol className="steps" aria-label={`${detail.track.name} scale`}>
      {detail.track.levels.map((l) => (
        <li key={l.id} aria-current={l.id === currentId ? 'true' : undefined} className={candidate?.id === l.id && l.id !== currentId ? 'step-suggested' : undefined}>{l.name}</li>
      ))}
    </ol>
  );
}

function statusText(level: LevelMapping | null): string {
  if (!level) return 'Not set';
  if (level.status === 'suggested') return 'Suggested · not confirmed';
  return level.setBy === 'you' ? 'Confirmed ✓ (your choice)' : 'Confirmed ✓';
}

function CandidateView({ detail, candidate }: { detail: RoleDetail; candidate: Candidate }) {
  const name = levelNameIn(detail.track)(candidate.id);
  const beside = detail.role.level?.status === 'confirmed';
  return (
    <div className="level-candidate">
      <p>{beside ? <b>{`New suggestion: ${name}`}</b> : <b>{`Suggestion: ${name}`}</b>} {candidate.confidence && <span className="tag">{`confidence: ${candidate.confidence}`}</span>}</p>
      {candidate.rationale && <p>{candidate.rationale}</p>}
      <EvidenceList evidence={candidate.evidence} />
      {detail.stale && <p className="notice-warning">{`This suggestion was made when their level name was "${candidate.forLevelName ?? 'not given'}". Suggest again to use "${detail.role.levelName ?? 'no level name'}".`}</p>}
    </div>
  );
}

function Picker({ detail, pick, onPick }: { detail: RoleDetail; pick: string; onPick: (id: string) => void }) {
  return (
    <fieldset className="field" role="radiogroup" aria-label="Pick the level">
      <legend>Pick the level</legend>
      {detail.track.levels.map((l) => (
        <label key={l.id} className="choice">
          <input type="radio" name="level-pick" checked={pick === l.id} onChange={() => onPick(l.id)} />
          <span><b>{l.name}</b> <span className="hint">{l.summary}</span></span>
        </label>
      ))}
    </fieldset>
  );
}

interface ActionsProps {
  detail: RoleDetail;
  mode: Mode;
  suggest: () => void;
  confirm: (id: string) => void;
  choose: (pick: string) => void;
  cancel: () => void;
}

function Actions({ detail, mode, suggest, confirm, choose, cancel }: ActionsProps) {
  const candidate = candidateOf(detail);
  const level = detail.role.level;
  if (mode.kind === 'busy') return <div className="actions"><button type="button" className="button-primary" disabled aria-busy="true">Suggesting a level…</button></div>;
  if (mode.kind === 'choosing') {
    return (
      <div className="actions">
        <button type="button" className="button-primary" onClick={() => confirm(mode.pick)}>Confirm level</button>
        <button type="button" className="button-ghost" onClick={cancel}>Cancel</button>
      </div>
    );
  }
  const pickFirst = () => choose(candidate?.id ?? level?.id ?? detail.track.levels[0]!.id);
  const retry = mode.kind === 'failed';
  return (
    <div className="actions">
      {candidate && <button type="button" className="button-primary" onClick={() => confirm(candidate.id)}>{`Confirm ${levelNameIn(detail.track)(candidate.id)}`}</button>}
      {!candidate && !level && <button type="button" className="button-primary" onClick={suggest}>{retry ? 'Try again' : 'Suggest level'}</button>}
      <button type="button" className="button" onClick={pickFirst}>{level || candidate ? 'Change' : 'Set level'}</button>
      {(candidate || level) && <button type="button" className="button-ghost" onClick={suggest}>{retry ? 'Try again' : 'Suggest again'}</button>}
    </div>
  );
}

function Summary({ detail }: { detail: RoleDetail }) {
  const { level, levelName } = detail.role;
  const name = level ? detail.track.levels.find((l) => l.id === level.id)?.name : undefined;
  return (
    <>
      <p>{`Their level: ${levelName ?? 'not given'}`}</p>
      {levelName === null && detail.role.jobDescription === null && <p className="hint">With no level name or job description, a suggestion rests on the title alone.</p>}
      <Scale detail={detail} />
      <p><b>{statusText(level)}</b></p>
      {level && name === undefined && <p className="notice-warning">{`The level "${level.id}" is not on the app's scale any more. Pick a level again.`}</p>}
      {level?.status === 'confirmed' && name && <p className="hint">{`Mocks for this role are graded at ${name}.`}</p>}
      {level?.status === 'confirmed' && !detail.role.suggestion && <EvidenceList evidence={level.evidence} />}
    </>
  );
}

/** Level calibration (wireframe `role` note 2, FR-015–FR-020): suggestion with evidence, confirmed by you. */
export function LevelCard({ detail, onUpdate }: { detail: RoleDetail; onUpdate: (detail: RoleDetail) => void }) {
  const [mode, setMode] = useState<Mode>({ kind: 'idle' });
  const slug = detail.role.slug;
  async function run(action: () => ReturnType<typeof suggestLevel>, busy: boolean) {
    if (busy) setMode({ kind: 'busy' });
    const result = await action();
    if (!result.ok) return setMode({ kind: 'failed', message: result.error.message });
    setMode({ kind: 'idle' });
    onUpdate(result.data);
  }
  const candidate = candidateOf(detail);
  return (
    <section className="card" aria-labelledby="level-title">
      <h2 id="level-title">Level</h2>
      <Summary detail={detail} />
      {candidate && <CandidateView detail={detail} candidate={candidate} />}
      {mode.kind === 'choosing' && <Picker detail={detail} pick={mode.pick} onPick={(pick) => setMode({ kind: 'choosing', pick })} />}
      {mode.kind === 'failed' && <p role="alert" className="status status-error">{mode.message}</p>}
      <Actions detail={detail} mode={mode} suggest={() => void run(() => suggestLevel(slug), true)} confirm={(id) => void run(() => confirmLevel(slug, id), false)}
        choose={(pick) => setMode({ kind: 'choosing', pick })} cancel={() => setMode({ kind: 'idle' })} />
      <p className="hint">{sentTo(detail)}</p>
    </section>
  );
}
