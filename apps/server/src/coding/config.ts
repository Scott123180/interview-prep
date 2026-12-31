import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type CodingConfig, CodingConfigSchema, DEFAULT_CODING_CONFIG, type Language, LANGUAGE_NAMES, LANGUAGES } from '@interview-prep/shared';
import { parse } from 'yaml';
import { z } from 'zod';

/** The read-only coding settings shipped with the app (data-model.md Config: coding.yaml). */
export const CODING_CONFIG_FILE = fileURLToPath(new URL('../../../../config/coding.yaml', import.meta.url));
/** The pinned images of the languages (data-model.md Config: coding-images.yaml, D-522). */
export const CODING_IMAGES_FILE = fileURLToPath(new URL('../../../../config/coding-images.yaml', import.meta.url));

/** Which image runs each language: TypeScript and JavaScript share Node. */
export const LANGUAGE_IMAGE: Readonly<Record<Language, string>> = { python: 'python', typescript: 'node', javascript: 'node', java: 'java', cpp: 'cpp', go: 'go', ruby: 'ruby' };

export interface RunLimits {
  /** The program's run, from its start marker. */
  timeoutMs: number;
  compileTimeoutMs: number;
  memoryMb: number;
  /** Printed output kept per run; past it the program is stopped. */
  outputBytes: number;
  processes: number;
  cpus: number;
  scratchMb: number;
}

const readText = (file: string) =>
  readFile(file, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  });

function fieldError(file: string, error: z.ZodError): Error {
  const issue = error.issues[0]!;
  return new Error(`${file}: ${issue.path.join('.') || '(file)'}: ${issue.message}`);
}

/** The config file's values; a missing file gives the defaults, an invalid one names the field. */
export async function loadCodingConfig(file = CODING_CONFIG_FILE): Promise<CodingConfig> {
  const text = await readText(file);
  if (text === undefined) return DEFAULT_CODING_CONFIG;
  const parsed = CodingConfigSchema.safeParse(parse(text) ?? {});
  if (parsed.success) return parsed.data;
  throw fieldError(file, parsed.error);
}

export const runLimits = (c: CodingConfig): RunLimits => ({
  timeoutMs: c.timeout_seconds * 1000,
  compileTimeoutMs: c.compile_timeout_seconds * 1000,
  memoryMb: c.memory_mb,
  outputBytes: c.output_kb * 1024,
  processes: c.processes,
  cpus: c.cpus,
  scratchMb: c.scratch_mb,
});

// Images.

const PINNED = /@sha256:[0-9a-f]{64}$/;
const ImageEntrySchema = z
  .object({
    label: z.string().trim().min(1),
    size_mb: z.number().int().min(0),
    pull: z.string().regex(PINNED, 'Pin the image by digest: name@sha256:<64 hex>.').optional(),
    build: z.string().regex(/^[\w.-]+$/, 'Name a file in config/coding-images/.').optional(),
  })
  .refine((e) => (e.pull === undefined) !== (e.build === undefined), 'Give exactly one of pull or build.');
const ImagesFileSchema = z.object({ images: z.record(z.string().regex(/^[a-z][a-z0-9-]*$/), ImageEntrySchema) });

export type ImageSource = { kind: 'pull'; ref: string } | { kind: 'build'; file: string; dir: string; tag: string; base: string };
export interface ImageSpec {
  id: string;
  label: string;
  sizeMb: number;
  languages: Language[];
  source: ImageSource;
}

/** A built image's tag: the hash of its Containerfile and the files it copies, so a changed recipe is "not set up". */
async function buildSource(id: string, dir: string, name: string, at: string): Promise<ImageSource> {
  const file = join(dir, name);
  const text = await readText(file);
  if (text === undefined) throw new Error(`${at}: ${file} does not exist.`);
  const froms = [...text.matchAll(/^FROM\s+(\S+)/gm)].map((m) => m[1]!);
  if (froms.length === 0 || froms.some((f) => !PINNED.test(f))) throw new Error(`${at}: every FROM line in ${name} must pin its image by digest (name@sha256:…).`);
  const hash = createHash('sha256').update(text);
  for (const [, source] of text.matchAll(/^COPY\s+(\S+)\s+\S+/gm)) hash.update((await readText(join(dir, source!))) ?? '');
  return { kind: 'build', file, dir, tag: `localhost/interview-prep-${id}:${hash.digest('hex').slice(0, 12)}`, base: froms[0]! };
}

/** The image catalog; an invalid file, a build file without pinned bases, or a language without an image names the field. */
export async function loadCodingImages(file = CODING_IMAGES_FILE): Promise<ImageSpec[]> {
  const text = await readText(file);
  if (text === undefined) throw new Error(`${file} does not exist: it lists the images coding runs use.`);
  const parsed = ImagesFileSchema.safeParse(parse(text) ?? {});
  if (!parsed.success) throw fieldError(file, parsed.error);
  const dir = join(dirname(file), 'coding-images');
  const images: ImageSpec[] = [];
  for (const [id, entry] of Object.entries(parsed.data.images)) {
    const source: ImageSource = entry.pull ? { kind: 'pull', ref: entry.pull } : await buildSource(id, dir, entry.build!, `${file}: images.${id}.build`);
    images.push({ id, label: entry.label, sizeMb: entry.size_mb, languages: LANGUAGES.filter((l) => LANGUAGE_IMAGE[l] === id), source });
  }
  for (const language of LANGUAGES) {
    if (!images.some((i) => i.id === LANGUAGE_IMAGE[language])) throw new Error(`${file}: images.${LANGUAGE_IMAGE[language]}: missing; ${LANGUAGE_NAMES[language]} runs in it.`);
  }
  return images;
}

/** The reference a run starts: the digest for a pulled image, the tag for a built one. */
export const imageRef = (image: ImageSpec) => (image.source.kind === 'pull' ? image.source.ref : image.source.tag);
