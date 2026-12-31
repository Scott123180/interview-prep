import { describe, expect, it } from 'vitest';
import { DEFAULT_STT_SETTINGS, RecordingViewSchema, STT_MODELS, SttSettingsSchema, SttStatusSchema, SttViewSchema, TranscriptSchema } from './stt.ts';

const transcript = { text: 'hello', durationSec: 1.5, segments: [{ start: 0, end: 1, text: 'hello' }], words: [{ start: 0, end: 1, word: 'hello' }], model: 'small', device: 'cuda', elapsedMs: 120 };

describe('stt schemas', () => {
  it('documents the defaults: small, auto, off, off', () => {
    expect(DEFAULT_STT_SETTINGS).toEqual({ model: 'small', device: 'auto', startAtLaunch: false, keepAudio: false });
    expect(SttSettingsSchema.safeParse({ ...DEFAULT_STT_SETTINGS, model: 'huge' }).success).toBe(false);
    expect(SttSettingsSchema.safeParse({ ...DEFAULT_STT_SETTINGS, device: 'tpu' }).success).toBe(false);
  });

  it('lists the five models with sizes', () => {
    expect(STT_MODELS.map((m) => m.id)).toEqual(['tiny', 'base', 'small', 'medium', 'large-v3']);
    expect(STT_MODELS.every((m) => m.sizeMb > 0)).toBe(true);
  });

  it('accepts a transcript and a recording view', () => {
    expect(TranscriptSchema.safeParse(transcript).success).toBe(true);
    const delivery = { seconds: 1, words: 1, wpm: 60, fillers: { total: 0, counts: {} }, pauses: { count: 0, longest: 0 } };
    expect(RecordingViewSchema.safeParse({ id: 'r1', transcript, delivery }).success).toBe(true);
  });

  it('accepts a view with a status', () => {
    const view = {
      testMode: true,
      status: { state: 'ready', message: 'Ready (test mode)', model: 'small', device: null, available: true },
      settings: DEFAULT_STT_SETTINGS,
      models: STT_MODELS,
      personalFile: '/tmp/stt.yaml',
      configErrors: [],
      fillers: ['um'],
      defaults: DEFAULT_STT_SETTINGS,
    };
    expect(SttViewSchema.safeParse(view).success).toBe(true);
    const { defaults: _defaults, ...withoutDefaults } = view;
    expect(SttViewSchema.safeParse(withoutDefaults).success).toBe(false);
  });

  it('a downloading status may carry the MB received and the total (025)', () => {
    const status = { state: 'downloading', message: 'Downloading', model: 'small', device: null, available: false };
    expect(SttStatusSchema.parse({ ...status, download: { receivedMb: 120, totalMb: 480 } }).download).toEqual({ receivedMb: 120, totalMb: 480 });
    expect(SttStatusSchema.safeParse({ ...status, download: { receivedMb: -1, totalMb: 480 } }).success).toBe(false);
  });
});
