import type { DeliveryMetrics } from '@interview-prep/shared';
import { DeliveryLines, summaryLine } from '../voice/index.ts';
import { answerShape, wordCount } from './answerShape.ts';

const PARTS = [
  { key: 'situation', letter: 'S', label: 'Situation' },
  { key: 'task', letter: 'T', label: 'Task' },
  { key: 'action', letter: 'A', label: 'Action' },
  { key: 'result', letter: 'R', label: 'Result' },
] as const;

export interface LastVoiceAnswer {
  metrics: DeliveryMetrics;
  question: number | null;
  followUp: boolean;
}

interface Delivery {
  /** The voice answer in review, not sent yet. */
  review?: DeliveryMetrics | undefined;
  /** The last sent voice answer and where it was given. */
  last?: LastVoiceAnswer | undefined;
  /** Every voice answer of the session so far. */
  session: readonly DeliveryMetrics[];
}

interface AnswerShapeProps {
  /** What was already sent for the current question. */
  answered: string;
  /** The typed draft or the transcript in review. */
  draft: string;
  star: boolean;
  delivery?: Delivery;
  /** Seconds to start the last sent answer (026), when measured. */
  lastStart?: number | undefined;
}

/** Which answer the Delivery block describes (026, D-418). */
function deliveryShown(delivery: Delivery | undefined): { heading: string; metrics: DeliveryMetrics } | undefined {
  if (delivery?.review) return { heading: 'This answer (not sent yet)', metrics: delivery.review };
  const last = delivery?.last;
  if (!last) return undefined;
  const where = last.question === null ? '' : ` · Question ${last.question}${last.followUp ? ', follow-up' : ''}`;
  return { heading: `Last voice answer${where}`, metrics: last.metrics };
}

function Star({ text }: { text: string }) {
  const shape = answerShape(text);
  return (
    <ul className="star" aria-label="STAR">
      {PARTS.map((p) => (
        <li key={p.key} className={shape[p.key] ? 'star-part star-found' : 'star-part'} aria-label={`${p.label}: ${shape[p.key] ? 'found' : 'not yet'}`}>
          <b aria-hidden="true">{p.letter}</b>
          <span aria-hidden="true">{p.label}</span>
        </li>
      ))}
    </ul>
  );
}

/** Answer shape: STAR marks for story-type interviews, the words for this question, delivery and time to start (FR-018; 016; 026). */
export function AnswerShapePanel({ answered, draft, star, delivery, lastStart }: AnswerShapeProps) {
  const text = `${answered}\n${draft}`;
  const words = wordCount(text);
  const shown = deliveryShown(delivery);
  return (
    <section className="card" aria-labelledby="shape-title">
      <h2 id="shape-title">Answer shape</h2>
      {star && <Star text={text} />}
      <p className="hint">{words === 0 ? 'No answer yet for this question' : `Words for this question: ${words}`}</p>
      {lastStart !== undefined && <p className="hint">{`Time to start, last answer: ${lastStart} s`}</p>}
      {shown && (
        <>
          <h3 className="delivery-title">{shown.heading}</h3>
          <DeliveryLines metrics={shown.metrics} />
        </>
      )}
      {delivery && delivery.session.length > 0 && <p className="hint">{summaryLine(delivery.session)}</p>}
    </section>
  );
}
