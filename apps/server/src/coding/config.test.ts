import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { CODING_CONFIG_FILE, loadCodingConfig, runLimits } from './config.ts';

const tempDir = useTempDir();

describe('loadCodingConfig', () => {
  it('reads the shipped config/coding.yaml: 60 s silence nudge, 5 s timeout', async () => {
    const config = await loadCodingConfig(CODING_CONFIG_FILE);
    expect(config.silence_nudge_seconds).toBe(60);
    expect(runLimits(config)).toEqual({ timeoutMs: 5000, memoryMb: 256, outputBytes: 64 * 1024 });
  });

  it('uses the defaults when the file is missing', async () => {
    expect((await loadCodingConfig(join(await tempDir(), 'none.yaml'))).timeout_seconds).toBe(5);
  });

  it('names the file and field of an invalid value', async () => {
    const file = join(await tempDir(), 'coding.yaml');
    await writeFile(file, 'silence_nudge_seconds: 2\n');
    await expect(loadCodingConfig(file)).rejects.toThrow(`${file}: silence_nudge_seconds:`);
  });
});
