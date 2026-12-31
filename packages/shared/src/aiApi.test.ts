import { describe, expect, it } from 'vitest';
import {
  AI_JOBS,
  AiSettingsViewSchema,
  AiTestResultSchema,
  CLAUDE_EFFORTS,
  CLAUDE_MODELS,
  DEFAULT_JOB_SETTINGS,
  JOB_LABELS,
  JobRowSchema,
  JobSettingSchema,
  jobSettingProblem,
  ProviderStatusSchema,
  UpdateJobRequestSchema,
} from './aiApi.ts';

describe('AI jobs', () => {
  it('lists the seven jobs in Settings order with their wireframe labels', () => {
    expect(AI_JOBS).toEqual(['interviewer', 'coach', 'grader', 'planner', 'extraction', 'calibration', 'research']);
    expect(AI_JOBS.map((j) => JOB_LABELS[j])).toEqual([
      'Interviewer',
      'Coach and plan',
      'Grader',
      'Planner',
      'Import and extraction',
      'Level calibration',
      'Company research',
    ]);
  });

  it('defaults every job to Claude Opus 5.5 with the documented efforts (D-004)', () => {
    expect(DEFAULT_JOB_SETTINGS).toEqual({
      interviewer: { provider: 'claude', model: 'claude-opus-5-5', effort: 'low' },
      coach: { provider: 'claude', model: 'claude-opus-5-5', effort: 'medium' },
      grader: { provider: 'claude', model: 'claude-opus-5-5', effort: 'high' },
      planner: { provider: 'claude', model: 'claude-opus-5-5', effort: 'high' },
      extraction: { provider: 'claude', model: 'claude-opus-5-5', effort: 'low' },
      calibration: { provider: 'claude', model: 'claude-opus-5-5', effort: 'medium' },
      research: { provider: 'claude', model: 'claude-opus-5-5', effort: 'medium' },
    });
  });

  it('offers the four Claude models and five Claude efforts', () => {
    expect(CLAUDE_MODELS.map((m) => m.label)).toEqual(['Opus 5.5', 'Sonnet 5.5', 'Haiku 5.5', 'Fable 5.2']);
    expect(CLAUDE_EFFORTS).toEqual(['low', 'medium', 'high', 'xhigh', 'max']);
  });
});

describe('JobSettingSchema', () => {
  it('accepts a provider, a model id and an effort', () => {
    expect(JobSettingSchema.parse({ provider: 'antigravity', model: 'gemini-4-hydrogen', effort: 'high' })).toEqual({
      provider: 'antigravity',
      model: 'gemini-4-hydrogen',
      effort: 'high',
    });
  });

  it('rejects a model that could be read as a flag or holds spaces', () => {
    expect(JobSettingSchema.safeParse({ provider: 'claude', model: '--bare', effort: 'low' }).success).toBe(false);
    expect(JobSettingSchema.safeParse({ provider: 'claude', model: 'two words', effort: 'low' }).success).toBe(false);
    expect(JobSettingSchema.safeParse({ provider: 'claude', model: 'x'.repeat(101), effort: 'low' }).success).toBe(false);
  });

  it('rejects an unknown provider or effort', () => {
    expect(JobSettingSchema.safeParse({ provider: 'openai', model: 'm', effort: 'low' }).success).toBe(false);
    expect(JobSettingSchema.safeParse({ provider: 'claude', model: 'm', effort: 'huge' }).success).toBe(false);
  });
});

describe('jobSettingProblem', () => {
  it('refuses Gemini for research with the reason', () => {
    expect(jobSettingProblem('research', { provider: 'antigravity', model: 'gemini-helium', effort: 'low' })).toEqual({
      field: 'provider',
      message: 'Company research needs web access, which stays on Claude in v1.',
    });
  });

  it('refuses the effort none for Claude', () => {
    expect(jobSettingProblem('grader', { provider: 'claude', model: 'claude-opus-5-5', effort: 'none' })?.field).toBe('effort');
  });

  it('accepts a valid setting', () => {
    expect(jobSettingProblem('grader', { provider: 'antigravity', model: 'gemini-helium', effort: 'none' })).toBeNull();
  });
});

describe('view schemas', () => {
  const status = {
    provider: 'antigravity',
    installed: true,
    version: '1.6.1',
    signedIn: true,
    problem: null,
    message: 'signed in · 1.6.1',
    models: [{ id: 'gemini-helium', label: 'Gemini Helium', efforts: ['low', 'high'] }],
    checkedAt: '2026-12-21T10:00:00.000Z',
  };

  it('parses a provider status with its Gemini models', () => {
    expect(ProviderStatusSchema.parse(status).models?.[0]?.efforts).toEqual(['low', 'high']);
  });

  it('parses a settings view', () => {
    const view = {
      testMode: false,
      providers: [{ ...status, provider: 'claude', models: null }, status],
      jobs: [
        {
          job: 'research',
          label: 'Company research',
          setting: DEFAULT_JOB_SETTINGS.research,
          defaultSetting: DEFAULT_JOB_SETTINGS.research,
          webTools: true,
          status: { state: 'ready', message: 'ready' },
        },
      ],
      claudeModels: CLAUDE_MODELS,
      personalFile: '/home/me/.config/interview-prep/ai.yaml',
      defaultsFile: '/repo/config/ai.yaml',
      configErrors: [],
    };
    expect(AiSettingsViewSchema.parse(view).jobs[0]?.webTools).toBe(true);
  });

  it('needs each row to carry the job default that Restore defaults returns to (025)', () => {
    const row = { job: 'grader', label: 'Grader', setting: DEFAULT_JOB_SETTINGS.grader, webTools: false, status: { state: 'ready', message: 'ready' } };
    expect(JobRowSchema.safeParse(row).success).toBe(false);
    expect(JobRowSchema.safeParse({ ...row, defaultSetting: DEFAULT_JOB_SETTINGS.grader }).success).toBe(true);
  });

  it('parses a test result and an update request', () => {
    expect(AiTestResultSchema.parse({ job: 'grader', ok: false, failure: 'usage_limit', message: 'm', durationMs: 12 }).failure).toBe('usage_limit');
    expect(UpdateJobRequestSchema.safeParse({ provider: 'claude', model: 'claude-opus-5-5', effort: 'low' }).success).toBe(true);
  });
});
