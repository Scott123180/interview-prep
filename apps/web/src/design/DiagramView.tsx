import { DiagramText, useSavedScene } from './DiagramPanel.tsx';
import { LazyCanvas } from './LazyCanvas.tsx';

/** The final diagram, read-only, with its text form (History, FR-023, D-323). */
export function DiagramView({ id, diagram }: { id: string; diagram: string }) {
  const loaded = useSavedScene(id);
  const empty = loaded && 'elements' in loaded && loaded.elements.length === 0;
  return (
    <section className="card" aria-labelledby="diagram-view-title">
      <h2 id="diagram-view-title">Diagram</h2>
      {loaded === undefined && <p className="hint">Loading the diagram…</p>}
      {loaded && 'error' in loaded && <p className="notice-warning">{loaded.error}</p>}
      {empty && <p className="hint">Nothing was drawn.</p>}
      {loaded && 'elements' in loaded && !empty && <LazyCanvas label="Final diagram (read-only)" initialElements={loaded.elements} viewMode />}
      <DiagramText text={diagram} summary="Diagram as text" />
    </section>
  );
}
