import { Link } from 'react-router';
import type { TtsAvailability } from './availability.ts';
import type { useInterviewerVoice } from './useInterviewerVoice.ts';

type Voice = ReturnType<typeof useInterviewerVoice>;

export interface InterviewerVoiceProps {
  tts: TtsAvailability;
  enabled: boolean;
  onToggle: (on: boolean) => void;
  voice: Voice;
  /** The interviewer text is hidden (the button is pressed). */
  hidden: boolean;
  onHide: (hidden: boolean) => void;
  /** Recording an answer: Replay waits (D-271). */
  recording: boolean;
  hasTurn: boolean;
  /** One short row for the coding round's dock: "Voice", Replay, "Hide text"; no "voice is off" line (036). */
  compact?: boolean;
}

function statusText(voice: Voice, enabled: boolean, tts: TtsAvailability, compact: boolean): string {
  if (tts.available === false) return tts.reason ?? '';
  if (voice.error) return `Couldn't speak: ${voice.error}`;
  if (voice.blocked) return 'Press Replay to hear the interviewer';
  if (voice.speaking) return 'Speaking…';
  return enabled || compact ? '' : 'The interviewer voice is off.';
}

/** The live session's voice controls: on/off, Replay, Stop, Hide text (wireframe live-behavioral note 2). */
export function InterviewerVoice({ tts, enabled, onToggle, voice, hidden, onHide, recording, hasTurn, compact = false }: InterviewerVoiceProps) {
  const status = statusText(voice, enabled, tts, compact);
  const button = compact ? 'button ws-compact' : 'button';
  return (
    <section className={compact ? 'card interviewer-voice interviewer-voice-compact' : 'card interviewer-voice'} aria-label="Interviewer voice">
      <div className="voice-controls">
        <label className="checkbox">
          <input type="checkbox" checked={enabled} disabled={tts.available !== true} onChange={(e) => onToggle(e.target.checked)} />
          {compact ? 'Voice' : "Speak the interviewer's turns"}
        </label>
        {voice.speaking
          ? <button type="button" className={button} onClick={voice.stop}>{compact ? 'Stop' : 'Stop speaking'}</button>
          : <button type="button" className={button} disabled={tts.available !== true || recording || !hasTurn} onClick={voice.replay}>Replay</button>}
        <button type="button" className={button} aria-pressed={hidden} onClick={() => onHide(!hidden)}>{compact ? (hidden ? 'Show text' : 'Hide text') : hidden ? 'Show interviewer text' : 'Hide interviewer text'}</button>
      </div>
      <p role="status" className={voice.error ? 'status status-error' : 'status'}>
        {status}
        {voice.error && <> <button type="button" className="button" onClick={voice.replay}>Try again</button></>}
        {tts.available === false && <> <Link to="/settings#voices-title">Set up voices in Settings</Link></>}
      </p>
    </section>
  );
}
