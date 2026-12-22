import { useId, useState } from 'react';

/** The number of `answer-<n>.<ext>`. */
const answerNumber = (file: string) => /^answer-(\d+)\./.exec(file)?.[1] ?? '';

/** A kept answer recording with the browser's own player (wireframe history note 3, feedback note 3). */
export function AnswerAudio({ sessionId, file }: { sessionId: string; file: string }) {
  const [missing, setMissing] = useState(false);
  const caption = useId();
  const src = `/api/sessions/${encodeURIComponent(sessionId)}/audio/${encodeURIComponent(file)}`;
  return (
    <figure className="answer-audio" aria-labelledby={caption}>
      <figcaption id={caption} className="hint">Your answer, recorded</figcaption>
      {missing
        ? <p className="hint">This recording is no longer in the session folder.</p>
        : <audio controls preload="none" src={src} aria-label={`Your recorded answer ${answerNumber(file)}`} onError={() => setMissing(true)} />}
    </figure>
  );
}
