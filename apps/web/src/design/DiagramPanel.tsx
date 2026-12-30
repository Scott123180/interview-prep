import type { SceneElement } from '@interview-prep/shared';
import { useEffect, useState } from 'react';
import { getDiagram } from './api.ts';
import { LazyCanvas } from './LazyCanvas.tsx';

type Loaded = { elements: readonly SceneElement[] } | { error: string } | undefined;

/** The saved scene of a session, read once (a reload continues the drawing, FR-008). */
export function useSavedScene(id: string): Loaded {
  const [loaded, setLoaded] = useState<Loaded>(undefined);
  useEffect(() => {
    let active = true;
    void getDiagram(id).then((result) => {
      if (!active) return;
      if (!result.ok) setLoaded({ error: result.error.message });
      else if (result.data.issue) setLoaded({ error: `The diagram cannot be shown: ${result.data.issue}` });
      else setLoaded({ elements: result.data.scene?.elements ?? [] });
    });
    return () => void (active = false);
  }, [id]);
  return loaded;
}

/** "What the interviewer sees": the diagram as text (FR-007). */
export function DiagramText({ text, summary }: { text: string; summary: string }) {
  return (
    <details className="diagram-text">
      <summary>{summary}</summary>
      <pre>{text}</pre>
    </details>
  );
}

interface DiagramPanelProps {
  id: string;
  diagram: string;
  status: string;
  failed: boolean;
  /** After the round ended the canvas is view-only. */
  readOnly: boolean;
  onScene: (elements: readonly SceneElement[]) => void;
}

/** The live drawing canvas with its save status and text form (wireframe note 2). */
export function DiagramPanel({ id, diagram, status, failed, readOnly, onScene }: DiagramPanelProps) {
  const loaded = useSavedScene(id);
  return (
    <section className="card design-diagram" aria-labelledby="diagram-title">
      <h2 id="diagram-title">Diagram</h2>
      {loaded === undefined && <p className="hint">Loading the canvas…</p>}
      {loaded && 'error' in loaded && <p role="alert" className="status status-error">{loaded.error}</p>}
      {loaded && 'elements' in loaded && <LazyCanvas label="Drawing canvas" initialElements={loaded.elements} viewMode={readOnly} onChange={onScene} />}
      {failed ? <p role="alert" className="status status-error">{status}</p> : <p className="hint" aria-live="polite">{status}</p>}
      <DiagramText text={diagram} summary="What the interviewer sees" />
    </section>
  );
}
