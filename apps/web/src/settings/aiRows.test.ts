import { type AiSettingsView, CLAUDE_MODELS, DEFAULT_JOB_SETTINGS, type ProviderStatus } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { describeSetting, effortOptions, modelOptions, nearestEffort, providerHint, providerOptions, switchModel, switchProvider } from './aiRows.ts';

const status = (provider: ProviderStatus['provider'], models: ProviderStatus['models']): ProviderStatus => ({
  provider, installed: true, version: '1', signedIn: true, problem: null, message: 'ok', models, checkedAt: 'now',
});
const GEMINI = [
  { id: 'gemini-4-hydrogen', label: 'Gemini Hydrogen', efforts: ['medium' as const, 'high' as const, 'xhigh' as const] },
  { id: 'gemini-helium', label: 'Gemini Helium', efforts: ['low' as const, 'medium' as const] },
];

function view(models: ProviderStatus['models'] = GEMINI): AiSettingsView {
  return {
    testMode: false,
    providers: [status('claude', null), status('antigravity', models)],
    jobs: [],
    claudeModels: [...CLAUDE_MODELS],
    personalFile: '/p/ai.yaml',
    defaultsFile: '/r/config/ai.yaml',
    configErrors: [],
  };
}

describe('providerOptions', () => {
  it('offers Claude and Gemini for an ordinary job', () => {
    expect(providerOptions('grader', DEFAULT_JOB_SETTINGS.grader, view())).toEqual([
      { value: 'claude', label: 'Claude' },
      { value: 'antigravity', label: 'Gemini (agy)' },
    ]);
  });

  it('disables Gemini for research with a short label, so the list stays narrow (025)', () => {
    expect(providerOptions('research', DEFAULT_JOB_SETTINGS.research, view())[1]).toEqual({ value: 'antigravity', label: 'Gemini (agy)', disabled: true });
  });

  it('disables Gemini when the Antigravity CLI lists no models, unless the job already uses it', () => {
    expect(providerOptions('grader', DEFAULT_JOB_SETTINGS.grader, view(null))[1]).toEqual({ value: 'antigravity', label: 'Gemini (agy)', disabled: true });
    expect(providerOptions('grader', { provider: 'antigravity', model: 'gemini-helium', effort: 'low' }, view(null))[1]?.disabled).toBeUndefined();
  });
});

describe('providerHint (025)', () => {
  it('gives the reason a provider cannot be picked, shown beside the list', () => {
    expect(providerHint('research', DEFAULT_JOB_SETTINGS.research, view())).toBe('Research runs on Claude only.');
    expect(providerHint('grader', DEFAULT_JOB_SETTINGS.grader, view(null))).toBe('Antigravity CLI not available.');
    expect(providerHint('grader', DEFAULT_JOB_SETTINGS.grader, view())).toBeUndefined();
    expect(providerHint('grader', { provider: 'antigravity', model: 'gemini-helium', effort: 'low' }, view(null))).toBeUndefined();
  });
});

describe('modelOptions', () => {
  it('lists the Claude models, plus a hand-edited one marked custom', () => {
    expect(modelOptions(DEFAULT_JOB_SETTINGS.grader, view()).map((o) => o.label)).toEqual(['Opus 5.5', 'Sonnet 5.5', 'Haiku 5.5', 'Fable 5.2']);
    expect(modelOptions({ ...DEFAULT_JOB_SETTINGS.grader, model: 'claude-old-1' }, view()).at(-1)).toEqual({ value: 'claude-old-1', label: 'claude-old-1 (custom)' });
  });

  it('lists the Gemini families, plus the configured one when it is not offered', () => {
    const gemini = { provider: 'antigravity' as const, model: 'gemini-x', effort: 'low' as const };
    expect(modelOptions(gemini, view()).map((o) => o.label)).toEqual(['Gemini Hydrogen', 'Gemini Helium', 'gemini-x (not offered)']);
  });
});

describe('effortOptions', () => {
  it('offers the five Claude efforts', () => {
    expect(effortOptions(DEFAULT_JOB_SETTINGS.grader, view()).map((o) => o.value)).toEqual(['low', 'medium', 'high', 'xhigh', 'max']);
  });

  it('offers the efforts listed for the Gemini family', () => {
    expect(effortOptions({ provider: 'antigravity', model: 'gemini-helium', effort: 'low' }, view()).map((o) => o.value)).toEqual(['low', 'medium']);
  });

  it('keeps an effort that is no longer offered, marked so', () => {
    expect(effortOptions({ provider: 'antigravity', model: 'gemini-helium', effort: 'max' }, view()).at(-1)).toEqual({ value: 'max', label: 'max (not offered)' });
  });
});

describe('switching', () => {
  it('picks the nearest offered effort, preferring the lower one on a tie', () => {
    expect(nearestEffort('high', ['low', 'medium', 'high'])).toBe('high');
    expect(nearestEffort('low', ['medium', 'high'])).toBe('medium');
    expect(nearestEffort('high', ['low', 'xhigh', 'max'])).toBe('xhigh');
    expect(nearestEffort('medium', ['low', 'high'])).toBe('low');
  });

  it('switching to Gemini picks the first family and the job default effort or the nearest', () => {
    expect(switchProvider('interviewer', 'antigravity', view())).toEqual({ provider: 'antigravity', model: 'gemini-4-hydrogen', effort: 'medium' });
    expect(switchProvider('grader', 'antigravity', view())).toEqual({ provider: 'antigravity', model: 'gemini-4-hydrogen', effort: 'high' });
  });

  it('switching to Claude picks Opus 5.5 and the job default effort', () => {
    expect(switchProvider('coach', 'claude', view())).toEqual(DEFAULT_JOB_SETTINGS.coach);
  });

  it('switching Gemini family keeps the effort when offered, else the nearest', () => {
    const hydrogen = { provider: 'antigravity' as const, model: 'gemini-4-hydrogen', effort: 'xhigh' as const };
    expect(switchModel(hydrogen, 'gemini-helium', view())).toEqual({ provider: 'antigravity', model: 'gemini-helium', effort: 'medium' });
    expect(switchModel(DEFAULT_JOB_SETTINGS.grader, 'claude-sonnet-5-5', view())).toEqual({ ...DEFAULT_JOB_SETTINGS.grader, model: 'claude-sonnet-5-5' });
  });

  it('describes a setting for the announcement', () => {
    expect(describeSetting({ provider: 'claude', model: 'claude-sonnet-5-5', effort: 'high' }, view())).toBe('Claude · Sonnet 5.5 · effort high');
    expect(describeSetting({ provider: 'antigravity', model: 'gemini-helium', effort: 'low' }, view())).toBe('Gemini (agy) · Gemini Helium · effort low');
  });
});
