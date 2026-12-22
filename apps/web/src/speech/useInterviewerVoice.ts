import { splitSentences, speakableText, takeSentences, type TranscriptEntry } from '@interview-prep/shared';
import { useEffect, useRef } from 'react';
import { useSpeech } from './useSpeech.ts';

export interface InterviewerVoiceInput {
  enabled: boolean;
  /** undefined until the session is loaded. */
  entries: readonly TranscriptEntry[] | undefined;
  /** The interviewer's words so far in the running turn; null when no turn streams. */
  streaming: string | null;
  /** Whether voices can be used is still being checked: hold the words until it is known. */
  pending?: boolean;
}

/** The interviewer entries after the last answer: the turn Replay speaks. */
export function lastInterviewerTurn(entries: readonly TranscriptEntry[]): string {
  const lastAnswer = entries.map((e) => e.speaker).lastIndexOf('you');
  return entries.slice(lastAnswer + 1).filter((e) => e.speaker === 'interviewer').map((e) => e.text).join('\n');
}

const sentencesOf = (text: string) => splitSentences(speakableText(text));

/** What is left to say of a finished turn: the saved text past what was spoken while streaming. */
function remainder(full: string, stream: { text: string; offset: number } | null): string {
  if (!stream) return full;
  const spoken = stream.text.slice(0, stream.offset).trim();
  return full.startsWith(spoken) ? full.slice(spoken.length) : stream.text.slice(stream.offset);
}

/**
 * The interviewer's turns, spoken sentence by sentence as they stream (spec FR-009 to FR-012).
 * Turns already in the transcript when the page opens are not spoken (D-270).
 */
export function useInterviewerVoice({ enabled, entries, streaming, pending = false }: InterviewerVoiceInput) {
  const speech = useSpeech();
  const seen = useRef(entries?.length);
  const streamed = useRef<{ text: string; offset: number } | null>(null);
  const { add, stop } = speech;

  useEffect(() => {
    if (streaming === null || pending) return;
    // A stream that does not continue the last one is a new turn (say, a retry after a failed turn).
    const stream = streamed.current && streaming.startsWith(streamed.current.text) ? streamed.current : { text: '', offset: 0 };
    streamed.current = stream;
    stream.text = streaming;
    const { sentences, next } = takeSentences(streaming, stream.offset);
    stream.offset = next;
    if (enabled) add(sentences, 'interviewer');
  }, [streaming, enabled, pending, add]);

  useEffect(() => {
    if (entries === undefined) return;
    // The first load only marks what is there: those turns are not spoken (D-270).
    if (seen.current === undefined) return void (seen.current = entries.length);
    if (streaming !== null || pending || entries.length === seen.current) return;
    const fresh = entries.slice(seen.current).filter((e) => e.speaker === 'interviewer');
    seen.current = entries.length;
    const stream = streamed.current;
    streamed.current = null;
    if (enabled) add(sentencesOf(remainder(fresh.map((e) => e.text).join('\n'), stream)), 'interviewer');
  }, [streaming, entries, enabled, pending, add]);

  useEffect(() => {
    if (!enabled) stop();
  }, [enabled, stop]);

  return {
    speaking: speech.state.speaking,
    error: speech.state.error,
    blocked: speech.state.blocked === true,
    replay: () => speech.speak(sentencesOf(lastInterviewerTurn(entries ?? [])), 'interviewer'),
    stop,
  };
}
