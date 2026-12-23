import { indentWithTab } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { Annotation, Compartment, EditorState, type Extension } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import type { Language } from '@interview-prep/shared';
import { basicSetup } from 'codemirror';
import { useEffect, useRef } from 'react';
import type { EditorProps } from '../editorProps.ts';

// The only module that imports CodeMirror: it is split out and loaded with the coding screen (D-353 plan).
const modeOf = (language: Language): Extension => (language === 'python' ? python() : javascript({ typescript: true }));
const editable = (readOnly: boolean): Extension => [EditorState.readOnly.of(readOnly), EditorView.editable.of(!readOnly)];
/** Marks a text replacement that came from outside, so it is not reported back as an edit. */
const External = Annotation.define<boolean>();

/**
 * CodeMirror 6 with Python or TypeScript highlighting. Tab indents inside the editor; Escape then
 * Tab moves focus on (CodeMirror's tab focus escape), as the hint under the editor says.
 */
export default function CodeMirrorEditor({ value, language, label, describedBy, readOnly = false, onChange }: EditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | undefined>(undefined);
  const mode = useRef(new Compartment());
  const access = useRef(new Compartment());
  const changed = useRef(onChange);
  useEffect(() => {
    changed.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const attributes: Record<string, string> = { 'aria-label': label, 'aria-multiline': 'true' };
    if (describedBy) attributes['aria-describedby'] = describedBy;
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          basicSetup,
          keymap.of([indentWithTab]),
          mode.current.of(modeOf(language)),
          access.current.of(editable(readOnly)),
          EditorView.contentAttributes.of(attributes),
          EditorView.updateListener.of((u) => {
            if (u.docChanged && !u.transactions.some((t) => t.annotation(External))) changed.current?.(u.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = editor;
    return () => editor.destroy();
    // The editor is made once; the effects below follow later prop changes.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    view.current?.dispatch({ effects: mode.current.reconfigure(modeOf(language)) });
  }, [language]);

  useEffect(() => {
    view.current?.dispatch({ effects: access.current.reconfigure(editable(readOnly)) });
  }, [readOnly]);

  useEffect(() => {
    const editor = view.current;
    if (!editor || editor.state.doc.toString() === value) return;
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value }, annotations: External.of(true) });
  }, [value]);

  return <div ref={host} className="code-editor-host" />;
}
