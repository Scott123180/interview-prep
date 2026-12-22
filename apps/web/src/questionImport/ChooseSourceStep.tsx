import { type DragEvent, useCallback, useState } from 'react';
import { FormatHelp } from './FormatHelp.tsx';
import { pathOf } from './selection.ts';

interface Props {
  files: readonly File[];
  busy: boolean;
  onAdd: (files: File[]) => void;
  onClear: () => void;
  onRead: () => void;
  /** Where Find questions sends the text (constitution V), once known. */
  privacy: string;
  onFind: (text: string) => void;
}

const ACCEPT = '.md,.yaml,.yml,.json,.csv';

/** React has no typed prop for the folder picker, so the attribute is set on the element (research R8). */
const folderPicker = (input: HTMLInputElement | null) => input?.setAttribute('webkitdirectory', '');

/** Step 1: pick files or a folder, or drop files, then read them (004 FR-003 to FR-006); or paste text for the AI to pull questions out of (010 FR-026). */
export function ChooseSourceStep({ files, busy, onAdd, onClear, onRead, privacy, onFind }: Props) {
  const [text, setText] = useState('');
  const picked = useCallback((input: HTMLInputElement) => {
    onAdd([...(input.files ?? [])]);
    input.value = '';
  }, [onAdd]);
  const dropped = (event: DragEvent) => {
    event.preventDefault();
    onAdd([...event.dataTransfer.files]);
  };

  return (
    <div className="import-source">
      <div className="import-pickers">
        <div className="field">
          <label htmlFor="import-files">Choose files</label>
          <input id="import-files" type="file" multiple accept={ACCEPT} onChange={(e) => picked(e.currentTarget)} />
        </div>
        <div className="field">
          <label htmlFor="import-folder">Choose a folder</label>
          <input id="import-folder" ref={folderPicker} type="file" multiple onChange={(e) => picked(e.currentTarget)} />
        </div>
        <section className="drop-zone" aria-label="Drop files here" onDragOver={(e) => e.preventDefault()} onDrop={dropped}>
          <p>Drop .md, .yaml, .json or .csv files here.</p>
          <p className="hint">To import a whole folder, use “Choose a folder”.</p>
        </section>
        {files.length > 0 && (
          <div className="chosen-files">
            <ul aria-label="Chosen files" className="plain-list">
              {files.map((f) => <li key={`${pathOf(f)}-${f.size}`}>{pathOf(f)}</li>)}
            </ul>
            <button type="button" className="button-ghost" onClick={onClear}>Clear</button>
          </div>
        )}
        <div className="actions">
          <button type="button" className="button-primary" disabled={files.length === 0 || busy} onClick={onRead}>Read files</button>
        </div>
        <h3>Or paste text</h3>
        <div className="field">
          <label htmlFor="import-text">Paste text</label>
          <textarea id="import-text" className="input textarea" rows={6} value={text} placeholder="Paste interview notes, an email or a list of questions" onChange={(e) => setText(e.target.value)} />
          {privacy && <p className="hint">{privacy}</p>}
        </div>
        <div className="actions">
          <button type="button" className="button" disabled={text.trim() === '' || busy} onClick={() => onFind(text)}>Find questions</button>
        </div>
      </div>
      <FormatHelp />
    </div>
  );
}
