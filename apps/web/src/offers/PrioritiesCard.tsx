import { orderedPriorities, PRIORITIES, PRIORITY_LABELS, type Priority } from '@interview-prep/shared';
import { useState } from 'react';
import { savePriorities } from './api.ts';

/** "What matters to you" (FR-008, wireframe note 3): toggles saved on press; a failed save puts the chip back. */
export function PrioritiesCard({ initial }: { initial: readonly Priority[] }) {
  const [picked, setPicked] = useState<Priority[]>([...initial]);
  const [error, setError] = useState('');
  async function toggle(p: Priority) {
    const before = picked;
    const next = orderedPriorities(before.includes(p) ? before.filter((x) => x !== p) : [...before, p]);
    setPicked(next);
    setError('');
    const result = await savePriorities(next);
    if (!result.ok) {
      setPicked(before);
      setError(result.error.message);
    }
  }
  return (
    <section className="card" aria-labelledby="offers-priorities">
      <h2 id="offers-priorities">What matters to you</h2>
      <div className="chips">
        {PRIORITIES.map((p) => (
          <button key={p} type="button" className="chip" aria-pressed={picked.includes(p)} onClick={() => void toggle(p)}>{PRIORITY_LABELS[p]}</button>
        ))}
      </div>
      <p className="hint">The coach weighs offers against these, not just money.</p>
      {error && <p role="alert" className="status status-error">{error}</p>}
    </section>
  );
}
