import { COACH_LIMITS } from '@interview-prep/shared';
import { type FormEvent, useCallback, useRef } from 'react';
import { Link } from 'react-router';
import type { ReadAloud } from '../speech/index.ts';
import { ChoiceGroup } from '../ui/ChoiceGroup.tsx';
import { localTranscriber, type SttAvailability, type VoiceCopy, voiceChoices, VoicePanel, type VoiceReview } from '../voice/index.ts';
import { type MessageMode, withTranscript } from './messageMode.ts';
import type { CoachChat } from './useCoachChat.ts';
import type { Composer } from './useComposer.ts';

/** The coach composer (027): Message by, then one input: the mic for a voice mode, else the typed box. */

const COACH_COPY: VoiceCopy = {
  region: 'Talk to the coach',
  start: 'Talk to the coach',
  send: 'Send',
  review: 'Check your message',
  pushIdle: 'Hold the mic or Space to talk. A short press starts, the next press stops.',
  handsFreeIdle: 'Listening starts when the coach is ready for you. Or press the mic.',
  speaking: 'Reading the reply aloud…',
  orType: 'Or choose Typing under Message by.',
};

export const VOICE_PRIVACY = 'Your voice is transcribed on this computer; only the text you send goes to the coach.';

interface Props {
  chat: CoachChat;
  stt: SttAvailability;
  composer: Composer;
  /** Why the typed box is disabled (no library, no subject, loading). */
  disabled: boolean;
  /** Why the mic cannot be used now, including while the coach replies; undefined when it can. */
  blocked: string | undefined;
  /** Changes with every saved message; hands-free listens once per turn. */
  turnKey: number;
  reader: ReadAloud;
  /** Whether a voice message is being recorded (Read aloud waits meanwhile). */
  onRecording?: (recording: boolean) => void;
  onSend: (message: string) => Promise<boolean>;
}

function StopReply({ chat }: { chat: CoachChat }) {
  return <button type="button" aria-label="Stop the reply" disabled={chat.stopping || !chat.conversation} onClick={() => void chat.stop()}>Stop</button>;
}

function TypedBox({ chat, composer, disabled, onSend }: Pick<Props, 'chat' | 'composer' | 'disabled' | 'onSend'>) {
  const streaming = chat.streaming !== null;
  async function submit(event: FormEvent) {
    event.preventDefault();
    const message = composer.draft.trim();
    if (!message || streaming) return;
    composer.setDraft('');
    if (!(await onSend(message))) composer.setDraft(message);
  }
  return (
    <form className="card coach-composer" onSubmit={(e) => void submit(e)}>
      <label className="visually-hidden" htmlFor="coach-message">Message the coach</label>
      <textarea id="coach-message" rows={3} maxLength={COACH_LIMITS.message} value={composer.draft} disabled={disabled} placeholder="Type to the coach"
        onChange={(e) => composer.type(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void submit(e); }} />
      <div className="actions">
        {streaming ? <StopReply chat={chat} /> : <button type="submit" className="button-primary" disabled={disabled || !composer.draft.trim()}>Send</button>}
      </div>
    </form>
  );
}

function hintFor(stt: SttAvailability, mode: MessageMode) {
  if (stt.available === false) return <>{stt.reason} <Link to="/settings#speech-title">Settings</Link></>;
  return mode === 'typing' ? undefined : VOICE_PRIVACY;
}

export function MessageInput({ chat, stt, composer, disabled, blocked, turnKey, reader, onRecording, onSend }: Props) {
  const { mode } = composer;
  // The transcript in review, carried into the typed box on a switch to Typing (FR-010).
  const review = useRef<string | undefined>(undefined);
  const onReview = useCallback((r: VoiceReview | undefined) => void (review.current = r?.text), []);
  const choose = (next: MessageMode) => {
    if (next === 'typing' && review.current) composer.setDraft(withTranscript(composer.draft, review.current));
    composer.choose(next);
  };
  return (
    <div className="coach-input">
      <ChoiceGroup legend="Message by" name="coach-message-by" value={mode} choices={voiceChoices(stt.available)} onChange={(v) => choose(v as MessageMode)} hint={hintFor(stt, mode)} />
      {mode === 'typing' ? (
        <TypedBox chat={chat} composer={composer} disabled={disabled} onSend={onSend} />
      ) : (
        <>
          <VoicePanel
            transcribe={localTranscriber} mode={mode} turnKey={turnKey} blocked={blocked} unavailable={stt.reason} fillers={stt.fillers}
            onSend={(text) => onSend(text)} onReview={onReview} onRestart={() => void stt.restart()}
            speaking={reader.reading !== undefined} beforeRecord={reader.stop} onRecording={onRecording} copy={COACH_COPY}
          />
          {chat.streaming !== null && <div className="actions"><StopReply chat={chat} /></div>}
        </>
      )}
    </div>
  );
}
