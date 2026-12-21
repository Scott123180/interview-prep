import { randomUUID } from 'node:crypto';
import { mkdir, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { ConfigError } from '@interview-prep/shared';
import { Document, parseDocument } from 'yaml';
import { z } from 'zod';
import type { AppEnv } from '../app.ts';
import { checkLibraryPath } from '../library/libraryPath.ts';

/** App settings file (specs/001-app-shell/data-model.md, AppConfig). Unknown keys are kept for later features. */
const AppConfigSchema = z.looseObject({ library: z.string().optional() });

const HEADER = ' Interview Prep app settings. Edited by Settings; safe to edit by hand.';

export interface LoadedAppConfig {
  file: string;
  /** The saved library path, when present and valid. */
  library: string | undefined;
  /** Problem with the file, naming the file and field. */
  error: ConfigError | undefined;
  /** The parsed YAML document; undefined when the file is missing or cannot be parsed. */
  document: Document | undefined;
}

/** INTERVIEW_PREP_CONFIG, else $XDG_CONFIG_HOME/interview-prep/config.yaml, else ~/.config/interview-prep/config.yaml. */
export function resolveConfigPath(env: AppEnv, homeDir: string): string {
  if (env.INTERVIEW_PREP_CONFIG) return env.INTERVIEW_PREP_CONFIG;
  return join(env.XDG_CONFIG_HOME || join(homeDir, '.config'), 'interview-prep', 'config.yaml');
}

async function readText(file: string): Promise<string | undefined> {
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

function fileError(file: string, message: string): LoadedAppConfig {
  return { file, library: undefined, document: undefined, error: { file, field: '(file)', message } };
}

/** Read and validate the config. Never throws for bad content; it reports an error instead. */
export async function readAppConfig(file: string): Promise<LoadedAppConfig> {
  const text = await readText(file);
  if (text === undefined) return { file, library: undefined, error: undefined, document: undefined };
  const document = parseDocument(text);
  if (document.errors.length > 0) return fileError(file, `Not valid YAML: ${document.errors[0]!.message}`);
  const parsed = AppConfigSchema.safeParse(document.toJS() ?? {});
  if (parsed.success) {
    const library = parsed.data.library;
    const invalid = library === undefined ? null : checkLibraryPath(library);
    if (invalid) return { file, library: undefined, document, error: { file, field: 'library', message: invalid.message } };
    return { file, library, error: undefined, document };
  }
  const issue = parsed.error.issues[0]!;
  if (issue.path.length === 0) return fileError(file, 'Expected a list of settings (key: value).');
  return { file, library: undefined, document, error: { file, field: issue.path.join('.'), message: issue.message } };
}

/** A copy of the document with `library` set; starts a new document when there is none. */
export function setLibrary(document: Document | undefined, library: string): Document {
  const next = document?.clone() ?? new Document({});
  if (!document) next.commentBefore = HEADER;
  next.set('library', library);
  return next;
}

/** The real file behind a symlink (so a dotfile manager's link is kept); the path itself when it does not exist yet. */
async function realTarget(file: string): Promise<string> {
  try {
    return await realpath(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return file;
    throw error;
  }
}

/** Write atomically: a temporary file in the same folder as the real file, then rename. */
export async function writeAppConfig(configFile: string, document: Document): Promise<void> {
  await mkdir(dirname(configFile), { recursive: true });
  const file = await realTarget(configFile);
  const temp = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(temp, String(document));
    await rename(temp, file);
  } finally {
    await rm(temp, { force: true });
  }
}
