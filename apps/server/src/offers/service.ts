import {
  byDeadline,
  daysUntil,
  type DecidedView,
  DEFAULT_CURRENCY,
  type FileIssue,
  hasTerms,
  levelBelow,
  localDay,
  negotiationSteps,
  type Offer,
  type OfferFile,
  OfferFileSchema,
  type OfferForm,
  offerFileOf,
  offerFromFile,
  offerHead,
  type OfferInput,
  type OfferRole,
  type OffersView,
  type OfferStatus,
  type OfferTerms,
  type OfferView,
  orderedPriorities,
  type Priority,
  type RoleSummary,
  type Scale,
  withTerms,
  yearOne as yearOneOf,
} from '@interview-prep/shared';
import type { AiRuntime } from '../ai/index.ts';
import type { ContentLibrary } from '../content/index.ts';
import { BankError, serialized, writableLibrary } from '../questionBank/index.ts';
import type { RoleService } from '../roles/index.ts';
import { createOfferFiles, type ListedOffer } from './file.ts';

/** Offers (specs/024-offers): files, the comparison view, priorities and the inbox's terms. No AI call. */

export interface OfferServiceOptions {
  content: Pick<ContentLibrary, 'roots' | 'snapshot'>;
  roles: Pick<RoleService, 'list'>;
  ai: Pick<AiRuntime, 'forJob'>;
  /** Clock for times and "today"; tests inject a fixed one. */
  now?: () => number;
}

/** What an applied offer-terms suggestion logs (data-model.md ChangeLine.before, ChangeLine.after). */
export interface AppliedTerms {
  before: { text: string } | null;
  after: { slug: string; updated: string };
  summary: string;
}

const noOffer = (role: string) => new BankError('not_found', `There is no offer for the role "${role}".`, 404);
const noRole = (role: string) => new BankError('not_found', `There is no role "${role}" in your library.`, 404);
const unreadable = (issue: FileIssue) => new BankError('config_invalid', `Fix ${issue.file} first: ${issue.field}: ${issue.message}`, 409);
const isActive = (r: RoleSummary) => !r.archived && r.stage !== 'closed';

export function offerRole(r: RoleSummary): OfferRole {
  const confirmed = r.level?.status === 'confirmed' && r.level.name !== null ? { id: r.level.id, name: r.level.name } : null;
  return { slug: r.slug, company: r.company, title: r.title, track: r.track, levelName: r.levelName, level: confirmed, archived: r.archived };
}

/** One offer as the comparison shows it (data-model.md OfferView). */
export function offerView(listed: Pick<ListedOffer, 'offer' | 'file'>, summary: RoleSummary, scale: Scale, today: string): OfferView {
  const offer = offerFromFile(listed.offer, listed.file);
  const role = offerRole(summary);
  const track = scale.tracks[role.track];
  const levelName = offer.level === null ? null : (track.levels.find((l) => l.id === offer.level)?.name ?? null);
  const below = levelBelow(offer.level, role.level?.id ?? null, track.levels.map((l) => l.id));
  return {
    offer, role, head: offerHead(role.company, offer.levelName, role.levelName, role.title), levelName, askedFor: below ? role.level!.name : null,
    yearOne: yearOneOf(offer), daysLeft: offer.decideBy === null ? null : daysUntil(today, offer.decideBy),
    warnings: offer.level !== null && levelName === null ? [`The offer's level is not on the ${track.name} track.`] : [],
  };
}

export function createOfferService(options: OfferServiceOptions) {
  const now = options.now ?? Date.now;
  const iso = () => new Date(now()).toISOString();
  const today = () => localDay(new Date(now()));
  const files = createOfferFiles(options.content);
  const queue = serialized();

  async function roleFor(slug: string): Promise<RoleSummary> {
    const found = (await options.roles.list()).roles.find((r) => r.slug === slug);
    if (!found) throw noRole(slug);
    return found;
  }

  /** The role's offer file, or undefined; an unreadable one is refused. */
  async function current(role: string): Promise<ListedOffer | undefined> {
    const read = await files.read(role);
    if (read && !read.ok) throw unreadable(read.issue);
    return read;
  }

  function sortDecided(list: DecidedView[]): DecidedView[] {
    return [...list].sort((a, b) => a.role.company.localeCompare(b.role.company));
  }

  async function view(): Promise<OffersView> {
    const [listed, roles, priorities, coach, extraction] = await Promise.all([files.list(), options.roles.list(), files.priorities(), options.ai.forJob('coach').setting(), options.ai.forJob('extraction').setting()]);
    const scale = options.content.snapshot().scale;
    const day = today();
    const bySlug = new Map(roles.roles.map((r) => [r.slug, r]));
    const issues = [...listed.issues, ...(priorities.issue ? [priorities.issue] : [])];
    const open: OfferView[] = [];
    const decided: DecidedView[] = [];
    for (const item of listed.offers) {
      const summary = bySlug.get(item.offer.role);
      if (!summary) {
        issues.push({ file: item.file, field: 'role', message: `There is no role "${item.offer.role}" in your library.` });
        continue;
      }
      const v = offerView(item, summary, scale, day);
      if (summary.archived) decided.push({ ...v, reason: 'archived' });
      else if (v.offer.status !== 'open') decided.push({ ...v, reason: v.offer.status as 'accepted' | 'declined' });
      else open.push(v);
    }
    const sorted = byDeadline(open.map((v) => ({ v, decideBy: v.offer.decideBy, company: v.role.company }))).map((x) => x.v);
    const withOffer = new Set(listed.offers.map((o) => o.offer.role));
    const free = roles.roles.filter((r) => isActive(r) && !withOffer.has(r.slug));
    return {
      library: options.content.roots().libraryDir !== undefined, today: day, open: sorted, decided: sortDecided(decided),
      missing: free.filter((r) => r.stage === 'offer').map((r) => ({ slug: r.slug, company: r.company, title: r.title })),
      roles: free.map((r) => ({ slug: r.slug, name: `${r.company} · ${r.title}` })), issues, priorities: priorities.priorities,
      steps: negotiationSteps(sorted.map((v) => ({ role: v.offer.slug, company: v.role.company, decideBy: v.offer.decideBy, below: v.askedFor !== null, teamMatch: v.offer.teamMatch })), day),
      mixedCurrencies: new Set(sorted.map((v) => v.offer.currency)).size > 1, coach, extraction,
    };
  }

  async function form(role: string): Promise<OfferForm> {
    const summary = await roleFor(role);
    const listed = await current(role);
    const { name, levels } = options.content.snapshot().scale.tracks[summary.track];
    return {
      offer: listed ? offerFromFile(listed.offer, listed.file) : null, role: offerRole(summary),
      track: { id: summary.track, name, levels: levels.map((l) => ({ id: l.id, name: l.name, summary: l.summary })) }, coach: await options.ai.forJob('coach').setting(),
    };
  }

  async function write(file: OfferFile): Promise<Offer> {
    await files.write(file);
    return offerFromFile(file, await files.fileFor(file.role));
  }

  /** PUT /api/offers/:role: create or replace (the source and creation time are kept). */
  function save(role: string, input: OfferInput): Promise<{ offer: Offer; created: boolean }> {
    return queue(async () => {
      await writableLibrary(options.content.roots());
      await roleFor(role);
      const existing = await files.read(role);
      const old = existing?.ok ? existing.offer : undefined;
      const at = iso();
      const file = offerFileOf(role, input, { source: old?.source ?? 'typed', source_ref: old?.source_ref, created: old?.created ?? at, updated: at });
      return { offer: await write(file), created: existing === undefined };
    });
  }

  function remove(role: string): Promise<{ deleted: string }> {
    return queue(async () => {
      await writableLibrary(options.content.roots());
      if (!(await files.read(role))) throw noOffer(role);
      await files.remove(role);
      return { deleted: role };
    });
  }

  function setStatus(role: string, status: OfferStatus): Promise<Offer> {
    return queue(async () => {
      await writableLibrary(options.content.roots());
      const listed = await current(role);
      if (!listed) throw noOffer(role);
      return write({ ...listed.offer, status, updated: iso() });
    });
  }

  function setPriorities(list: readonly Priority[]): Promise<{ priorities: Priority[] }> {
    return queue(async () => {
      await writableLibrary(options.content.roots());
      await files.writePriorities(list, iso());
      return { priorities: orderedPriorities(list) };
    });
  }

  function checked(file: OfferFile): OfferFile {
    const parsed = OfferFileSchema.safeParse(file);
    if (parsed.success) return parsed.data;
    const fields = parsed.error.issues.map((i) => ({ field: i.path.map(String).join('.') || 'form', message: i.message }));
    throw new BankError('validation_failed', `These offer terms cannot be saved: ${fields[0]!.field}: ${fields[0]!.message}`, 422, fields);
  }

  /** An inbox suggestion's terms: create the role's offer or change only the given fields (FR-017, D-401). */
  function applyTerms(role: string, terms: OfferTerms, item: string): Promise<AppliedTerms> {
    return queue(async () => {
      await writableLibrary(options.content.roots());
      if (!hasTerms(terms)) throw new BankError('validation_failed', 'These offer terms are empty; nothing was applied.', 422, [{ field: 'form', message: 'Give at least one offer term.' }]);
      const summary = await roleFor(role);
      const listed = await current(role);
      const at = iso();
      const base: OfferFile = listed?.offer ?? { role, currency: DEFAULT_CURRENCY, team_match: false, status: 'open', source: 'inbox', source_ref: item, created: at };
      const next = checked({ ...withTerms(base, terms), updated: at });
      await files.write(next);
      const head = offerHead(summary.company, next.level_name ?? null, summary.levelName, summary.title);
      return { before: listed ? { text: listed.text } : null, after: { slug: role, updated: at }, summary: `Offer terms: ${head}` };
    });
  }

  /** Undo of applied terms: the earlier text back, or the created file removed, only while unchanged since (D-401). */
  function restore(role: string, before: { text: string } | null, updated: string): Promise<void> {
    return queue(async () => {
      await writableLibrary(options.content.roots());
      const read = await files.read(role);
      const stamp = read?.ok ? read.offer.updated : undefined;
      // A file removed since counts as changed too: Undo does not bring a deleted offer back.
      if (read ? stamp !== updated : before !== null) throw new BankError('changed_since', 'The offer changed since; edit it on the Offers screen instead.', 409);
      if (before) await files.writeText(role, before.text);
      else if (read) await files.remove(role);
    });
  }

  /** "Ferrous · EM II" for a coach subject, or null when the role has no readable offer. */
  async function subjectLabel(role: string): Promise<string | null> {
    const read = await files.read(role);
    if (!read?.ok) return null;
    const summary = (await options.roles.list()).roles.find((r) => r.slug === role);
    return summary ? offerHead(summary.company, read.offer.level_name ?? null, summary.levelName, summary.title) : null;
  }

  return { view, form, save, remove, setStatus, setPriorities, applyTerms, restore, subjectLabel };
}

export type OfferService = ReturnType<typeof createOfferService>;
