import type { DeliveryMetrics } from '@interview-prep/shared';
import { DeliveryLines, summaryLine } from '../voice/index.ts';
import { answerShape, wordCount } from './answerShape.ts';

const PARTS = [
  { key: 'situation', letter: 'S', label: 'Situation' },
  { key: 'task', letter: 'T', label: 'Task' },
  { key: 'action', letter: 'A', label: 'Action' },
  { key: 'result', letter: 'R', label: 'Result' },
] as const;

interface Delivery {
  /** The answer in review, else the last voice answer. */
  current: DeliveryMetrics | undefined;
  /** Every voice answer of the session so far. */
  session: readonly DeliveryMetrics[];
}

/** Answer shape: STAR marks for story-type interviews, the word count, and delivery for voice answers (FR-018; 016). */
export function AnswerShapePanel({ answered, draft, star, delivery }: { answered: string; draft: string; star: boolean; delivery?: Delivery }) {
  const shape = answerShape(`${answered}\n${draft}`);
  return (
    <section className="card" aria-labelledby="shape-title">
      <h2 id="shape-title">Answer shape</h2>
      {star && (
        <ul className="star" aria-label="STAR">
          {PARTS.map((p) => (
            <li key={p.key} className={shape[p.key] ? 'star-part star-found' : 'star-part'} aria-label={`${p.label}: ${shape[p.key] ? 'found' : 'not yet'}`}>
              <b aria-hidden="true">{p.letter}</b>
              <span aria-hidden="true">{p.label}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="hint">Words in this answer: {wordCount(draft)}</p>
      {delivery?.current && (
        <>
          <h3 className="delivery-title">Delivery</h3>
          <DeliveryLines metrics={delivery.current} />
        </>
      )}
      {delivery && delivery.session.length > 0 && <p className="hint">{summaryLine(delivery.session)}</p>}
    </section>
  );
}
