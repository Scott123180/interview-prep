import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AI_JOBS,
  type AiJob,
  type ConfigError,
  DEFAULT_JOB_SETTINGS,
  EffortSchema,
  type JobSetting,
  jobSettingProblem,
  MODEL_PATTERN,
  ProviderIdSchema,
} from '@interview-prep/shared';
import { Document, isMap, isScalar, parseDocument } from 'yaml';
import { z } from 'zod';
import { writeAppConfig } from '../config/appConfig.ts';

/** The repository's documented defaults (read only, D-063). */
export const DEFAULTS_FILE = fileURLToPath(new URL('../../../../config/ai.yaml', import.meta.url));

const HEADER = ' Interview Prep AI settings. Edited by Settings; safe to edit by hand.\n Overrides config/ai.yaml in the app folder, job by job.';

const FIELD_SCHEMAS = {
  provider: ProviderIdSchema,
  model: z.string().regex(MODEL_PATTERN, 'Use a model id of letters, digits, dots, colons and hyphens.'),
  effort: EffortSchema,
} as const;

export interface AiSettingsFiles {
  defaultsFile: string;
  personalFile: string;
}

export interface LoadedAiSettings {
  jobs: Record<AiJob, JobSetting>;
  /** The repo defaults over the built-in ones: what Restore defaults returns to (025). */
  defaults: Record<AiJob, JobSetting>;
  errors: ConfigError[];
}

/** A save the app refuses (the personal file cannot be read safely). */
export class AiSettingsError extends Error {}

/** The personal AI settings file: `ai.yaml` next to the app config file. */
export function personalAiFile(configFile: string): string {
  return join(dirname(configFile), 'ai.yaml');
}

async function readText(file: string): Promise<string | undefined> {
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

type Overlay = { jobs: Record<AiJob, JobSetting>; errors: ConfigError[] };

/** One job's overrides, field by field; invalid fields and cross-field problems are reported and ignored. */
function overlayJob(file: string, job: AiJob, raw: unknown, base: JobSetting, errors: ConfigError[]): JobSetting {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    errors.push({ file, field: `jobs.${job}`, message: 'Expected provider, model and effort.' });
    return base;
  }
  const merged: Record<string, unknown> = { ...base };
  for (const field of ['provider', 'model', 'effort'] as const) {
    const value = (raw as Record<string, unknown>)[field];
    if (value === undefined) continue;
    const parsed = FIELD_SCHEMAS[field].safeParse(value);
    if (parsed.success) merged[field] = parsed.data;
    else errors.push({ file, field: `jobs.${job}.${field}`, message: parsed.error.issues[0]?.message ?? 'Invalid value.' });
  }
  const setting = merged as JobSetting;
  const problem = jobSettingProblem(job, setting);
  if (!problem) return setting;
  errors.push({ file, field: `jobs.${job}.${problem.field}`, message: problem.message });
  return base;
}

/** Overlay one file on `base`; never throws for bad content. */
async function overlayFile(file: string, base: Record<AiJob, JobSetting>, required: boolean): Promise<Overlay> {
  const text = await readText(file);
  if (text === undefined) {
    return { jobs: base, errors: required ? [{ file, field: '(file)', message: 'The file is missing; built-in defaults are used.' }] : [] };
  }
  const document = parseDocument(text);
  if (document.errors.length > 0) return { jobs: base, errors: [{ file, field: '(file)', message: `Not valid YAML: ${document.errors[0]!.message}` }] };
  const jobs = (document.toJS() as { jobs?: unknown } | null)?.jobs;
  if (jobs === undefined || jobs === null) return { jobs: base, errors: [] };
  if (typeof jobs !== 'object' || Array.isArray(jobs)) return { jobs: base, errors: [{ file, field: 'jobs', message: 'Expected one entry per job.' }] };
  const errors: ConfigError[] = [];
  const result = { ...base };
  for (const job of AI_JOBS) {
    const raw = (jobs as Record<string, unknown>)[job];
    if (raw !== undefined) result[job] = overlayJob(file, job, raw, base[job], errors);
  }
  return { jobs: result, errors };
}

/** Effective settings: built-in defaults, then config/ai.yaml, then the personal file (spec FR-011–FR-013). */
export async function loadAiSettings({ defaultsFile, personalFile }: AiSettingsFiles): Promise<LoadedAiSettings> {
  const defaults = await overlayFile(defaultsFile, DEFAULT_JOB_SETTINGS, true);
  const personal = await overlayFile(personalFile, defaults.jobs, false);
  return { jobs: personal.jobs, defaults: defaults.jobs, errors: [...defaults.errors, ...personal.errors] };
}

async function personalDocument(file: string): Promise<Document> {
  const text = await readText(file);
  if (text === undefined) {
    const document = new Document({});
    document.commentBefore = HEADER;
    return document;
  }
  const document = parseDocument(text);
  if (document.errors.length > 0) throw new AiSettingsError(`Fix or delete ${file} first. Not valid YAML: ${document.errors[0]!.message}`);
  if (document.contents !== null && !isMap(document.contents)) throw new AiSettingsError(`Fix or delete ${file} first: it must be a list of settings (key: value).`);
  const jobs = document.get('jobs', true);
  // `jobs:` with nothing under it reads as no overrides; replace it with an empty map so a save can add to it.
  if (isScalar(jobs) && jobs.value === null) {
    document.set('jobs', document.createNode({}));
    return document;
  }
  if (jobs !== undefined && jobs !== null && !isMap(jobs)) throw new AiSettingsError(`Fix or delete ${file} first: "jobs" must list one entry per job.`);
  return document;
}

/** Save one job's setting to the personal file, keeping comments and everything else (spec FR-012). */
export async function saveJobSetting(file: string, job: AiJob, setting: JobSetting): Promise<void> {
  const document = await personalDocument(file);
  const node = document.createNode({ provider: setting.provider, model: setting.model, effort: setting.effort }, { flow: true });
  document.setIn(['jobs', job], node);
  await writeAppConfig(file, document);
}

/** Remove every job override from the personal file, keeping comments and other keys (025 Restore defaults). */
export async function resetJobSettings(file: string): Promise<void> {
  if ((await readText(file)) === undefined) return;
  const document = await personalDocument(file);
  // An empty file, or one with no `jobs`, has no overrides to remove.
  const jobs = document.get('jobs', true);
  if (!isMap(jobs)) return;
  for (const job of AI_JOBS) jobs.delete(job);
  await writeAppConfig(file, document);
}
