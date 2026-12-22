import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DEFAULT_FILLERS, DEFAULT_STT_SETTINGS } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { FILLERS_FILE, loadFillers, loadSttSettings, personalSttFile, saveSttSettings, STT_DEFAULTS_FILE, SttSettingsError } from './settings.ts';

const tempDir = useTempDir();

async function files(personal?: string) {
  const dir = await tempDir();
  const personalFile = join(dir, 'stt.yaml');
  if (personal !== undefined) await writeFile(personalFile, personal);
  return { defaultsFile: STT_DEFAULTS_FILE, personalFile };
}

describe('speech settings files', () => {
  it('sits next to the app config file', () => {
    expect(personalSttFile('/home/me/.config/interview-prep/config.yaml')).toBe('/home/me/.config/interview-prep/stt.yaml');
  });

  it('reads the repository defaults, which match the documented defaults', async () => {
    expect(await loadSttSettings(await files())).toEqual({ settings: DEFAULT_STT_SETTINGS, errors: [] });
  });

  it('overrides key by key from the personal file', async () => {
    const { settings } = await loadSttSettings(await files('model: base\nkeep_audio: true\n'));
    expect(settings).toEqual({ ...DEFAULT_STT_SETTINGS, model: 'base', keepAudio: true });
  });

  it('reports an invalid key with file and field and keeps the default', async () => {
    const paths = await files('model: huge\ndevice: cpu\n');
    const { settings, errors } = await loadSttSettings(paths);
    expect(settings).toEqual({ ...DEFAULT_STT_SETTINGS, device: 'cpu' });
    expect(errors).toEqual([expect.objectContaining({ file: paths.personalFile, field: 'model' })]);
  });

  it('reports a personal file that is not valid YAML', async () => {
    const paths = await files('model: [unclosed\n');
    const { settings, errors } = await loadSttSettings(paths);
    expect(settings).toEqual(DEFAULT_STT_SETTINGS);
    expect(errors[0]).toMatchObject({ file: paths.personalFile, field: '(file)' });
  });

  it('saves snake_case keys and keeps comments and other keys', async () => {
    const paths = await files('# mine\nextra: 1\nmodel: tiny\n');
    await saveSttSettings(paths.personalFile, { ...DEFAULT_STT_SETTINGS, model: 'medium', startAtLaunch: true });
    const text = await readFile(paths.personalFile, 'utf8');
    expect(text).toContain('# mine');
    expect(text).toContain('extra: 1');
    expect(text).toContain('model: medium');
    expect(text).toContain('start_at_launch: true');
    expect((await loadSttSettings(paths)).settings).toMatchObject({ model: 'medium', startAtLaunch: true });
  });

  it('refuses to save over a personal file that is not valid YAML', async () => {
    const paths = await files('model: [unclosed\n');
    await expect(saveSttSettings(paths.personalFile, DEFAULT_STT_SETTINGS)).rejects.toBeInstanceOf(SttSettingsError);
  });
});

describe('fillers file', () => {
  it('reads the repository list, which matches the documented defaults', async () => {
    expect(await loadFillers(FILLERS_FILE)).toEqual({ fillers: DEFAULT_FILLERS, errors: [] });
  });

  it('uses the defaults and names the file and field when the list is invalid', async () => {
    const file = join(await tempDir(), 'fillers.yaml');
    await writeFile(file, 'fillers: [Um!]\n');
    const { fillers, errors } = await loadFillers(file);
    expect(fillers).toEqual(DEFAULT_FILLERS);
    expect(errors[0]).toMatchObject({ file, field: 'fillers.0' });
  });
});
