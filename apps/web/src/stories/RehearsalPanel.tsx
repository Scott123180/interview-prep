import { type FeedbackReport, isInterviewAnswer, type SessionView, STORY_TARGET_SECONDS, STORY_TARGET_WORDS } from '@interview-prep/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { formatSeconds } from '../voice/index.ts';
import { useApi } from '../api/useApi.ts';
import { getStory, setStoryStrength } from './api.ts';

const MARKS = { true: ['✓', 'landed'], false: ['✗', 'missed'], null: ['–', 'not judged'] } as const;

/** Words of the answers, or the spoken time of voice answers (FR-021). */
export function lengthText(session: Pick<SessionView, 'transcript' | 'delivery'>): string {
  const spoken = (session.delivery ?? []).reduce((sum, d) => sum + d.seconds, 0);
  if (spoken > 0) return `Length: ${formatSeconds(spoken)} spoken (aim for under ${formatSeconds(STORY_TARGET_SECONDS)})`;
  const words = session.transcript.filter(isInterviewAnswer).reduce((sum, e) => sum + (e.text.match(/\S+/g)?.length ?? 0), 0);
  return `Length: ${words} ${words === 1 ? 'word' : 'words'} (aim for about ${STORY_TARGET_WORDS})`;
}

/** The suggested strength: the rehearsal's score, rounded, 1 to 5. */
export const suggestedStrength = (score: number) => Math.min(5, Math.max(1, Math.round(score)));

/** The rehearsal panel of a story session's report (wireframe `story-bank` note 3, contracts/ui.md). */
export function RehearsalPanel({ report, session }: { report: FeedbackReport; session: Pick<SessionView, 'transcript' | 'delivery'> }) {
  const story = report.story!;
  const score = report.questions[0]?.score ?? null;
  const [status, setStatus] = useState('');
  const found = useApi(() => getStory(story.slug), story.slug).state;
  const gone = found.kind === 'error' && found.error.code === 'not_found';
  const canRate = score !== null && found.kind === 'ok';
  async function rate(strength: number) {
    const result = await setStoryStrength(story.slug, strength);
    setStatus(result.ok ? `Strength set to ${strength}` : result.error.message);
  }
  return (
    <section className="card rehearsal" aria-labelledby="rehearsal-title">
      <h2 id="rehearsal-title">Story rehearsal</h2>
      {gone ? <p>{`Rehearsing: ${story.title}`} <span className="hint">This story is no longer in your bank.</span></p> : <p>Rehearsing: <Link to={`/story-bank/${encodeURIComponent(story.slug)}`}>{story.title}</Link></p>}
      <h3>Key points</h3>
      <ul className="plain-list key-points">
        {story.points.map((p, i) => {
          const [mark, word] = MARKS[String(p.landed) as keyof typeof MARKS];
          return (
            <li key={i} className={`key-point key-point-${word.replace(' ', '-')}`}>
              <span aria-hidden="true">{mark}</span> <span className="visually-hidden">{`${word}:`}</span> <strong>{p.label}:</strong> {p.text}
              {p.note && p.landed !== null && <span className="hint">{` — ${p.note}`}</span>}
            </li>
          );
        })}
      </ul>
      <p>{lengthText(session)}</p>
      {score !== null && <p>{`Score ${score}/5`}</p>}
      {canRate && (
        <div className="actions">
          <button type="button" className="button" onClick={() => void rate(suggestedStrength(score))}>{`Set strength to ${suggestedStrength(score)}`}</button>
        </div>
      )}
      <p role="status" className="status">{status}</p>
    </section>
  );
}
