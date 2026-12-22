import type { AddItemRequest, AiUsedInfo } from '@interview-prep/shared';
import { type DragEvent, useState } from 'react';
import { privacyLine } from './format.ts';

interface Props {
  folder: string;
  extraction: AiUsedInfo;
  busy: boolean;
  /** Add is the screen's primary action only while nothing is waiting (FR-028). */
  primary: boolean;
  onAdd: (requests: AddItemRequest[], what: string) => Promise<boolean>;
}

const ACCEPT = '.txt,.md,.eml,.pdf';

/** A file's text, or its bytes as base64 for a PDF or an email (whose charset the server reads from its headers). */
async function requestOf(file: File): Promise<AddItemRequest> {
  if (!/\.(pdf|eml)$/i.test(file.name)) return { kind: 'file', name: file.name, text: await file.text() };
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { kind: 'file', name: file.name, base64: btoa(binary) };
}

/** Add to inbox: drop or choose files, or paste text; the watched folder; where Extract sends text (FR-001–FR-004, FR-013). */
export function AddPanel({ folder, extraction, busy, primary, onAdd }: Props) {
  const [text, setText] = useState('');
  async function addFiles(files: File[]) {
    if (files.length === 0) return;
    const requests = await Promise.all(files.map(requestOf));
    await onAdd(requests, files.length === 1 ? `“${files[0]!.name}”` : `${files.length} files`);
  }
  const dropped = (event: DragEvent) => {
    event.preventDefault();
    void addFiles([...event.dataTransfer.files]);
  };
  async function addText() {
    if (await onAdd([{ kind: 'paste', text }], 'the pasted text')) setText('');
  }
  return (
    <section className="inbox-add" aria-label="Add to inbox">
      <section className="drop-zone" aria-label="Drop files here" onDragOver={(e) => e.preventDefault()} onDrop={dropped}>
        <p>Drop .txt, .md, .eml or .pdf files</p>
        <p className="hint">Job descriptions, recruiter emails, interview notes.</p>
        <div className="field">
          <label htmlFor="inbox-files">Choose files</label>
          <input id="inbox-files" type="file" multiple accept={ACCEPT} disabled={busy} onChange={(e) => {
            const input = e.currentTarget;
            void addFiles([...(input.files ?? [])]).finally(() => { input.value = ''; });
          }} />
        </div>
      </section>
      <div className="inbox-paste">
        <label htmlFor="inbox-text">Paste text</label>
        <textarea id="inbox-text" className="input textarea" rows={5} value={text} placeholder="Paste an email, a job posting or interview notes" onChange={(e) => setText(e.target.value)} />
        <div className="actions">
          <button type="button" className={primary ? 'button-primary' : 'button'} disabled={busy || text.trim() === ''} onClick={() => void addText()}>Add</button>
          <span className="hint">Watch folder: <code>{folder}</code></span>
        </div>
        <p className="hint">{privacyLine(extraction)}</p>
      </div>
    </section>
  );
}
