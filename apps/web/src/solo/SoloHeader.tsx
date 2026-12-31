import { countdownMinutes, formatClock, SOLO_STATUS_LABELS, type SoloStatus, type SoloTimer } from '@interview-prep/shared';
import { Link } from 'react-router';
import { type HeaderFit, useHeaderFit } from '../coding/workspace/index.ts';

const SOLO_FITS: readonly HeaderFit[] = ['full', 'mid', 'tight'];

interface SoloHeaderProps {
  title: string;
  difficulty: string | null;
  pattern: string;
  status: SoloStatus;
  timer: SoloTimer;
  onTimer: (timer: SoloTimer) => void;
  elapsedMs: number;
  onApproach: () => void;
  approachShown: boolean;
  onHelp: () => void;
  onNext: () => void;
  nextBusy: boolean;
}

/** "25:00" counting down, or the time passed; past zero, Time's up (FR-029). */
function timerText(timer: SoloTimer, elapsedMs: number, difficulty: string | null): string | null {
  if (timer === 'off') return null;
  if (timer === 'stopwatch') return formatClock(elapsedMs);
  const left = countdownMinutes(difficulty ?? undefined) * 60_000 - elapsedMs;
  return left > 0 ? `${formatClock(Math.ceil(left / 1000) * 1000)} left` : "Time's up";
}

/** The solving screen's header (wireframe `coding-practice` note 1, FR-026): no Pause or End, leave any time. */
export function SoloHeader(props: SoloHeaderProps) {
  const { title, difficulty, pattern, status, timer, onTimer, elapsedMs } = props;
  const minutes = countdownMinutes(difficulty ?? undefined);
  const shown = timerText(timer, elapsedMs, difficulty);
  const choices: { value: SoloTimer; label: string }[] = [{ value: 'off', label: 'Off' }, { value: 'stopwatch', label: 'Stopwatch' }, { value: 'countdown', label: `${minutes}:00` }];
  const head = useHeaderFit<HTMLElement>(SOLO_FITS);
  return (
    <header ref={head} className="ws-head">
      <Link className="button-ghost ws-compact" to="/practice?tab=solve">← Problems</Link>
      <h1 id="screen-title" className="ws-title" title={title}>{title}</h1>
      {difficulty && <span className="tag ws-hide-mid">{difficulty}</span>}
      <span className="tag ws-hide-mid">{pattern}</span>
      <span className={status === 'solved' ? 'tag tag-success' : 'tag'}>{SOLO_STATUS_LABELS[status]}</span>
      <span className="spacer" />
      <span className="hint ws-hide-mid ws-label" aria-hidden="true">Timer</span>
      <div className="ws-segment" role="radiogroup" aria-label="Timer">
        {choices.map((c) => (
          <button key={c.value} type="button" role="radio" aria-checked={timer === c.value} aria-label={c.value === 'countdown' ? `Countdown ${minutes} minutes` : c.label}
            className={timer === c.value ? 'ws-chip ws-chip-on' : 'ws-chip'} onClick={() => onTimer(c.value)}>{c.label}</button>
        ))}
      </div>
      {shown && <span className="ws-time" role="timer" aria-label="Time">{shown}</span>}
      <button type="button" className="button-ghost ws-compact" aria-pressed={props.approachShown} onClick={props.onApproach}>Show approach</button>
      <button type="button" className="button-ghost ws-compact" aria-label="Keyboard shortcuts" onClick={props.onHelp}>?</button>
      <button type="button" className="button ws-compact" disabled={props.nextBusy} onClick={props.onNext}>Next problem →</button>
    </header>
  );
}
