import { type AnswerNote, answerNumberAt, isInterviewAnswer, type SessionView } from '@interview-prep/shared';
import { useEffect, useRef, useState } from 'react';
import { requestAnswerNote } from './api.ts';

interface Wanted {
  answer: number;
  question: number;
}

/** Each interview answer of the transcript with its answer number; small-talk replies are left out (FR-005). */
function interviewAnswers(view: SessionView): Wanted[] {
  return view.transcript.flatMap((e, i) => (isInterviewAnswer(e) ? [{ answer: answerNumberAt(view.transcript, i), question: e.question! }] : []));
}

/** The session's notes and the ones received since its view was read (a reply never replaces a newer view). */
const merged = (saved: readonly AnswerNote[], received: readonly AnswerNote[]) => [...saved, ...received.filter((r) => !saved.some((s) => s.answer === r.answer))];

/** Notes after each answer: one request per answer on this page, while the interview runs (FR-005, FR-009). */
function useAnswerNotes(view: SessionView) {
  const [received, setReceived] = useState<AnswerNote[]>([]);
  const [open, setOpen] = useState<Record<number, Wanted & { error?: string }>>({});
  const requested = useRef(new Set<number>());
  const notes = merged(view.answerNotes ?? [], received);
  async function ask(wanted: Wanted) {
    setOpen((o) => ({ ...o, [wanted.answer]: wanted }));
    const result = await requestAnswerNote(view.id, wanted.answer);
    if (result.ok) setReceived((r) => [...r, result.data.note]);
    setOpen(({ [wanted.answer]: _done, ...rest }) => (result.ok ? rest : { ...rest, [wanted.answer]: { ...wanted, error: result.error.message } }));
  }
  const missing = view.status === 'active' ? interviewAnswers(view).filter((w) => !notes.some((n) => n.answer === w.answer)) : [];
  const key = missing.map((w) => w.answer).join(',');
  useEffect(() => {
    for (const wanted of missing) {
      if (requested.current.has(wanted.answer)) continue;
      requested.current.add(wanted.answer);
      // Started from a callback: the request's state changes are not part of this effect's render.
      void Promise.resolve().then(() => ask(wanted));
    }
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps -- `key` names the answers still without a note
  return { notes, open: Object.values(open), retry: (wanted: Wanted) => void ask(wanted) };
}

type Item = { kind: 'note'; note: AnswerNote } | { kind: 'open'; wanted: Wanted & { error?: string } };

function NoteItem({ item, retry }: { item: Item; retry: (wanted: Wanted) => void }) {
  if (item.kind === 'note') return <li><span className="hint">Question {item.note.question} · {item.note.score}/5</span><p>{item.note.text}</p></li>;
  const { wanted } = item;
  return (
    <li>
      <span className="hint">Question {wanted.question}</span>
      {wanted.error ? (
        <><p className="status status-error">{wanted.error}</p><button type="button" className="button" aria-label={`Try again: note on answer ${wanted.answer}`} onClick={() => retry(wanted)}>Try again</button></>
      ) : <p className="hint">Grading answer {wanted.answer}…</p>}
    </li>
  );
}

const answerOf = (item: Item) => (item.kind === 'note' ? item.note.answer : item.wanted.answer);

/** Notes after each answer, newest first, beside the conversation (wireframe `setup` Feedback, 029). */
export function AnswerNotesPanel({ view }: { view: SessionView }) {
  const { notes, open, retry } = useAnswerNotes(view);
  const items: Item[] = [...notes.map((note) => ({ kind: 'note' as const, note })), ...open.map((wanted) => ({ kind: 'open' as const, wanted }))];
  items.sort((a, b) => answerOf(b) - answerOf(a));
  const last = notes.at(-1);
  return (
    <section className="card answer-notes" aria-labelledby="answer-notes-title">
      <h2 id="answer-notes-title">Answer notes</h2>
      {items.length === 0 && <p className="hint">A note on each answer appears here a little after you send it.</p>}
      {items.length > 0 && <ul className="plain-list hint-list">{items.map((item) => <NoteItem key={`${item.kind}${answerOf(item)}`} item={item} retry={retry} />)}</ul>}
      <p className="visually-hidden" role="status">{last ? `Note on question ${last.question}: ${last.score} out of 5. ${last.text}` : ''}</p>
    </section>
  );
}
