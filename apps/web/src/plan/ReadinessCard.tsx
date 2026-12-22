import type { ReadinessView } from '@interview-prep/shared';
import { ReadinessLabel } from '../ui/ReadinessLabel.tsx';

/** Readiness rows: "<Round or Overall> · <Category>" and the label (FR-021, D-007). */
export function ReadinessRows({ rows }: { rows: readonly ReadinessView[] }) {
  return (
    <ul className="readiness-rows">
      {rows.map((r) => (
        <li key={`${r.layer}|${r.round ?? ''}|${r.category}`}>
          <span>{`${r.round ?? 'Overall'} · ${r.categoryName}`}</span>
          <ReadinessLabel readiness={r} />
        </li>
      ))}
    </ul>
  );
}

/** Readiness by layer for the plan screen (contracts/ui.md). */
export function ReadinessCard({ readiness }: { readiness: readonly ReadinessView[] }) {
  const layers = [...new Map(readiness.map((r) => [r.layer, r.layerName])).entries()];
  return (
    <section className="card" aria-labelledby="readiness-title">
      <h2 id="readiness-title">Readiness</h2>
      {layers.length === 0 && <p className="hint">No readiness targets in this plan.</p>}
      {layers.map(([id, name]) => (
        <div key={id}>
          <h3>{name}</h3>
          <ReadinessRows rows={readiness.filter((r) => r.layer === id)} />
        </div>
      ))}
    </section>
  );
}
