import { type DeliveryEntry, type DeliveryMetrics, isInterviewAnswer, type SessionView, summarizeDelivery, summarizeStarts, type TimeToStartEntry } from '@interview-prep/shared';

/** Delivery metrics as text: in the answer shape panel and as a card on the report (FR-016 to FR-018). */

export function formatSeconds(seconds: number): string {
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

const fillerText = ({ total, counts }: DeliveryMetrics['fillers']) => {
  const parts = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([word, n]) => `${word} ×${n}`);
  return parts.length > 0 ? `Fillers ${total} (${parts.join(', ')})` : `Fillers ${total}`;
};

export function deliveryLines(metrics: DeliveryMetrics): string[] {
  const pauses = metrics.pauses.count > 0 ? `Long pauses ${metrics.pauses.count} (longest ${metrics.pauses.longest} s)` : 'Long pauses 0';
  return [`Length ${formatSeconds(metrics.seconds)} · ${metrics.words} words`, `Pace ${metrics.wpm} words/min`, fillerText(metrics.fillers), pauses];
}

export function summaryLine(entries: readonly DeliveryMetrics[]): string {
  const s = summarizeDelivery(entries);
  return `This session: ${s.answers} voice ${s.answers === 1 ? 'answer' : 'answers'} · ${s.wpm} words/min · ${s.fillersPerMinute} fillers/min`;
}

export function DeliveryLines({ metrics, label = 'Delivery' }: { metrics: DeliveryMetrics; label?: string }) {
  return (
    <ul className="delivery-lines" aria-label={label}>
      {deliveryLines(metrics).map((line) => <li key={line}>{line}</li>)}
    </ul>
  );
}

/** "Average time to start 4.2 s · longest 7.5 s (Question 2)" (026). */
export function startLine(starts: readonly TimeToStartEntry[], questionOf?: (answer: number) => number | null): string | null {
  const s = summarizeStarts(starts);
  if (!s) return null;
  const question = questionOf?.(s.longest.answer) ?? null;
  return `Average time to start ${s.average} s · longest ${s.longest.seconds} s${question === null ? '' : ` (Question ${question})`}`;
}

function voiceLines(delivery: readonly DeliveryEntry[], answers: number): string[] {
  if (delivery.length === 0) return [];
  const s = summarizeDelivery(delivery);
  return [
    `Answered by voice: ${s.answers} of ${answers} answers`,
    `Speaking time ${formatSeconds(s.seconds)}`,
    `Average pace ${s.wpm} words/min`,
    `Fillers ${s.fillers} (${s.fillersPerMinute} per minute)`,
    `Long pauses ${s.pauses}`,
  ];
}

interface DeliveryCardProps {
  delivery: readonly DeliveryEntry[];
  answers: number;
  /** Time to start per answer (026); typed sessions show the card for these alone. */
  starts?: readonly TimeToStartEntry[];
  /** The question number of the nth answer. */
  questionOf?: (answer: number) => number | null;
}

/** The "Delivery" card of a finished session; nothing without voice answers or time to start (D-253, 026). */
export function DeliveryCard({ delivery, answers, starts = [], questionOf }: DeliveryCardProps) {
  const start = startLine(starts, questionOf);
  const lines = [...voiceLines(delivery, answers), ...(start ? [start] : [])];
  if (lines.length === 0) return null;
  return (
    <section className="card" aria-labelledby="delivery-title">
      <h2 id="delivery-title">Delivery</h2>
      <ul className="delivery-lines">
        {lines.map((line) => <li key={line}>{line}</li>)}
      </ul>
    </section>
  );
}

/** The question number of each answer: the nth "You" entry's question. */
export function answerQuestions(transcript: SessionView['transcript']): (answer: number) => number | null {
  const answers = transcript.filter((e) => e.speaker === 'you');
  return (n) => answers[n - 1]?.question ?? null;
}

/** The Delivery card of a session view: its voice answers out of all its answers, and time to start. */
export function SessionDelivery({ session }: { session: SessionView }) {
  // Small-talk replies (028) are not interview answers and never carry delivery.
  const answers = session.transcript.filter(isInterviewAnswer).length;
  return <DeliveryCard delivery={session.delivery ?? []} answers={answers} starts={session.timeToStart ?? []} questionOf={answerQuestions(session.transcript)} />;
}
