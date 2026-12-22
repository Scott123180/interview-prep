import { Link } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { getFit } from './api.ts';
import { lastRehearsedText } from './format.ts';

/** Question detail's "Stories that fit" (wireframe `question-detail` note 4, FR-024): strong fits first. */
export function StoriesThatFit({ questionId }: { questionId: string }) {
  const { state } = useApi(() => getFit(questionId), questionId);
  return (
    <section className="card" aria-labelledby="fit-title">
      <h2 id="fit-title">Stories that fit</h2>
      {state.kind === 'loading' && <p className="hint">Loading…</p>}
      {state.kind === 'error' && <p className="status status-error">{state.error.message}</p>}
      {state.kind === 'ok' && state.data.stories.length === 0 && <p className="hint">No story fits yet. <Link to="/story-bank/new">New story</Link></p>}
      {state.kind === 'ok' && state.data.stories.length > 0 && (
        <ul className="plain-list">
          {state.data.stories.map((s) => (
            <li key={s.slug}>
              <Link to={`/story-bank/${encodeURIComponent(s.slug)}`}>{s.title}</Link> <span className={s.fit === 'strong' ? 'tag' : 'tag tag-muted'}>{s.fit === 'strong' ? 'strong fit' : 'partial'}</span>
              <span className="hint">{` Last rehearsed: ${lastRehearsedText(s.lastRehearsed)}`}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
