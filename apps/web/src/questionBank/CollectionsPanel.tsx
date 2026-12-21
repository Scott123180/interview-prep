import type { CollectionSummary } from '@interview-prep/shared';
import { type FormEvent, useState } from 'react';
import type { RequestError } from '../api/request.ts';
import { createCollection } from './api.ts';
import { kindLabel, plural } from './format.ts';

interface CollectionsPanelProps {
  collections: readonly CollectionSummary[] | undefined;
  selected: string | undefined;
  onOpen: (id: string) => void;
  onCreated: (collection: CollectionSummary) => void;
}

/** The "+ New collection" card: a name and a Create button (FR-026). */
function NewCollection({ onCreated }: { onCreated: (c: CollectionSummary) => void }) {
  const [name, setName] = useState('');
  const [error, setError] = useState<RequestError>();
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    const result = await createCollection(name);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setName('');
    setError(undefined);
    onCreated(result.data);
  }
  const message = error?.fields?.[0]?.message ?? error?.message;
  return (
    <form className="card collection-card collection-new" onSubmit={(e) => void submit(e)} noValidate>
      <label htmlFor="new-collection-name">Collection name</label>
      <input id="new-collection-name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off"
        aria-invalid={error !== undefined} aria-describedby={error ? 'new-collection-error' : undefined} />
      {message && <p id="new-collection-error" className="field-error">{message}</p>}
      <button type="submit" className="button" disabled={busy}>Create collection</button>
    </form>
  );
}

/** Collection cards (name, count, kind) and a new-collection form (wireframe question-bank note 3). */
export function CollectionsPanel({ collections, selected, onOpen, onCreated }: CollectionsPanelProps) {
  if (!collections) return <p className="hint">Loading collections…</p>;
  return (
    <div className="card-grid">
      {collections.map((c) => (
        <button key={c.id} type="button" className="card collection-card" aria-pressed={selected === c.id} onClick={() => onOpen(c.id)}>
          <strong>{c.name}</strong>
          <span className="hint">{`${plural(c.questionCount, 'question')} · ${kindLabel(c.kind)}`}</span>
        </button>
      ))}
      <NewCollection onCreated={onCreated} />
    </div>
  );
}
