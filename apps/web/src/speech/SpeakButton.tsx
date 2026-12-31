import { speakableText, splitSentences } from '@interview-prep/shared';
import { useState } from 'react';
import { useTtsAvailability } from './availability.ts';
import { useSpeech } from './useSpeech.ts';

/** One reader for a list of replies: one plays at a time, a new one replaces it (D-269). */
export function useReadAloud() {
  const tts = useTtsAvailability();
  const speech = useSpeech();
  const [reading, setReading] = useState<string>();
  return {
    available: tts.coach,
    reading: speech.state.speaking ? reading : undefined,
    read(id: string, text: string) {
      setReading(id);
      speech.speak(splitSentences(speakableText(text)), 'coach');
    },
    stop: speech.stop,
  };
}

export type ReadAloud = ReturnType<typeof useReadAloud>;

/** Read aloud on a finished coach reply (spec FR-014); hidden while voices are unavailable. */
export function SpeakButton({ id, text, reader, disabled = false }: { id: string; text: string; reader: ReadAloud; disabled?: boolean }) {
  if (!reader.available) return null;
  if (reader.reading === id) return <button type="button" className="button-ghost speak-button" onClick={reader.stop}>Stop reading</button>;
  return <button type="button" className="button-ghost speak-button" aria-label="Read this reply aloud" disabled={disabled} onClick={() => reader.read(id, text)}>Read aloud</button>;
}
