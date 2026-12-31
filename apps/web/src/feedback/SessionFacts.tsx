import type { SessionView } from '@interview-prep/shared';

const STATUS: Record<SessionView['status'], string> = { active: 'In progress', completed: 'Completed', 'ended-early': 'Ended early', interrupted: 'Interrupted' };

function duration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}

export const screenTitle = (session: SessionView) =>
  `${session.labels.type} mock — ${new Date(session.startedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;

/** The heading and facts of the graded session (FR-012). */
export function SessionFacts({ session }: { session: SessionView }) {
  const count = session.questions.length;
  const hints = session.coachHints?.length ?? 0;
  const facts = [session.labels.persona, session.labels.level, `${count} ${count === 1 ? 'question' : 'questions'}`, duration(session.elapsedMs), STATUS[session.status], ...(hints > 0 ? [`Coach hints used: ${hints}`] : [])];
  return (
    <>
      <h1 id="screen-title">{screenTitle(session)}</h1>
      <ul className="tag-list" aria-label="About this session">{facts.map((f) => <li key={f} className="tag">{f}</li>)}</ul>
      <p className="hint">Transcript: <code>{session.file}</code></p>
    </>
  );
}
