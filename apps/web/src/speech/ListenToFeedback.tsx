import type { FeedbackReport } from '@interview-prep/shared';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useTtsAvailability } from './availability.ts';
import { spokenSummary } from './spokenSummary.ts';
import { useSpeech } from './useSpeech.ts';

/** Listen to feedback: a short summary of the report in the coach's voice (wireframe feedback note 4). */
export function ListenToFeedback({ report }: { report: FeedbackReport }) {
  const tts = useTtsAvailability();
  const speech = useSpeech();
  const sentences = useMemo(() => spokenSummary(report), [report]);
  // The text is rendered only when shown, so the report's own lines are not repeated on the page.
  const [shown, setShown] = useState(false);
  const { speaking, index, error } = speech.state;
  const unavailable = tts.available === false || (tts.available === true && !tts.coach);
  const reason = tts.available === false ? tts.reason : 'The coach has no voice. Pick one in Settings › Voices.';
  return (
    <section className="card listen-feedback" aria-labelledby="listen-title">
      <h2 id="listen-title">Listen to feedback</h2>
      <div className="actions">
        {speaking
          ? <button type="button" className="button-primary" onClick={speech.stop}>Stop</button>
          : <button type="button" className="button-primary" disabled={tts.available !== true || unavailable} onClick={() => speech.speak(sentences, 'coach')}>Listen to feedback</button>}
        {speaking && (
          <>
            <progress aria-label="Spoken summary progress" max={sentences.length} value={index + 1} />
            <span className="hint">{`Sentence ${index + 1} of ${sentences.length}`}</span>
          </>
        )}
      </div>
      {unavailable && <p className="hint">{reason} <Link to="/settings#voices-title">Set up voices in Settings</Link></p>}
      {error && <p role="alert" className="status status-error">{`Couldn't speak: ${error}`}</p>}
      {speech.state.blocked && <p className="status">The browser blocked playback. Press Listen to feedback again.</p>}
      <details onToggle={(e) => setShown(e.currentTarget.open)}>
        <summary>Show what is read</summary>
        {shown && <ol className="plain-list">{sentences.map((s, i) => <li key={i}>{s}</li>)}</ol>}
      </details>
    </section>
  );
}
