import { DEFAULT_TTS_SETTINGS, OFFERED_VOICES, type TtsStatus, type TtsView } from '@interview-prep/shared';

/** Test-only voice views (Settings › Voices and the availability checks). */
const LESSAC = { id: 'en_US-lessac-medium', language: 'en_US', label: 'Lessac · en_US · medium', english: true };
const AMY = { id: 'en_US-amy-medium', language: 'en_US', label: 'Amy · en_US · medium', english: true };

export function ttsView(status: Partial<TtsStatus> = {}, overrides: Partial<TtsView> = {}): TtsView {
  const voices = overrides.voices ?? [AMY, LESSAC];
  return {
    testMode: false,
    status: {
      state: 'ready',
      message: 'Ready',
      roles: { interviewer: { voice: LESSAC.id, problem: null }, coach: { voice: AMY.id, problem: null } },
      available: true,
      ...status,
    },
    settings: DEFAULT_TTS_SETTINGS,
    defaults: DEFAULT_TTS_SETTINGS,
    voices,
    offered: OFFERED_VOICES.map((v) => ({ ...v, installed: voices.some((i) => i.id === v.id) })),
    personalFile: '/home/me/.config/interview-prep/tts.yaml',
    configErrors: [],
    ...overrides,
  };
}

const NO_ENGLISH = 'No English voice is installed. Pick a voice in Settings › Voices to download it.';

/** Ryan downloading for the given roles (025: picking a voice downloads it). */
export const downloadingView = (roles: Array<'interviewer' | 'coach'> = ['interviewer'], receivedMb = 20) =>
  ttsView({ state: 'downloading', message: `Downloading Ryan (US English, medium)… ${receivedMb} of 63 MB`, download: { voice: 'en_US-ryan-medium', receivedMb, totalMb: 63, roles } });

export const noVoiceView = () =>
  ttsView(
    { state: 'no_voice', message: 'No English voice is installed. Pick a voice below to download it.', available: false, roles: { interviewer: { voice: null, problem: NO_ENGLISH }, coach: { voice: null, problem: NO_ENGLISH } } },
    { voices: [] },
  );
