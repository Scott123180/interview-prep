import { describe, expect, it } from 'vitest';
import { DEFAULT_TTS_SETTINGS, OFFERED_VOICES, SavedAudioSchema, SpeakRequestSchema, TtsStatusSchema, TtsSettingsPatchSchema, TtsSettingsSchema, TtsViewSchema, VoiceIdSchema } from './tts.ts';

describe('tts schemas', () => {
  it('a voice download names the roles waiting for it (025)', () => {
    const roles = { interviewer: { voice: 'en_US-lessac-medium', problem: null }, coach: { voice: 'en_US-lessac-medium', problem: null } };
    const status = { state: 'downloading', message: 'Downloading', roles, available: true, download: { voice: 'en_US-ryan-medium', receivedMb: 3, totalMb: 63, roles: ['interviewer'] } };
    expect(TtsStatusSchema.parse(status).download?.roles).toEqual(['interviewer']);
    expect(TtsStatusSchema.safeParse({ ...status, download: { ...status.download, roles: ['grader'] } }).success).toBe(false);
  });

  it('documents the defaults: automatic voices, normal speed, the Piper voices folder', () => {
    expect(DEFAULT_TTS_SETTINGS).toEqual({ interviewerVoice: 'auto', coachVoice: 'auto', speed: 1, voicesDir: '~/.local/share/piper-voices', startAtLaunch: false });
  });

  it('accepts speeds from 0.7 to 1.3 in steps of 0.1 only', () => {
    const at = (speed: number) => TtsSettingsSchema.safeParse({ ...DEFAULT_TTS_SETTINGS, speed }).success;
    expect([0.7, 0.8, 1, 1.2, 1.3].map(at)).toEqual([true, true, true, true, true]);
    expect([0.6, 1.4, 1.05].map(at)).toEqual([false, false, false]);
  });

  it('accepts auto or a plain voice id that cannot leave the folder', () => {
    expect(VoiceIdSchema.safeParse('en_US-ryan-medium').success).toBe(true);
    expect(['../x', 'a/b', '', 'x'.repeat(101)].map((v) => VoiceIdSchema.safeParse(v).success)).toEqual([false, false, false, false]);
    expect(TtsSettingsSchema.safeParse({ ...DEFAULT_TTS_SETTINGS, coachVoice: 'auto' }).success).toBe(true);
  });

  it('a patch may hold any subset of the settings', () => {
    expect(TtsSettingsPatchSchema.parse({ speed: 1.2 })).toEqual({ speed: 1.2 });
    expect(TtsSettingsPatchSchema.safeParse({ speed: 2 }).success).toBe(false);
  });

  it('a speak request needs text up to 1000 characters and a role', () => {
    expect(SpeakRequestSchema.safeParse({ text: 'Hello.', role: 'coach' }).success).toBe(true);
    expect(SpeakRequestSchema.safeParse({ text: '', role: 'coach' }).success).toBe(false);
    expect(SpeakRequestSchema.safeParse({ text: 'x'.repeat(1001), role: 'interviewer' }).success).toBe(false);
    expect(SpeakRequestSchema.safeParse({ text: 'Hi', role: 'grader' }).success).toBe(false);
  });

  it('offers three English voices with lessac as the default', () => {
    expect(OFFERED_VOICES.map((v) => v.id)).toEqual(['en_US-lessac-medium', 'en_US-ryan-medium', 'en_US-amy-medium']);
    expect(OFFERED_VOICES.filter((v) => v.default).map((v) => v.id)).toEqual(['en_US-lessac-medium']);
  });

  it('parses a view and a saved-audio summary', () => {
    const status = { state: 'no_voice', message: 'No English voice is installed.', roles: { interviewer: { voice: null, problem: 'No English voice' }, coach: { voice: null, problem: 'No English voice' } }, available: false };
    const view = { testMode: true, status, settings: DEFAULT_TTS_SETTINGS, defaults: DEFAULT_TTS_SETTINGS, voices: [], offered: OFFERED_VOICES.map((v) => ({ ...v, installed: false })), personalFile: '/x/tts.yaml', configErrors: [] };
    expect(TtsViewSchema.safeParse(view).success).toBe(true);
    expect(TtsViewSchema.safeParse({ ...view, defaults: undefined }).success).toBe(false);
    expect(SavedAudioSchema.safeParse({ recordings: 2, sessions: 1, bytes: 300 }).success).toBe(true);
  });
});
