import { DEFAULT_JOB_SETTINGS, type ProviderStatus } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { jobRows, rowStatus } from './view.ts';

const ok = (provider: ProviderStatus['provider'], models: ProviderStatus['models'] = null): ProviderStatus => ({
  provider, installed: true, version: '1', signedIn: true, problem: null, message: 'Signed in · 1', models, checkedAt: 'now',
});
const helium = [{ id: 'gemini-helium', label: 'Gemini Helium', efforts: ['low' as const, 'high' as const] }];
const claude = DEFAULT_JOB_SETTINGS.grader;
const gemini = { provider: 'antigravity' as const, model: 'gemini-helium', effort: 'high' as const };

describe('rowStatus', () => {
  it('is ready in test mode whatever the CLIs say', () => {
    expect(rowStatus(claude, { ...ok('claude'), problem: 'not_installed' }, true)).toEqual({ state: 'ready', message: 'ready (fake provider)' });
  });

  it('carries the CLI problem', () => {
    expect(rowStatus(claude, { ...ok('claude'), installed: false, problem: 'not_installed', message: 'Not installed.' }, false)).toEqual({ state: 'not_installed', message: 'Not installed.' });
  });

  it('says when a Gemini model and effort are not listed', () => {
    const status = rowStatus({ ...gemini, effort: 'xhigh' }, ok('antigravity', helium), false);
    expect(status.state).toBe('model_not_offered');
    expect(status.message).toContain('gemini-helium at effort xhigh');
  });

  it('is ready when the CLI is fine and the model is listed', () => {
    expect(rowStatus(gemini, ok('antigravity', helium), false)).toEqual({ state: 'ready', message: 'ready' });
    expect(rowStatus(claude, ok('claude'), false)).toEqual({ state: 'ready', message: 'ready' });
  });

  it('does not judge a Gemini model when the list could not be read', () => {
    expect(rowStatus(gemini, ok('antigravity', null), false).state).toBe('ready');
  });
});

describe('jobRows', () => {
  it('lists the seven jobs with labels, settings and web tools for research', () => {
    const rows = jobRows(DEFAULT_JOB_SETTINGS, [ok('claude'), ok('antigravity', helium)], false, DEFAULT_JOB_SETTINGS);
    expect(rows.map((r) => r.label)).toEqual(['Interviewer', 'Coach and plan', 'Grader', 'Planner', 'Import and extraction', 'Level calibration', 'Company research']);
    expect(rows.filter((r) => r.webTools).map((r) => r.job)).toEqual(['research']);
    expect(rows[2]).toMatchObject({ job: 'grader', setting: DEFAULT_JOB_SETTINGS.grader, status: { state: 'ready' } });
  });

  it('carries each job default that Restore defaults returns to (025)', () => {
    const jobs = { ...DEFAULT_JOB_SETTINGS, grader: { provider: 'claude' as const, model: 'claude-sonnet-5-5', effort: 'high' as const } };
    const rows = jobRows(jobs, [ok('claude')], false, DEFAULT_JOB_SETTINGS);
    expect(rows[2]).toMatchObject({ setting: jobs.grader, defaultSetting: DEFAULT_JOB_SETTINGS.grader });
  });
});
