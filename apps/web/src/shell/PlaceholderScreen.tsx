import type { Destination } from './destinations.ts';
import { useDocumentTitle } from './useDocumentTitle.ts';

/** A screen that a later feature fills in: its name, purpose and arrival milestone. */
export function PlaceholderScreen({ destination }: { destination: Destination }) {
  useDocumentTitle(destination.label);
  return (
    <section className="screen" aria-labelledby="screen-title">
      <h1 id="screen-title">{destination.label}</h1>
      <p className="lead">{destination.purpose}</p>
      {destination.milestone && <p className="badge">Coming in {destination.milestone}</p>}
    </section>
  );
}
