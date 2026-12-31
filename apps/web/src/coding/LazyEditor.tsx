import { Component, lazy, type ReactNode, Suspense } from 'react';
import type { EditorProps } from './editorProps.ts';

// A route-level split: CodeMirror is only downloaded when a coding screen shows the editor (plan, D-329 pattern).
const CodeMirrorEditor = lazy(() => import('./editor/CodeMirrorEditor.tsx'));

class EditorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? <p role="alert" className="status status-error">The code editor could not load. Reload the page to try again.</p> : this.props.children;
  }
}

/** The code editor, loaded on demand, with a loading line and a plain failure message. */
export function LazyEditor({ fill = false, ...props }: EditorProps & { fill?: boolean }) {
  const kind = fill ? 'code-editor code-editor-fill' : props.readOnly ? 'code-editor code-editor-view' : 'code-editor';
  return (
    <div className={kind}>
      <EditorBoundary>
        <Suspense fallback={<p className="hint">Loading the editor…</p>}>
          <CodeMirrorEditor {...props} />
        </Suspense>
      </EditorBoundary>
    </div>
  );
}
