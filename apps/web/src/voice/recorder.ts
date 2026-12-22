import { createContext, useContext } from 'react';

/** Microphone capture in the browser (MediaRecorder + a Web Audio level meter), behind a seam tests replace. */

export class MicError extends Error {
  readonly kind: 'blocked' | 'unavailable';

  constructor(kind: 'blocked' | 'unavailable', message: string) {
    super(message);
    this.kind = kind;
  }
}

export interface RecordingResult {
  blob: Blob;
  mime: string;
  durationMs: number;
}

export interface ActiveRecording {
  stop(): Promise<RecordingResult>;
  /** Stop and throw the audio away. */
  cancel(): void;
}

export interface Recorder {
  /** Open the microphone and record; `onLevel` gets the RMS level (0-1) about every 100 ms. Throws MicError. */
  start(onLevel: (level: number) => void): Promise<ActiveRecording>;
}

const TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
const LEVEL_MS = 100;

function levelMeter(stream: MediaStream, onLevel: (level: number) => void): () => void {
  if (typeof AudioContext === 'undefined') return () => undefined;
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 1024;
  context.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  const timer = setInterval(() => {
    analyser.getFloatTimeDomainData(samples);
    onLevel(Math.sqrt(samples.reduce((sum, s) => sum + s * s, 0) / samples.length));
  }, LEVEL_MS);
  return () => {
    clearInterval(timer);
    void context.close();
  };
}

async function openMicrophone(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') throw new MicError('unavailable', 'This browser cannot record audio. Type your answer instead.');
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (error) {
    const name = (error as DOMException).name;
    if (name === 'NotAllowedError' || name === 'SecurityError') throw new MicError('blocked', "Microphone blocked. Allow it in the browser's site settings, or type your answer.");
    throw new MicError('unavailable', 'No microphone was found. Connect one, or type your answer.');
  }
}

export const browserRecorder: Recorder = {
  async start(onLevel) {
    const stream = await openMicrophone();
    const mime = TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? '';
    const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => event.data.size > 0 && chunks.push(event.data);
    const stopMeter = levelMeter(stream, onLevel);
    const release = () => {
      stopMeter();
      stream.getTracks().forEach((track) => track.stop());
    };
    const started = performance.now();
    recorder.start(250);
    return {
      stop: () =>
        new Promise((resolve) => {
          recorder.onstop = () => {
            release();
            const type = recorder.mimeType || mime || 'audio/webm';
            resolve({ blob: new Blob(chunks, { type }), mime: type, durationMs: performance.now() - started });
          };
          recorder.stop();
        }),
      cancel() {
        recorder.onstop = null;
        if (recorder.state !== 'inactive') recorder.stop();
        release();
      },
    };
  },
};

export const RecorderContext = createContext<Recorder>(browserRecorder);
export const useRecorder = () => useContext(RecorderContext);
