import { appendFile, mkdir, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ENTITY_ID_PATTERN, type Role, type RoleDetail, type RoleInput, type RoleList, type Stage } from '@interview-prep/shared';
import { type AiRuntime, isAiFailure } from '../ai/index.ts';
import type { ContentLibrary } from '../content/index.ts';
import { BankError, serialized, writableLibrary, writeFileAtomic } from '../questionBank/index.ts';
import { createCalibration } from './calibration.ts';
import { type Change, isStale, newRole, withConfirmed, withEdit, withSuggestion } from './levels.ts';
import { ROLE_FILE, readRoleText, renderRoleFile, TIMELINE_FILE } from './roleFile.ts';
import { createRoleIndex, rolesRoot } from './roleIndex.ts';
import { roleSlug } from './slug.ts';
import { localDay, nextDate, toSummary, trackOf } from './summary.ts';
import { eventLine, readTimelineText } from './timelineFile.ts';

export interface RoleServiceOptions {
  content: ContentLibrary;
  ai: AiRuntime;
  /** Clock for timestamps and "next date"; tests inject a fixed one. */
  now?: () => number;
}

interface Loaded {
  folder: string;
  role: Role;
}

const notFound = (slug: string) => new BankError('not_found', `There is no role "${slug}" in your library.`, 404);
const readOrNone = (file: string) =>
  readFile(file, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return undefined;
    throw error;
  });

function aiFailed(error: unknown): unknown {
  if (!isAiFailure(error)) return error;
  console.warn(`Level calibration failed (${error.source}, ${error.kind}): ${error.detail}`);
  return new BankError('ai_failed', error.userMessage, 502);
}

/** Roles: the board, the role page and every write to role files (contracts/api.md). */
export function createRoleService(options: RoleServiceOptions) {
  const { content, ai } = options;
  const now = options.now ?? Date.now;
  const index = createRoleIndex({ libraryDir: () => content.roots().libraryDir });
  const calibration = createCalibration(ai);
  const queue = serialized();
  const iso = () => new Date(now()).toISOString();

  function folderOf(slug: string): string {
    const libraryDir = content.roots().libraryDir;
    if (libraryDir === undefined || !ENTITY_ID_PATTERN.test(slug)) throw notFound(slug);
    return join(rolesRoot(libraryDir), slug);
  }

  /** The role as it is on disk now (not the index), so hand edits are kept (FR-005). */
  async function load(slug: string): Promise<Loaded> {
    const folder = folderOf(slug);
    const file = join(folder, ROLE_FILE);
    const text = await readOrNone(file);
    if (text === undefined) throw notFound(slug);
    const read = readRoleText(text, file, slug);
    if (!read.ok) throw new BankError('config_invalid', `Fix ${read.issue.file} first: ${read.issue.field}: ${read.issue.message}`, 409);
    return { folder, role: read.role };
  }

  async function detail({ folder, role }: Loaded): Promise<RoleDetail> {
    const timelineFile = join(folder, TIMELINE_FILE);
    const timeline = readTimelineText((await readOrNone(timelineFile)) ?? '', timelineFile);
    const track = trackOf(content.scale(), role.track);
    const setting = await calibration.setting();
    const next = nextDate(role, localDay(now()));
    return { role, file: join(folder, ROLE_FILE), timeline: timeline.events, timelineIssues: timeline.issues, track, next, stale: isStale(role), calibration: setting };
  }

  async function save(folder: string, change: Change, at: string): Promise<Loaded> {
    const role = { ...change.role, updated: at };
    await writableLibrary(content.roots());
    await writeFileAtomic(join(folder, ROLE_FILE), renderRoleFile(role));
    if (change.events.length > 0) {
      const timelineFile = join(folder, TIMELINE_FILE);
      // A hand edit may leave the last line without a newline; appending to it would merge two events.
      const existing = (await readOrNone(timelineFile)) ?? '';
      const lead = existing === '' || existing.endsWith('\n') ? '' : '\n';
      await appendFile(timelineFile, lead + change.events.map(eventLine).join(''), 'utf8');
    }
    return { folder, role };
  }

  /** Read, change and write one role, one change at a time; `null` from `apply` writes nothing. */
  function change(slug: string, apply: (role: Role, at: string) => Change | null): Promise<RoleDetail> {
    return queue(async () => {
      const loaded = await load(slug);
      const at = iso();
      const result = apply(loaded.role, at);
      return detail(result ? await save(loaded.folder, result, at) : loaded);
    });
  }

  async function list(): Promise<RoleList> {
    const scale = content.scale();
    const today = localDay(now());
    const indexed = await index.load();
    const roles = indexed.flatMap((r) => (r.read.ok ? [toSummary(r.read.role, scale, today)] : []));
    const issues = indexed.flatMap((r) => (r.read.ok ? [] : [r.read.issue]));
    return { roles, issues, library: content.roots().libraryDir !== undefined };
  }

  function create(input: RoleInput, options: { via?: string } = {}): Promise<RoleDetail> {
    return queue(async () => {
      const root = rolesRoot(await writableLibrary(content.roots()));
      const taken = new Set(await readdir(root).catch(() => [] as string[]));
      const slug = roleSlug(input.company, input.title, (s) => taken.has(s));
      const folder = join(root, slug);
      await mkdir(folder, { recursive: true });
      const at = iso();
      const created = newRole(slug, input, at);
      const events = options.via ? created.events.map((e) => ({ ...e, via: options.via })) : created.events;
      return detail(await save(folder, { role: created.role, events }, at));
    });
  }

  function confirmLevel(slug: string, levelId: string): Promise<RoleDetail> {
    return change(slug, (role, at) => {
      const track = trackOf(content.scale(), role.track);
      if (!track.levels.some((l) => l.id === levelId)) {
        const message = `Pick a level of the ${track.name} track: ${track.levels.map((l) => l.name).join(', ')}.`;
        throw new BankError('validation_failed', message, 422, [{ field: 'level', message }]);
      }
      return withConfirmed(role, levelId, at);
    });
  }

  /** One calibration call outside the write queue, then the suggestion is stored (FR-016–FR-020). */
  async function suggestLevel(slug: string): Promise<RoleDetail> {
    const { role } = await load(slug);
    const answer = await calibration.suggest(role, trackOf(content.scale(), role.track)).catch((error: unknown) => {
      throw aiFailed(error);
    });
    return change(slug, (current, at) => {
      if (current.track !== role.track) throw new BankError('invalid_request', "The role's track changed while its level was being suggested. Try again.", 409);
      return withSuggestion(current, answer, at, role.levelName);
    });
  }

  return {
    list,
    get: async (slug: string) => detail(await load(slug)),
    create,
    update: (slug: string, input: RoleInput) => change(slug, (role, at) => withEdit(role, input, at)),
    setStage: (slug: string, stage: Stage) =>
      change(slug, (role, at) => (role.stage === stage ? null : { role: { ...role, stage }, events: [{ at, kind: 'stage', from: role.stage, to: stage }] })),
    addNote: (slug: string, text: string) => change(slug, (role, at) => ({ role, events: [{ at, kind: 'note', text }] })),
    setArchived: (slug: string, archived: boolean) =>
      change(slug, (role, at) => (role.archived === archived ? null : { role: { ...role, archived }, events: [{ at, kind: archived ? 'archived' : 'restored' }] })),
    suggestLevel,
    confirmLevel,
    /** Any change through the write path (D-140): `rule` gets the role from disk; `null` writes nothing. */
    applyChange: change,
  };
}

export type RoleService = ReturnType<typeof createRoleService>;
