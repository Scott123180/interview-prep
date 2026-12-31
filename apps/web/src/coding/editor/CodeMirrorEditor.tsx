import { indentWithTab } from '@codemirror/commands';
import { Annotation, Compartment, EditorState, type Extension } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { useEffect, useRef } from 'react';
import type { EditorProps } from '../editorProps.ts';
import { loadMode } from './modes.ts';

// The only module that imports CodeMirror: it is split out and loaded with the coding screen (D-353
// plan); each language's highlighting is a further chunk, loaded when it is first shown (033).
const editable = (readOnly: boolean): Extension => [EditorState.readOnly.of(readOnly), EditorView.editable.of(!readOnly)];
/** The editing area's name follows the language (a switch to Go renames it "Code editor, Go"). */
function naming(label: string, describedBy: string | undefined): Extension {
  const attributes: Record<string, string> = { 'aria-label': label, 'aria-multiline': 'true' };
  if (describedBy) attributes['aria-describedby'] = describedBy;
  return EditorView.contentAttributes.of(attributes);
}
/** Marks a text replacement that came from outside, so it is not reported back as an edit. */
const External = Annotation.define<boolean>();

/**
 * CodeMirror 6 with the language's highlighting. Tab indents inside the editor; Escape then
 * Tab moves focus on (CodeMirror's tab focus escape), as the hint under the editor says.
 */
export default function CodeMirrorEditor({ value, language, label, describedBy, readOnly = false, onChange }: EditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | undefined>(undefined);
  const mode = useRef(new Compartment());
  const access = useRef(new Compartment());
  const name = useRef(new Compartment());
  const changed = useRef(onChange);
  useEffect(() => {
    changed.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          basicSetup,
          keymap.of([indentWithTab]),
          mode.current.of([]),
          access.current.of(editable(readOnly)),
          name.current.of(naming(label, describedBy)),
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
    let current = true;
    void loadMode(language).then((extension) => current && view.current?.dispatch({ effects: mode.current.reconfigure(extension) }));
    return () => void (current = false);
  }, [language]);

  useEffect(() => {
    view.current?.dispatch({ effects: access.current.reconfigure(editable(readOnly)) });
  }, [readOnly]);

  useEffect(() => {
    view.current?.dispatch({ effects: name.current.reconfigure(naming(label, describedBy)) });
  }, [label, describedBy]);

  useEffect(() => {
    const editor = view.current;
    if (!editor || editor.state.doc.toString() === value) return;
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value }, annotations: External.of(true) });
  }, [value]);

  return <div ref={host} className="code-editor-host" />;
}
