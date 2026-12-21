import type { CollectionSummary } from '@interview-prep/shared';
import { type FormEvent, useState } from 'react';
import { deleteCollection, updateCollection } from './api.ts';

interface CollectionActionsProps {
  collection: CollectionSummary;
  onRenamed: (message: string, isError?: boolean) => void;
  onDeleted: (message: string) => void;
}

/** Rename and delete for the open hand-made collection (FR-027, FR-031). */
export function CollectionActions({ collection, onRenamed, onDeleted }: CollectionActionsProps) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(collection.name);
  async function rename(event: FormEvent) {
    event.preventDefault();
    const result = await updateCollection(collection.id, { name });
    if (!result.ok) return onRenamed(result.error.fields?.[0]?.message ?? result.error.message, true);
    setRenaming(false);
    onRenamed(`Renamed the collection to "${result.data.name}".`);
  }
  async function remove() {
    if (!window.confirm(`Delete the collection "${collection.name}"? Its questions stay in the bank.`)) return;
    const result = await deleteCollection(collection.id);
    if (!result.ok) return onRenamed(result.error.message, true);
    onDeleted(`Deleted the collection "${collection.name}".`);
  }
  if (renaming) {
    return (
      <form className="actions" onSubmit={(e) => void rename(e)}>
        <label htmlFor="rename-collection" className="visually-hidden">New name</label>
        <input id="rename-collection" className="input inline-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        <button type="submit" className="button">Save name</button>
        <button type="button" className="button-ghost" onClick={() => setRenaming(false)}>Cancel</button>
      </form>
    );
  }
  return (
    <div className="actions">
      <button type="button" className="button" onClick={() => { setName(collection.name); setRenaming(true); }}>Rename collection</button>
      {collection.deletable && <button type="button" className="button-ghost" onClick={() => void remove()}>Delete collection</button>}
    </div>
  );
}
