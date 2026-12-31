import { loopRoundLabel, type SessionView } from '@interview-prep/shared';
import { useEffect, useState } from 'react';
import { inSmallTalk } from './SmallTalkCard.tsx';

const clock = (ms: number, round: (n: number) => number = Math.floor) => {
  const total = Math.max(0, round(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

/** The time shown in the header, ticking locally from the last view (research R9). */
export function useClockText(view: SessionView, viewAt: number): string {
  const running = view.status === 'active' && !view.paused;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);
  const passed = running ? Math.max(0, now - viewAt) : 0;
  if (view.remainingMs === null) return `${clock(view.elapsedMs + passed)} elapsed`;
  const left = view.remainingMs - passed;
  return left > 0 ? `${clock(left, Math.ceil)} left` : "Time's up";
}

interface HeaderProps {
  view: SessionView;
  viewAt: number;
  busy: boolean;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
  /** Replaces "Question N of M" (a system design round shows its phase, 020). */
  tag?: string | undefined;
}

/** Live header: type · persona, question N of M, time, Pause/Resume, End (FR-012, FR-020, FR-021). */
export function SessionHeader({ view, viewAt, busy, onPause, onResume, onEnd, tag }: HeaderProps) {
  const time = useClockText(view, viewAt);
  const active = view.status === 'active';
  const own = tag ?? (inSmallTalk(view) ? 'Small talk' : view.questionNumber === 0 ? 'Starting…' : `Question ${view.questionNumber} of ${view.questionCount}`);
  // A loop round says where it is in the loop first (023, FR-012).
  const progress = view.setup.loop ? `${loopRoundLabel(view.setup.loop)} · ${own}` : own;
  return (
    <header className="live-header">
      <div className="live-title">
        <h1 id="screen-title">{view.labels.type} · {view.labels.persona}</h1>
        <span className="tag">{progress}</span>
        <span className="live-time">{time}</span>
      </div>
      <p className="hint">Interviewer: {view.ai.provider === 'fake' ? 'fake provider (test mode)' : view.ai.provider === 'claude' ? 'Claude' : 'Gemini'} · {view.ai.model} · effort {view.ai.effort} · {view.labels.level}{view.labels.role && ` · For ${view.labels.role}`}</p>
      {view.labels.story && <p className="notice-info">{`Rehearsing: ${view.labels.story} · tell it in under two minutes`}</p>}
      {active && (
        <div className="actions">
          {view.paused ? (
            <button type="button" className="button" onClick={onResume}>Resume</button>
          ) : (
            <button type="button" className="button" onClick={onPause} disabled={busy}>Pause</button>
          )}
          <button type="button" className="button" onClick={onEnd}>End interview</button>
        </div>
      )}
    </header>
  );
}
