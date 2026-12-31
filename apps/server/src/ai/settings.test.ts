import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DEFAULT_JOB_SETTINGS } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { AiSettingsError, DEFAULTS_FILE, loadAiSettings, personalAiFile, resetJobSettings, saveJobSetting } from './settings.ts';

const tempDir = useTempDir();

async function files(personal?: string) {
  const dir = await tempDir();
  const personalFile = join(dir, 'ai.yaml');
  if (personal !== undefined) await writeFile(personalFile, personal);
  return { defaultsFile: DEFAULTS_FILE, personalFile };
}

describe('personalAiFile', () => {
  it('sits next to the app config file (D-063)', () => {
    expect(personalAiFile('/home/me/.config/interview-prep/config.yaml')).toBe('/home/me/.config/interview-prep/ai.yaml');
  });
});

describe('loadAiSettings', () => {
  it('reads the repository defaults, which match the documented defaults', async () => {
    const settings = await loadAiSettings(await files());
    expect(settings.jobs).toEqual(DEFAULT_JOB_SETTINGS);
    expect(settings.errors).toEqual([]);
  });

  it('overrides the defaults field by field from the personal file', async () => {
    const settings = await loadAiSettings(await files('jobs:\n  grader: { model: claude-sonnet-5-5 }\n'));
    expect(settings.jobs.grader).toEqual({ provider: 'claude', model: 'claude-sonnet-5-5', effort: 'high' });
    expect(settings.jobs.coach).toEqual(DEFAULT_JOB_SETTINGS.coach);
  });

  it('uses the defaults and names the file when the personal file is not valid YAML', async () => {
    const paths = await files('jobs: [unclosed\n');
    const settings = await loadAiSettings(paths);
    expect(settings.jobs).toEqual(DEFAULT_JOB_SETTINGS);
    expect(settings.errors).toEqual([expect.objectContaining({ file: paths.personalFile, field: '(file)' })]);
  });

  it('refuses Gemini for research, naming the field, and keeps Claude', async () => {
    const paths = await files('jobs:\n  research: { provider: antigravity, model: gemini-helium, effort: low }\n');
    const settings = await loadAiSettings(paths);
    expect(settings.jobs.research).toEqual(DEFAULT_JOB_SETTINGS.research);
    expect(settings.errors).toEqual([{ file: paths.personalFile, field: 'jobs.research.provider', message: expect.stringContaining('web access') }]);
  });

  it('ignores an unknown provider, a bad effort and a bad model, each named by field', async () => {
    const text = 'jobs:\n  coach: { provider: openai }\n  grader: { effort: extreme }\n  planner: { model: "--bare" }\n';
    const settings = await loadAiSettings(await files(text));
    expect(settings.errors.map((e) => e.field)).toEqual(['jobs.coach.provider', 'jobs.grader.effort', 'jobs.planner.model']);
    expect(settings.jobs.coach).toEqual(DEFAULT_JOB_SETTINGS.coach);
    expect(settings.jobs.planner).toEqual(DEFAULT_JOB_SETTINGS.planner);
  });

  it('ignores unknown jobs and keys', async () => {
    const settings = await loadAiSettings(await files('theme: dark\njobs:\n  dreamer: { provider: claude }\n'));
    expect(settings.errors).toEqual([]);
  });

  it('reports a jobs value that is not a map', async () => {
    const settings = await loadAiSettings(await files('jobs: 3\n'));
    expect(settings.errors.map((e) => e.field)).toEqual(['jobs']);
  });

  it('falls back to built-in defaults when the defaults file is missing', async () => {
    const paths = await files();
    const settings = await loadAiSettings({ ...paths, defaultsFile: join(await tempDir(), 'missing.yaml') });
    expect(settings.jobs).toEqual(DEFAULT_JOB_SETTINGS);
    expect(settings.errors.map((e) => e.field)).toEqual(['(file)']);
  });
});

describe('saveJobSetting', () => {
  it('creates the personal file with a header and the job as a one-line map', async () => {
    const { personalFile } = await files();
    await saveJobSetting(personalFile, 'grader', { provider: 'claude', model: 'claude-sonnet-5-5', effort: 'high' });
    const text = await readFile(personalFile, 'utf8');
    expect(text).toContain('# Interview Prep AI settings');
    expect(text).toContain('grader: { provider: claude, model: claude-sonnet-5-5, effort: high }');
  });

  it('keeps comments, other keys and other jobs', async () => {
    const { personalFile } = await files('# mine\ntheme: dark\njobs:\n  coach: { provider: claude, model: claude-haiku-5-5, effort: low } # fast\n');
    await saveJobSetting(personalFile, 'grader', { provider: 'claude', model: 'claude-fable-5-2', effort: 'xhigh' });
    const text = await readFile(personalFile, 'utf8');
    expect(text).toContain('# mine');
    expect(text).toContain('theme: dark');
    expect(text).toContain('# fast');
    expect(text).toContain('grader: { provider: claude, model: claude-fable-5-2, effort: xhigh }');
  });

  it('never overwrites a file that is not valid YAML', async () => {
    const { personalFile } = await files('jobs: [unclosed\n');
    const save = saveJobSetting(personalFile, 'grader', DEFAULT_JOB_SETTINGS.grader);
    await expect(save).rejects.toBeInstanceOf(AiSettingsError);
    expect(await readFile(personalFile, 'utf8')).toBe('jobs: [unclosed\n');
  });

  it('refuses a file whose top level is a list or a plain value, leaving it untouched', async () => {
    for (const text of ['- grader\n', 'just text\n']) {
      const { personalFile } = await files(text);
      await expect(saveJobSetting(personalFile, 'grader', DEFAULT_JOB_SETTINGS.grader)).rejects.toBeInstanceOf(AiSettingsError);
      expect(await readFile(personalFile, 'utf8')).toBe(text);
    }
  });

  it('treats an empty "jobs:" as no overrides and adds the job under it', async () => {
    const { personalFile } = await files('theme: dark\njobs:\n');
    await saveJobSetting(personalFile, 'grader', { provider: 'claude', model: 'claude-sonnet-5-5', effort: 'high' });
    const text = await readFile(personalFile, 'utf8');
    expect(text).toContain('theme: dark');
    expect(text).toContain('grader: { provider: claude, model: claude-sonnet-5-5, effort: high }');
  });
});

describe('defaults and resetJobSettings (025)', () => {
  it('returns the defaults beside the effective settings, unaffected by the personal file', async () => {
    const settings = await loadAiSettings(await files('jobs:\n  grader: { model: claude-sonnet-5-5 }\n'));
    expect(settings.defaults).toEqual(DEFAULT_JOB_SETTINGS);
    expect(settings.jobs.grader.model).toBe('claude-sonnet-5-5');
  });

  it('removes every job override and keeps comments and other keys', async () => {
    const { personalFile } = await files('# mine\n\ntheme: dark\njobs:\n  grader: { model: claude-sonnet-5-5 }\n  coach: { effort: low }\n');
    await resetJobSettings(personalFile);
    const text = await readFile(personalFile, 'utf8');
    expect(text).toContain('# mine');
    expect(text).toContain('theme: dark');
    expect(text).not.toMatch(/grader|coach/);
    expect((await loadAiSettings({ defaultsFile: DEFAULTS_FILE, personalFile })).jobs).toEqual(DEFAULT_JOB_SETTINGS);
  });

  it('leaves a personal file with no jobs, or an empty one, as it is', async () => {
    for (const text of ['theme: dark\n', '# only a comment\n']) {
      const { personalFile } = await files(text);
      await resetJobSettings(personalFile);
      expect(await readFile(personalFile, 'utf8')).toBe(text);
    }
  });

  it('writes nothing when there is no personal file, and refuses one that is not valid YAML', async () => {
    const missing = await files();
    await resetJobSettings(missing.personalFile);
    await expect(readFile(missing.personalFile, 'utf8')).rejects.toMatchObject({ code: 'ENOENT' });
    const broken = await files('jobs: [unclosed\n');
    await expect(resetJobSettings(broken.personalFile)).rejects.toBeInstanceOf(AiSettingsError);
  });
});
