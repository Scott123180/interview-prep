import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { currentLibraryDir } from './currentLibrary.ts';

const tempDir = useTempDir();

describe('currentLibraryDir', () => {
  it('resolves the saved library path, expanding ~', async () => {
    const dir = await tempDir();
    const configFile = join(dir, 'config.yaml');
    await writeFile(configFile, 'library: ~/Prep\n');

    expect(await currentLibraryDir({ INTERVIEW_PREP_CONFIG: configFile }, '/home/me')).toBe('/home/me/Prep');
  });

  it('uses ~/InterviewPrep when nothing is saved or the config is invalid', async () => {
    const dir = await tempDir();
    await mkdir(join(dir, 'cfg'));
    await writeFile(join(dir, 'cfg', 'bad.yaml'), 'library: [x\n');

    expect(await currentLibraryDir({ INTERVIEW_PREP_CONFIG: join(dir, 'missing.yaml') }, '/home/me')).toBe('/home/me/InterviewPrep');
    expect(await currentLibraryDir({ INTERVIEW_PREP_CONFIG: join(dir, 'cfg', 'bad.yaml') }, '/home/me')).toBe('/home/me/InterviewPrep');
  });
});
