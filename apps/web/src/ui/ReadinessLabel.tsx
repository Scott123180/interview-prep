import { READINESS_LABEL_TEXT, type ReadinessView } from '@interview-prep/shared';
import { useId, useState } from 'react';

type Readiness = Pick<ReadinessView, 'label' | 'mean' | 'target' | 'sessions'>;

/** "3.2 of 5 (target 3.5) from 2 graded sessions" (D-007, D-181). */
export function readinessNumber(r: Readiness): string {
  if (r.mean === null) return `No graded sessions yet (target ${r.target})`;
  return `${r.mean} of 5 (target ${r.target}) from ${r.sessions} graded session${r.sessions === 1 ? '' : 's'}`;
}

/** Readiness as a label, the number on hover and on press (contracts/ui.md ReadinessLabel). */
export function ReadinessLabel({ readiness }: { readiness: Readiness }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const number = readinessNumber(readiness);
  return (
    <span className="readiness">
      <button type="button" className={`readiness-label readiness-${readiness.label}`} title={number} aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        {READINESS_LABEL_TEXT[readiness.label]}
      </button>
      <span id={id} className="hint">{open ? number : ''}</span>
    </span>
  );
}
