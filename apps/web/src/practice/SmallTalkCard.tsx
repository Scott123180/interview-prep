import type { SessionView } from '@interview-prep/shared';

/** The session is in its small talk before question 1 (028). */
export const inSmallTalk = (view: SessionView) => view.setup.smallTalk === true && view.questionNumber === 0;

/** Shown in place of the answer shape while the small talk runs (028, FR-011). */
export function SmallTalkCard() {
  return (
    <section className="card" aria-labelledby="small-talk-title">
      <h2 id="small-talk-title">Small talk</h2>
      <p className="hint">Warm-up chat before the first question. Keep it short and friendly; it gets its own rating and does not count toward the interview score.</p>
    </section>
  );
}
