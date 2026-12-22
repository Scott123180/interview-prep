import { appendFile, mkdir, readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { ENTITY_ID_PATTERN, type FileIssue, type Role, type RoleDetail, type RoleInput, type RoleList, type RoleThemes, type Stage, type ThemesInput, type TimelineEvent } from '@interview-prep/shared';
import { type AiRuntime, isAiFailure } from '../ai/index.ts';
import type { ContentLibrary } from '../content/index.ts';
import { BankError, serialized, writableLibrary, writeFileAtomic } from '../questionBank/index.ts';
import { createCalibration } from './calibration.ts';
import { type Change, isStale, newRole, withConfirmed, withEdit, withSuggestion } from './levels.ts';
import { ROLE_FILE, readRoleText, renderRoleFile, TIMELINE_FILE } from './roleFile.ts';
import { createRoleIndex, rolesRoot } from './roleIndex.ts';
import { roleSlug } from './slug.ts';
import { localDay, nextDate, toSummary, trackOf } from './summary.ts';
import { createThemeExtraction } from './themeExtraction.ts';
import { extractedThemes, isThemesStale, savedThemes } from './themeRules.ts';
import { jdFingerprint, readThemesText, renderThemesFile, THEMES_FILE } from './themesFile.ts';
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

function aiFailed(error: unknown, what = 'Level calibration'): unknown {
  if (!isAiFailure(error)) return error;
  console.warn(`${what} failed (${error.source}, ${error.kind}): ${error.detail}`);
  return new BankError('ai_failed', error.userMessage, 502);
}

/** Roles: the board, the role page and every write to role files (contracts/api.md). */
export function createRoleService(options: RoleServiceOptions) {
  const { content, ai } = options;
  const now = options.now ?? Date.now;
  const index = createRoleIndex({ libraryDir: () => content.roots().libraryDir });
  const calibration = createCalibration(ai);
  const themeExtraction = createThemeExtraction(ai);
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

  /** The role's themes file: none, read, or a problem naming the file and field (011). */
  async function readThemes(folder: string): Promise<{ themes: RoleThemes | null; issue: FileIssue | null }> {
    const file = join(folder, THEMES_FILE);
    const text = await readOrNone(file);
    if (text === undefined) return { themes: null, issue: null };
    const read = readThemesText(text, file);
    return read.ok ? { themes: read.themes, issue: null } : { themes: null, issue: read.issue };
  }

  async function detail({ folder, role }: Loaded): Promise<RoleDetail> {
    const timelineFile = join(folder, TIMELINE_FILE);
    const timeline = readTimelineText((await readOrNone(timelineFile)) ?? '', timelineFile);
    const track = trackOf(content.scale(), role.track);
    const [setting, extraction, themes] = await Promise.all([calibration.setting(), themeExtraction.setting(), readThemes(folder)]);
    const next = nextDate(role, localDay(now()));
    const themesStale = isThemesStale(themes.themes, jdFingerprint(role.jobDescription));
    return {
      role, file: join(folder, ROLE_FILE), timeline: timeline.events, timelineIssues: timeline.issues, track, next, stale: isStale(role), calibration: setting,
      themes: themes.themes, themesIssue: themes.issue, themesStale, extraction,
    };
  }

  async function writeThemes(folder: string, themes: RoleThemes): Promise<void> {
    await writableLibrary(content.roots());
    await writeFileAtomic(join(folder, THEMES_FILE), renderThemesFile(themes));
  }

  async function appendEvents(folder: string, events: readonly TimelineEvent[]): Promise<void> {
    if (events.length === 0) return;
    const timelineFile = join(folder, TIMELINE_FILE);
    // A hand edit may leave the last line without a newline; appending to it would merge two events.
    const existing = (await readOrNone(timelineFile)) ?? '';
    const lead = existing === '' || existing.endsWith('\n') ? '' : '\n';
    await appendFile(timelineFile, lead + events.map(eventLine).join(''), 'utf8');
  }

  async function save(folder: string, change: Change, at: string): Promise<Loaded> {
    const role = { ...change.role, updated: at };
    await writableLibrary(content.roots());
    await writeFileAtomic(join(folder, ROLE_FILE), renderRoleFile(role));
    await appendEvents(folder, change.events);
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

  /** One extraction call outside the write queue, then the suggested themes are written (FR-010–FR-012). */
  async function extractThemes(slug: string): Promise<RoleDetail> {
    const { role } = await load(slug);
    if (role.jobDescription === null) {
      const message = 'Add a job description to this role first.';
      throw new BankError('validation_failed', message, 422, [{ field: 'jobDescription', message }]);
    }
    const [checked, setting] = await Promise.all([
      themeExtraction.extract(role).catch((error: unknown) => {
        throw aiFailed(error, 'Theme extraction');
      }),
      themeExtraction.setting(),
    ]);
    return queue(async () => {
      const loaded = await load(slug);
      await writeThemes(loaded.folder, extractedThemes(checked, setting, iso(), jdFingerprint(role.jobDescription)));
      return detail(loaded);
    });
  }

  /** The person's list, which confirms it (FR-013). */
  function saveThemes(slug: string, input: ThemesInput): Promise<RoleDetail> {
    return queue(async () => {
      const loaded = await load(slug);
      const stored = await readThemes(loaded.folder);
      await writeThemes(loaded.folder, savedThemes(input, stored.themes, iso()));
      return detail(loaded);
    });
  }

  /** A practice session for this role ended (FR-021, D-160): one timeline line, role.yaml untouched. */
  function recordPractice(slug: string, practice: { session: string; mock: string; round?: string | undefined }): Promise<void> {
    return queue(async () => {
      const folder = folderOf(slug);
      if (!(await stat(join(folder, ROLE_FILE)).catch(() => undefined))) throw notFound(slug);
      const event: TimelineEvent = { at: iso(), kind: 'practiced', session: practice.session, mock: practice.mock, ...(practice.round ? { round: practice.round } : {}) };
      await appendEvents(folder, [event]);
    });
  }

  return {
    list,
    extractThemes,
    saveThemes,
    recordPractice,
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
