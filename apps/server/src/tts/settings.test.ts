import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DEFAULT_TTS_SETTINGS } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { expandHome, loadTtsSettings, personalTtsFile, saveTtsSettings, TTS_DEFAULTS_FILE } from './settings.ts';

const tempDir = useTempDir();

async function files(personal?: string) {
  const personalFile = join(await tempDir(), 'tts.yaml');
  if (personal !== undefined) await writeFile(personalFile, personal);
  return { defaultsFile: TTS_DEFAULTS_FILE, personalFile };
}

describe('voice settings files', () => {
  it('sits next to the app config file', () => {
    expect(personalTtsFile('/home/me/.config/interview-prep/config.yaml')).toBe('/home/me/.config/interview-prep/tts.yaml');
  });

  it('reads the repository defaults, which match the documented defaults', async () => {
    expect(await loadTtsSettings(await files())).toEqual({ settings: DEFAULT_TTS_SETTINGS, errors: [] });
  });

  it('overrides key by key and reports an invalid key with its file and field', async () => {
    const paths = await files('coach_voice: en_US-amy-medium\nspeed: 5\n');
    const { settings, errors } = await loadTtsSettings(paths);
    expect(settings).toEqual({ ...DEFAULT_TTS_SETTINGS, coachVoice: 'en_US-amy-medium' });
    expect(errors).toEqual([expect.objectContaining({ file: paths.personalFile, field: 'speed' })]);
  });

  it('saves only the keys of a patch and keeps comments and other keys', async () => {
    const paths = await files('# mine\ncoach_voice: en_US-amy-medium\n');
    await saveTtsSettings(paths.personalFile, { speed: 1.2 });
    const text = await readFile(paths.personalFile, 'utf8');
    expect(text).toContain('# mine');
    expect(text).toContain('coach_voice: en_US-amy-medium');
    expect(text).toContain('speed: 1.2');
    expect(text).not.toContain('interviewer_voice');
  });

  it('expands ~ in the voices folder', () => {
    expect(expandHome('~/.local/share/piper-voices', '/home/me')).toBe('/home/me/.local/share/piper-voices');
    expect(expandHome('/srv/voices', '/home/me')).toBe('/srv/voices');
  });
});
