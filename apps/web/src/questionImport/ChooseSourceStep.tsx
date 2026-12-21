import { type DragEvent, useCallback } from 'react';
import { FormatHelp } from './FormatHelp.tsx';
import { pathOf } from './selection.ts';

interface Props {
  files: readonly File[];
  busy: boolean;
  onAdd: (files: File[]) => void;
  onClear: () => void;
  onRead: () => void;
}

const ACCEPT = '.md,.yaml,.yml,.json,.csv';

/** React has no typed prop for the folder picker, so the attribute is set on the element (research R8). */
const folderPicker = (input: HTMLInputElement | null) => input?.setAttribute('webkitdirectory', '');

/** Step 1: pick files or a folder, or drop files; then read them (FR-003 to FR-006). */
export function ChooseSourceStep({ files, busy, onAdd, onClear, onRead }: Props) {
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
        <p className="hint">Pasting text for the AI to pull questions out of arrives in M3.</p>
        <div className="actions">
          <button type="button" className="button-primary" disabled={files.length === 0 || busy} onClick={onRead}>Read files</button>
        </div>
      </div>
      <FormatHelp />
    </div>
  );
}
