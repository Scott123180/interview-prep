import type { ImportResult } from '@interview-prep/shared';
import { Link } from 'react-router';
import { plural } from './rowText.ts';

interface Props {
  result: ImportResult;
  skipped: { duplicates: number; errors: number; unchecked: number; skippedFiles: number };
  onMore: () => void;
  /** Where the questions came from, when not files: the inbox (010) or a role's research (018). */
  back?: { to: string; label: string } | undefined;
}

/** "A, B and C." */
const listOf = (parts: string[]) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : (parts[0] ?? ''));

/** The non-zero skipped counts as one sentence, or nothing. */
export function skippedSentence({ duplicates, errors, unchecked, skippedFiles }: Props['skipped']): string {
  const parts = [
    duplicates ? plural(duplicates, 'duplicate') : '',
    errors ? `${plural(errors, 'row')} with errors` : '',
    unchecked ? `${unchecked} unchecked ${unchecked === 1 ? 'question' : 'questions'}` : '',
    skippedFiles ? `${plural(skippedFiles, 'file')} of another type` : '',
  ].filter(Boolean);
  return parts.length > 0 ? `Skipped ${listOf(parts)}.` : '';
}

/** Step 3: what was imported, where it went, and the batch's collection (FR-022, FR-023). */
export function DoneStep({ result, skipped, onMore, back }: Props) {
  const sentence = skippedSentence(skipped);
  const collection = `/question-bank?${new URLSearchParams({ tab: 'collections', collection: result.collection.id }).toString()}`;
  return (
    <div className="card import-done">
      {sentence && <p>{sentence}</p>}
      <p>{`Added to the collection “${result.collection.name}”. Written to your library in:`}</p>
      <ul className="plain-list">
        {result.folders.map((f) => <li key={f}><code>{f}</code></li>)}
      </ul>
      <div className="actions">
        <Link className="button-primary" to={collection}>View in question bank</Link>
        {back && <Link className="button" to={back.to}>{back.label}</Link>}
        <button type="button" className="button" onClick={onMore}>Import more</button>
      </div>
    </div>
  );
}
