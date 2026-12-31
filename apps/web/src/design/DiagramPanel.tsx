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
  /** The error of the last board save, shown as an alert; empty when it saved. */
  saveError: string;
  /** After the round ended the canvas is view-only. */
  readOnly: boolean;
  onScene: (elements: readonly SceneElement[]) => void;
}

/** The live drawing canvas, filling its pane, with a failed save shown above it (wireframe note 3, 037). */
export function DiagramPanel({ id, saveError, readOnly, onScene }: DiagramPanelProps) {
  const loaded = useSavedScene(id);
  return (
    <div className="design-diagram">
      {saveError && <p role="alert" className="status status-error ws-notice">{saveError}</p>}
      {loaded === undefined && <p className="hint design-loading">Loading the canvas…</p>}
      {loaded && 'error' in loaded && <p role="alert" className="status status-error ws-notice">{loaded.error}</p>}
      {loaded && 'elements' in loaded && <LazyCanvas label="Drawing canvas" initialElements={loaded.elements} viewMode={readOnly} onChange={onScene} />}
    </div>
  );
}
