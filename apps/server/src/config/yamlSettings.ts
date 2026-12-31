import { readFile } from 'node:fs/promises';
import type { ConfigError } from '@interview-prep/shared';
import { Document, isMap, parseDocument } from 'yaml';
import type { z } from 'zod';
import { writeAppConfig } from './appConfig.ts';

/**
 * Settings kept as a read-only repo defaults file plus a personal file next to the app config,
 * overriding it key by key (D-063, D-247, D-267). Shared by speech to text and voices.
 */

export interface SettingsFiles {
  defaultsFile: string;
  personalFile: string;
}

/** A save the app refuses because the personal file cannot be read safely. */
export class SettingsFileError extends Error {}

type Keys<T> = { [K in keyof T]: { file: string; schema: z.ZodType<T[K]> } };

const readText = (file: string) => readFile(file, 'utf8').catch((error: NodeJS.ErrnoException) => (error.code === 'ENOENT' ? undefined : Promise.reject(error)));

/** The file's top-level map; a YAML error is reported (file and field) and reads as empty. */
export async function readYamlMap(file: string, errors: ConfigError[]): Promise<Record<string, unknown>> {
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

function overlay<T extends object>(keys: Keys<T>, file: string, raw: Record<string, unknown>, base: T, errors: ConfigError[]): T {
  const next: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, { file: name, schema }] of Object.entries(keys) as Array<[string, { file: string; schema: z.ZodType }]>) {
    if (raw[name] === undefined) continue;
    const parsed = schema.safeParse(raw[name]);
    if (parsed.success) next[key] = parsed.data;
    else errors.push({ file, field: name, message: parsed.error.issues[0]?.message ?? 'Invalid value.' });
  }
  return next as T;
}

async function personalDocument(file: string, header: string): Promise<Document> {
  const text = await readText(file);
  if (text === undefined) {
    const document = new Document({});
    document.commentBefore = header;
    return document;
  }
  const document = parseDocument(text);
  if (document.errors.length > 0) throw new SettingsFileError(`Fix or delete ${file} first. Not valid YAML: ${document.errors[0]!.message}`);
  if (document.contents !== null && !isMap(document.contents)) throw new SettingsFileError(`Fix or delete ${file} first: it must be a list of settings (key: value).`);
  return document;
}

export function yamlSettings<T extends object>(options: { keys: Keys<T>; defaults: T; header: string }) {
  const { keys } = options;
  return {
    /** What Restore defaults returns to: the repo defaults file over the built-in values (025). */
    async defaults(files: SettingsFiles): Promise<T> {
      return overlay(keys, files.defaultsFile, await readYamlMap(files.defaultsFile, []), options.defaults, []);
    },
    /** Remove the given keys from the personal file, keeping its comments and other keys (025). */
    async reset(file: string, names: ReadonlyArray<keyof T & string>): Promise<void> {
      if ((await readText(file)) === undefined) return;
      const document = await personalDocument(file, options.header);
      // An empty or comment-only file has no keys to remove.
      if (!isMap(document.contents)) return;
      for (const key of names) document.delete(keys[key].file);
      await writeAppConfig(file, document);
    },
    async load(files: SettingsFiles): Promise<{ settings: T; errors: ConfigError[] }> {
      const errors: ConfigError[] = [];
      const defaults = overlay(keys, files.defaultsFile, await readYamlMap(files.defaultsFile, errors), options.defaults, errors);
      return { settings: overlay(keys, files.personalFile, await readYamlMap(files.personalFile, errors), defaults, errors), errors };
    },
    /** Write only the given keys, keeping the file's comments and any other keys. */
    async save(file: string, patch: Partial<T>): Promise<void> {
      const document = await personalDocument(file, options.header);
      for (const [key, { file: name }] of Object.entries(keys) as Array<[keyof T & string, { file: string }]>) {
        if (patch[key] !== undefined) document.set(name, patch[key]);
      }
      await writeAppConfig(file, document);
    },
  };
}
