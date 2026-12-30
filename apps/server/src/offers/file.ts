import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ENTITY_ID_PATTERN, type FileIssue, type OfferFile, OfferFileSchema, offerSlug, orderedPriorities, PRIORITIES_FILE, type Priority, PrioritiesFileSchema } from '@interview-prep/shared';
import { parseDocument, stringify } from 'yaml';
import type { z } from 'zod';
import type { ContentLibrary } from '../content/index.ts';
import { BankError, removeFile, writableLibrary, writeFileAtomic } from '../questionBank/index.ts';

/** `offers/<role-slug>.yaml` and `offers/priorities.yaml` (specs/024-offers/contracts/files.md). */

export const OFFERS_FOLDER = 'offers';
const WHOLE_FILE = '(file)';
const OFFER_HEADER = '# An offer (024): the terms for one role. Edit by hand or on the Offers screen.\n';
const PRIORITIES_HEADER = '# What matters to you (024): the coach weighs offers against these.\n';

type Read<T> = { ok: true; value: T } | { ok: false; issue: FileIssue };

function readYaml<S extends z.ZodType>(text: string, file: string, schema: S): Read<z.output<S>> {
  const document = parseDocument(text);
  if (document.errors.length > 0) return { ok: false, issue: { file, field: WHOLE_FILE, message: `Not valid YAML: ${document.errors[0]!.message}` } };
  const parsed = schema.safeParse(document.toJS() ?? {});
  if (parsed.success) return { ok: true, value: parsed.data };
  const issue = parsed.error.issues[0]!;
  return { ok: false, issue: { file, field: issue.path.map(String).join('.') || WHOLE_FILE, message: issue.message } };
}

export type OfferRead = { ok: true; offer: OfferFile } | { ok: false; issue: FileIssue };

/** One offer file's text checked with the schema; problems name the file and the dotted field. */
export function readOfferText(text: string, file: string): OfferRead {
  const read = readYaml(text, file, OfferFileSchema);
  return read.ok ? { ok: true, offer: read.value } : read;
}

/** Known fields in schema order; absent ones are left out. */
export const renderOffer = (offer: OfferFile) => OFFER_HEADER + stringify(OfferFileSchema.parse(offer), { lineWidth: 0 });

export interface ListedOffer {
  offer: OfferFile;
  file: string;
  text: string;
}

/** The offers folder of the library: list, read, write and remove offers; read and write the priorities. */
export function createOfferFiles(content: Pick<ContentLibrary, 'roots'>) {
  const folderNow = () => {
    const libraryDir = content.roots().libraryDir;
    return libraryDir === undefined ? undefined : join(libraryDir, OFFERS_FOLDER);
  };
  const writableFolder = async () => join(await writableLibrary(content.roots()), OFFERS_FOLDER);
  /** Only a role slug names a file: anything else (`../x`) would reach outside `offers/`. */
  const fileOf = (dir: string, role: string) => {
    if (!ENTITY_ID_PATTERN.test(role)) throw new BankError('not_found', `There is no role "${role}" in your library.`, 404);
    return join(dir, `${offerSlug(role)}.yaml`);
  };

  async function list(): Promise<{ offers: ListedOffer[]; issues: FileIssue[] }> {
    const dir = folderNow();
    const names = dir === undefined ? [] : (await readdir(dir).catch(() => [] as string[])).filter((n) => n.endsWith('.yaml') && n !== `${PRIORITIES_FILE}.yaml` && !n.startsWith('.')).sort();
    const offers: ListedOffer[] = [];
    const issues: FileIssue[] = [];
    for (const name of names) {
      const file = join(dir!, name);
      const text = await readFile(file, 'utf8').catch(() => undefined);
      if (text === undefined) continue;
      const read = readOfferText(text, file);
      if (!read.ok) issues.push(read.issue);
      else if (name !== `${offerSlug(read.offer.role)}.yaml`) issues.push({ file, field: 'role', message: `The role must match the file name: name the file ${offerSlug(read.offer.role)}.yaml.` });
      else offers.push({ offer: read.offer, file, text });
    }
    return { offers, issues };
  }

  /** The role's offer file, read and checked; undefined when there is none. */
  async function read(role: string): Promise<(ListedOffer & { ok: true }) | { ok: false; issue: FileIssue; file: string; text: string } | undefined> {
    const dir = folderNow();
    if (dir === undefined) return undefined;
    const file = fileOf(dir, role);
    const text = await readFile(file, 'utf8').catch(() => undefined);
    if (text === undefined) return undefined;
    const parsed = readOfferText(text, file);
    return parsed.ok ? { ok: true, offer: parsed.offer, file, text } : { ok: false, issue: parsed.issue, file, text };
  }

  async function priorities(): Promise<{ priorities: Priority[]; issue: FileIssue | null }> {
    const dir = folderNow();
    const file = dir === undefined ? '' : join(dir, `${PRIORITIES_FILE}.yaml`);
    const text = dir === undefined ? undefined : await readFile(file, 'utf8').catch(() => undefined);
    if (text === undefined) return { priorities: [], issue: null };
    const parsed = readYaml(text, file, PrioritiesFileSchema);
    return parsed.ok ? { priorities: orderedPriorities(parsed.value.priorities), issue: null } : { priorities: [], issue: parsed.issue };
  }

  return {
    list,
    read,
    priorities,
    /** The file an offer for `role` lives in (it may not exist). */
    fileFor: async (role: string) => fileOf(await writableFolder(), role),
    write: async (offer: OfferFile) => writeFileAtomic(fileOf(await writableFolder(), offer.role), renderOffer(offer)),
    /** Put back an earlier file's exact text (inbox Undo, SC-005). */
    writeText: async (role: string, text: string) => writeFileAtomic(fileOf(await writableFolder(), role), text),
    remove: async (role: string) => removeFile(fileOf(await writableFolder(), role)),
    writePriorities: async (list: readonly Priority[], updated: string) =>
      writeFileAtomic(join(await writableFolder(), `${PRIORITIES_FILE}.yaml`), PRIORITIES_HEADER + stringify({ priorities: orderedPriorities(list), updated }, { lineWidth: 0 })),
  };
}

export type OfferFiles = ReturnType<typeof createOfferFiles>;
