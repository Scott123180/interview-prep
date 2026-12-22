import type { Brief } from '@interview-prep/shared';
import { Citations } from './Citations.tsx';

type Hint = NonNullable<Brief['suggestions']['level']>;

/** A pending level or process hint from research, shown on Overview; never applied (FR-024). */
export function HintNote({ label, hint, sources, onDismiss }: { label: string; hint: Hint; sources: Brief['sources']; onDismiss: () => void }) {
  return (
    <aside className="research-hint" aria-label={label}>
      <p><b>From research:</b> {hint.text} <Citations refs={hint.sources} sources={sources} /></p>
      <button type="button" className="button-ghost" onClick={onDismiss}>Dismiss</button>
    </aside>
  );
}
