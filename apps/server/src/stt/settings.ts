import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type ConfigError, DEFAULT_FILLERS, DEFAULT_STT_SETTINGS, FillersFileSchema, SttDeviceSchema, SttModelSchema, type SttSettings } from '@interview-prep/shared';
import { Document, isMap, parseDocument } from 'yaml';
import { z } from 'zod';
import { writeAppConfig } from '../config/appConfig.ts';

/** Speech settings: repo defaults, then the personal file key by key (D-247). */

export const STT_DEFAULTS_FILE = fileURLToPath(new URL('../../../../config/stt.yaml', import.meta.url));
export const FILLERS_FILE = fileURLToPath(new URL('../../../../config/fillers.yaml', import.meta.url));

const HEADER = ' Interview Prep speech-to-text settings. Edited by Settings; safe to edit by hand.\n Overrides config/stt.yaml in the app folder, key by key.';

const KEYS = {
  model: { file: 'model', schema: SttModelSchema },
  device: { file: 'device', schema: SttDeviceSchema },
  startAtLaunch: { file: 'start_at_launch', schema: z.boolean() },
  keepAudio: { file: 'keep_audio', schema: z.boolean() },
} as const;

export interface SttSettingsFiles {
  defaultsFile: string;
  personalFile: string;
}

/** A save the app refuses because the personal file cannot be read safely. */
export class SttSettingsError extends Error {}

export const personalSttFile = (configFile: string) => join(dirname(configFile), 'stt.yaml');

const readText = (file: string) => readFile(file, 'utf8').catch((error: NodeJS.ErrnoException) => (error.code === 'ENOENT' ? undefined : Promise.reject(error)));

async function readMap(file: string, errors: ConfigError[]): Promise<Record<string, unknown>> {
  const text = await readText(file);
  if (text === undefined) return {};
  const document = parseDocument(text);
  if (document.errors.length > 0) {
    errors.push({ file, field: '(file)', message: `Not valid YAML: ${document.errors[0]!.message}` });
    return {};
  }
  const data: unknown = document.toJS();
  return data !== null && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
}

function overlay(file: string, raw: Record<string, unknown>, base: SttSettings, errors: ConfigError[]): SttSettings {
  const next: Record<string, unknown> = { ...base };
  for (const [key, { file: name, schema }] of Object.entries(KEYS)) {
    if (raw[name] === undefined) continue;
    const parsed = schema.safeParse(raw[name]);
    if (parsed.success) next[key] = parsed.data;
    else errors.push({ file, field: name, message: parsed.error.issues[0]?.message ?? 'Invalid value.' });
  }
  return next as SttSettings;
}

export async function loadSttSettings(files: SttSettingsFiles): Promise<{ settings: SttSettings; errors: ConfigError[] }> {
  const errors: ConfigError[] = [];
  const defaults = overlay(files.defaultsFile, await readMap(files.defaultsFile, errors), DEFAULT_STT_SETTINGS, errors);
  const settings = overlay(files.personalFile, await readMap(files.personalFile, errors), defaults, errors);
  return { settings, errors };
}

async function personalDocument(file: string): Promise<Document> {
  const text = await readText(file);
  if (text === undefined) {
    const document = new Document({});
    document.commentBefore = HEADER;
    return document;
  }
  const document = parseDocument(text);
  if (document.errors.length > 0) throw new SttSettingsError(`Fix or delete ${file} first. Not valid YAML: ${document.errors[0]!.message}`);
  if (document.contents !== null && !isMap(document.contents)) throw new SttSettingsError(`Fix or delete ${file} first: it must be a list of settings (key: value).`);
  return document;
}

export async function saveSttSettings(file: string, settings: SttSettings): Promise<void> {
  const document = await personalDocument(file);
  for (const [key, { file: name }] of Object.entries(KEYS)) document.set(name, settings[key as keyof SttSettings]);
  await writeAppConfig(file, document);
}

export async function loadFillers(file: string): Promise<{ fillers: readonly string[]; errors: ConfigError[] }> {
  const errors: ConfigError[] = [];
  const raw = await readMap(file, errors);
  if (errors.length > 0) return { fillers: DEFAULT_FILLERS, errors };
  const parsed = FillersFileSchema.safeParse(raw);
  if (parsed.success) return { fillers: parsed.data.fillers, errors };
  const issue = parsed.error.issues[0]!;
  return { fillers: DEFAULT_FILLERS, errors: [{ file, field: issue.path.join('.') || '(file)', message: issue.message }] };
}
