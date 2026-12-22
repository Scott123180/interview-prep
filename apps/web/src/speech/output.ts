import { createContext, useContext } from 'react';

/**
 * Where speech is played: one shared audio element for the whole app (D-269), so a new playback
 * stops the current one wherever it came from. Tests replace it through the context.
 */

export type PlaybackResult = 'ended' | 'stopped' | 'blocked' | 'error';

export interface AudioOutput {
  /** Play the audio, stopping whatever plays now; `done` says how it finished. */
  play(audio: Blob): { done: Promise<PlaybackResult> };
  stop(): void;
}

function createBrowserOutput(): AudioOutput {
  let element: HTMLAudioElement | undefined;
  let current: { finish: (result: PlaybackResult) => void } | undefined;
  const audio = () => {
    if (!element) {
      element = document.createElement('audio');
      element.hidden = true;
      // Counters for headless E2E checks: started and played to the end.
      element.dataset.speech = '';
      element.dataset.started = '0';
      element.dataset.ended = '0';
      document.body.append(element);
    }
    return element;
  };
  const bump = (el: HTMLAudioElement, key: 'started' | 'ended') => (el.dataset[key] = String(Number(el.dataset[key] ?? 0) + 1));

  function stop(): void {
    element?.pause();
    current?.finish('stopped');
  }

  function play(blob: Blob): { done: Promise<PlaybackResult> } {
    stop();
    const el = audio();
    const url = URL.createObjectURL(blob);
    const done = new Promise<PlaybackResult>((resolve) => {
      const entry = {
        finish(result: PlaybackResult) {
          if (current !== entry) return;
          current = undefined;
          URL.revokeObjectURL(url);
          if (result === 'ended') bump(el, 'ended');
          resolve(result);
        },
      };
      current = entry;
      el.onended = () => entry.finish('ended');
      el.onerror = () => entry.finish('error');
      el.src = url;
      el.play().then(() => bump(el, 'started'), (error: unknown) => entry.finish((error as DOMException)?.name === 'NotAllowedError' ? 'blocked' : 'error'));
    });
    return { done };
  }

  return { play, stop };
}

let shared: AudioOutput | undefined;
/** The app's one output, created on first use. */
export const browserOutput: AudioOutput = {
  play: (audio) => (shared ??= createBrowserOutput()).play(audio),
  stop: () => shared?.stop(),
};

export const AudioOutputContext = createContext<AudioOutput>(browserOutput);
export const useAudioOutput = () => useContext(AudioOutputContext);
