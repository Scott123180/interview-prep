import { useEffect, useMemo, useState } from 'react';
import { speakText } from './api.ts';
import { useAudioOutput } from './output.ts';
import { createSpeechQueue, IDLE, type QueueState } from './queue.ts';

/** One speech queue for a component: speak, add, stop and its state. Playback stops on unmount. */
export function useSpeech() {
  const output = useAudioOutput();
  const [state, setState] = useState<QueueState>(IDLE);
  const queue = useMemo(() => createSpeechQueue({ output, fetcher: speakText, onChange: setState }), [output]);
  useEffect(() => () => queue.stop(), [queue]);
  return { state, speak: queue.speak, add: queue.add, stop: queue.stop };
}
