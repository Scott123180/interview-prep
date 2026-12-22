import { Component, lazy, type ReactNode, Suspense } from 'react';
import type { CanvasProps } from './canvasProps.ts';

// A route-level split: Excalidraw is only downloaded when a design screen shows the canvas (D-329).
const ExcalidrawCanvas = lazy(() => import('./canvas/ExcalidrawCanvas.tsx'));

class CanvasBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? <p role="alert" className="status status-error">The canvas could not load. Reload the page to try again.</p> : this.props.children;
  }
}

/** The drawing canvas, loaded on demand, with a loading line and a plain failure message. */
export function LazyCanvas(props: CanvasProps & { label: string }) {
  const { label, ...canvas } = props;
  return (
    <div className={canvas.viewMode ? 'design-canvas design-canvas-view' : 'design-canvas'} role="group" aria-label={label}>
      <CanvasBoundary>
        <Suspense fallback={<p className="hint">Loading the canvas…</p>}>
          <ExcalidrawCanvas {...canvas} />
        </Suspense>
      </CanvasBoundary>
    </div>
  );
}
