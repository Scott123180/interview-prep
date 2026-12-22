import { type DeliveryEntry, type DeliveryMetrics, type SessionView, summarizeDelivery } from '@interview-prep/shared';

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

/** The "Delivery" card of a finished session; nothing for typed-only sessions (D-253). */
export function DeliveryCard({ delivery, answers }: { delivery: readonly DeliveryEntry[]; answers: number }) {
  if (delivery.length === 0) return null;
  const s = summarizeDelivery(delivery);
  return (
    <section className="card" aria-labelledby="delivery-title">
      <h2 id="delivery-title">Delivery</h2>
      <ul className="delivery-lines">
        <li>{`Answered by voice: ${s.answers} of ${answers} answers`}</li>
        <li>{`Speaking time ${formatSeconds(s.seconds)}`}</li>
        <li>{`Average pace ${s.wpm} words/min`}</li>
        <li>{`Fillers ${s.fillers} (${s.fillersPerMinute} per minute)`}</li>
        <li>{`Long pauses ${s.pauses}`}</li>
      </ul>
    </section>
  );
}

/** The Delivery card of a session view: its voice answers out of all its answers. */
export function SessionDelivery({ session }: { session: SessionView }) {
  const answers = session.transcript.filter((e) => e.speaker === 'you' && e.kind === 'answer').length;
  return <DeliveryCard delivery={session.delivery ?? []} answers={answers} />;
}
