import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { useTempDir } from '../test-helpers.ts';
import { SettingsFileError, yamlSettings } from './yamlSettings.ts';

const tempDir = useTempDir();

type Example = { color: string; size: number; keep: boolean };
const settings = yamlSettings<Example>({
  header: ' Example settings',
  defaults: { color: 'blue', size: 1, keep: false },
  keys: {
    color: { file: 'color', schema: z.string() },
    size: { file: 'size', schema: z.number() },
    keep: { file: 'keep', schema: z.boolean() },
  },
});

async function paths(defaults: string, personal?: string) {
  const dir = await tempDir();
  const files = { defaultsFile: join(dir, 'defaults.yaml'), personalFile: join(dir, 'personal.yaml') };
  await writeFile(files.defaultsFile, defaults);
  if (personal !== undefined) await writeFile(files.personalFile, personal);
  return files;
}

describe('yamlSettings defaults and reset (025)', () => {
  it('reads the defaults as the repo defaults file over the built-in values, ignoring the personal file', async () => {
    const files = await paths('size: 2\n', 'color: red\nsize: 3\n');
    expect(await settings.defaults(files)).toEqual({ color: 'blue', size: 2, keep: false });
  });

  it('reset removes only the named keys and keeps comments and other keys', async () => {
    const files = await paths('', '# mine\n\ncolor: red\nsize: 3\nkeep: true\nother: x\n');
    await settings.reset(files.personalFile, ['color', 'size']);
    const text = await readFile(files.personalFile, 'utf8');
    expect(text).toContain('# mine');
    expect(text).toContain('keep: true');
    expect(text).toContain('other: x');
    expect(text).not.toMatch(/color|size/);
    expect((await settings.load(files)).settings).toEqual({ color: 'blue', size: 1, keep: true });
  });

  it('reset without a personal file writes nothing', async () => {
    const files = await paths('');
    await settings.reset(files.personalFile, ['color']);
    await expect(readFile(files.personalFile, 'utf8')).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('reset leaves an empty or comment-only personal file alone', async () => {
    const files = await paths('', '# only a comment\n');
    await settings.reset(files.personalFile, ['color']);
    expect(await readFile(files.personalFile, 'utf8')).toBe('# only a comment\n');
  });

  it('reset refuses a personal file that is not valid YAML', async () => {
    const files = await paths('', 'color: [red\n');
    await expect(settings.reset(files.personalFile, ['color'])).rejects.toBeInstanceOf(SettingsFileError);
  });
});
