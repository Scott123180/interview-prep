import { formatClock, type HintUse } from '@interview-prep/shared';

interface HintLadderProps {
  hints: readonly HintUse[];
  hintCount: number;
  busy: boolean;
  disabled: boolean;
  /** Shown when a tailored hint fell back to the prepared one. */
  note: string;
  onHint: () => void;
}

/** One hint at a time, each recorded and lowering the independence score (wireframe note 4, FR-013). */
export function HintLadder({ hints, hintCount, busy, disabled, note, onHint }: HintLadderProps) {
  const next = hints.length + 1;
  const all = hints.length >= hintCount;
  return (
    <section className="card coding-hints" aria-labelledby="hints-title">
      <h2 id="hints-title">Hints</h2>
      {hints.length > 0 && (
        <ol className="plain-list hint-list">
          {hints.map((h) => (
            <li key={h.rung}>
              <span className="hint">Hint {h.rung} · {formatClock(h.atMs)}</span>
              <p>{h.text}</p>
            </li>
          ))}
        </ol>
      )}
      {note && <p className="hint" role="status">{note}</p>}
      <button type="button" className="button" disabled={disabled || busy || all} onClick={onHint}>
        {busy ? 'Getting a hint…' : all ? 'All hints shown' : `Reveal hint ${next} of ${hintCount}`}
      </button>
      <p className="hint">Each hint lowers your independence score and shows in your report.</p>
    </section>
  );
}
