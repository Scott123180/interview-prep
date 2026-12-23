import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { type CodingConfig, CodingConfigSchema, DEFAULT_CODING_CONFIG } from '@interview-prep/shared';
import { parse } from 'yaml';
import type { RunLimits } from './runner.ts';

/** The read-only coding settings shipped with the app (data-model.md CodingConfig). */
export const CODING_CONFIG_FILE = fileURLToPath(new URL('../../../../config/coding.yaml', import.meta.url));

/** The config file's values; a missing file gives the defaults, an invalid one names the field. */
export async function loadCodingConfig(file = CODING_CONFIG_FILE): Promise<CodingConfig> {
  const text = await readFile(file, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  });
  if (text === undefined) return DEFAULT_CODING_CONFIG;
  const parsed = CodingConfigSchema.safeParse(parse(text) ?? {});
  if (parsed.success) return parsed.data;
  const issue = parsed.error.issues[0]!;
  throw new Error(`${file}: ${issue.path.join('.') || '(file)'}: ${issue.message}`);
}

export const runLimits = (c: CodingConfig): RunLimits => ({ timeoutMs: c.timeout_seconds * 1000, memoryMb: c.memory_mb, outputBytes: c.output_kb * 1024 });
