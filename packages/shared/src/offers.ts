import { z } from 'zod';
import { ENTITY_ID_PATTERN, LevelIdSchema, TrackSchema } from './content.ts';
import { AiUsedSchema } from './practiceApi.ts';
import { DaySchema, IsoSchema, text } from './roles.ts';
import { FileIssueSchema, ScaleTrackSchema } from './rolesApi.ts';

/**
 * Offers (specs/024-offers/data-model.md): `offers/<role-slug>.yaml` with snake_case keys,
 * `offers/priorities.yaml`, the camelCase API shapes, and the pure rules the Offers screen and the
 * coach share: the first-year estimate, the equity text, the level check and the negotiation steps.
 */

export const PRIORITIES = ['level', 'scope', 'team', 'cash', 'equity', 'remote'] as const;
export const PrioritySchema = z.enum(PRIORITIES);
export type Priority = z.infer<typeof PrioritySchema>;
export const PRIORITY_LABELS: Readonly<Record<Priority, string>> = { level: 'Level', scope: 'Scope', team: 'Team', cash: 'Cash', equity: 'Equity upside', remote: 'Remote' };

export const OFFER_STATUSES = ['open', 'accepted', 'declined'] as const;
export const OfferStatusSchema = z.enum(OFFER_STATUSES);
export type OfferStatus = z.infer<typeof OfferStatusSchema>;
export const OFFER_STATUS_LABELS: Readonly<Record<OfferStatus, string>> = { open: 'Open', accepted: 'Accepted', declined: 'Declined' };

export const WORK_MODES = ['onsite', 'hybrid', 'remote'] as const;
export const WorkSchema = z.enum(WORK_MODES);
export type Work = z.infer<typeof WorkSchema>;
export const WORK_LABELS: Readonly<Record<Work, string>> = { onsite: 'On site', hybrid: 'Hybrid', remote: 'Remote' };

export const OFFER_SOURCES = ['typed', 'inbox'] as const;

export const OFFER_LIMITS = { money: 100_000_000, grant: 1_000_000_000, levelName: 40, team: 80, teamSize: 100_000, notes: 2_000, bonus: 200, years: 10, cliff: 60 } as const;
export const DEFAULT_CURRENCY = 'USD';
export const PRIORITIES_FILE = 'priorities';

const amount = (max: number) => z.number('Use a number.').int('Use a whole amount.').min(0, 'Use 0 or more.').max(max, `Use at most ${max.toLocaleString('en-US')}.`);
export const MoneySchema = amount(OFFER_LIMITS.money);
export const GrantSchema = amount(OFFER_LIMITS.grant);
export const CurrencySchema = z.string().regex(/^[A-Z]{3}$/, 'Use a three-letter currency code like USD.');
export const BonusSchema = z.number('Use a number.').min(0, 'Use 0 or more.').max(OFFER_LIMITS.bonus, 'Use at most 200%.').refine((n) => Number.isInteger(Math.round(n * 100 * 1e6) / 1e6), 'Use at most two decimals.');
export const YearsSchema = z.number('Use a number.').int('Use whole years.').min(1, 'Use 1 to 10 years.').max(OFFER_LIMITS.years, 'Use 1 to 10 years.');
export const CliffSchema = z.number('Use a number.').int('Use whole months.').min(0, 'Use 0 to 60 months.').max(OFFER_LIMITS.cliff, 'Use 0 to 60 months.');
export const SharesSchema = z.number('Use a number.').int('Use a whole number of shares.').min(1, 'Use 1 or more.').max(OFFER_LIMITS.grant, 'That is too many shares.');
export const PercentSchema = z.number('Use a number.').gt(0, 'Use more than 0.').max(100, 'Use at most 100%.');
export const StrikeSchema = z.number('Use a number.').min(0, 'Use 0 or more.').max(1_000_000, 'That strike price is too high.');
export const TeamSizeSchema = z.number('Use a number.').int('Use a whole number.').min(1, 'Use 1 or more.').max(OFFER_LIMITS.teamSize, 'That team is too large.');
const RoleSlugSchema = z.string().regex(ENTITY_ID_PATTERN, 'Use a role folder name.');

const CLIFF_MESSAGE = 'The cliff cannot be longer than the vesting.';
const SHARES_MESSAGE = 'Give the number of shares or the percent of the company.';

// ── Files (contracts/files.md) ──

const RsuFileSchema = z.object({ kind: z.literal('rsu'), value: GrantSchema, years: YearsSchema.default(4), cliff_months: CliffSchema.default(12) })
  .refine((e) => e.cliff_months <= e.years * 12, { message: CLIFF_MESSAGE, path: ['cliff_months'] });
const OptionsFileSchema = z.object({
  kind: z.literal('options'), shares: SharesSchema.optional(), percent: PercentSchema.optional(), strike: StrikeSchema.optional(), years: YearsSchema.default(4), cliff_months: CliffSchema.default(12),
})
  .refine((e) => e.shares !== undefined || e.percent !== undefined, { message: SHARES_MESSAGE, path: ['shares'] })
  .refine((e) => e.cliff_months <= e.years * 12, { message: CLIFF_MESSAGE, path: ['cliff_months'] });
export const EquityFileSchema = z.discriminatedUnion('kind', [RsuFileSchema, OptionsFileSchema]);
export type EquityFile = z.infer<typeof EquityFileSchema>;

export const OfferFileSchema = z.object({
  role: RoleSlugSchema,
  level_name: text(OFFER_LIMITS.levelName).optional(),
  level: LevelIdSchema.optional(),
  currency: CurrencySchema.default(DEFAULT_CURRENCY),
  base: MoneySchema.optional(),
  bonus_percent: BonusSchema.optional(),
  equity: EquityFileSchema.optional(),
  sign_on: MoneySchema.optional(),
  team: z.object({ name: text(OFFER_LIMITS.team).optional(), size: TeamSizeSchema.optional() }).optional(),
  team_match: z.boolean().default(false),
  work: WorkSchema.optional(),
  decide_by: DaySchema.optional(),
  status: OfferStatusSchema.default('open'),
  notes: text(OFFER_LIMITS.notes).optional(),
  source: z.enum(OFFER_SOURCES).default('typed'),
  source_ref: z.string().regex(ENTITY_ID_PATTERN, 'Use an inbox item id.').optional(),
  created: IsoSchema.optional(),
  updated: IsoSchema.optional(),
});
export type OfferFile = z.infer<typeof OfferFileSchema>;

export const PrioritiesFileSchema = z.object({
  priorities: z.array(PrioritySchema).default([]),
  updated: IsoSchema.optional(),
});
export type PrioritiesFile = z.infer<typeof PrioritiesFileSchema>;

/** The offer's file name in `offers/`: the role slug, except for the role `priorities`, whose file takes a name no role slug can have (a double hyphen). */
export const offerSlug = (role: string) => (role === PRIORITIES_FILE ? `${PRIORITIES_FILE}--offer` : role);

/** Priorities in list order, each once. */
export const orderedPriorities = (list: readonly Priority[]): Priority[] => PRIORITIES.filter((p) => list.includes(p));

// ── API shapes ──

export const EquitySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('rsu'), value: z.number(), years: z.number(), cliffMonths: z.number() }),
  z.object({ kind: z.literal('options'), shares: z.number().nullable(), percent: z.number().nullable(), strike: z.number().nullable(), years: z.number(), cliffMonths: z.number() }),
]);
export type Equity = z.infer<typeof EquitySchema>;

export const OfferSchema = z.object({
  slug: z.string(),
  file: z.string(),
  role: z.string(),
  levelName: z.string().nullable(),
  level: z.string().nullable(),
  currency: z.string(),
  base: z.number().nullable(),
  bonusPercent: z.number().nullable(),
  equity: EquitySchema.nullable(),
  signOn: z.number().nullable(),
  team: z.object({ name: z.string().nullable(), size: z.number().nullable() }).nullable(),
  teamMatch: z.boolean(),
  work: WorkSchema.nullable(),
  decideBy: z.string().nullable(),
  status: OfferStatusSchema,
  notes: z.string().nullable(),
  source: z.enum(OFFER_SOURCES),
  sourceRef: z.string().nullable(),
  created: z.string().nullable(),
  updated: z.string().nullable(),
});
export type Offer = z.infer<typeof OfferSchema>;

function equityFromFile(e: EquityFile | undefined): Equity | null {
  if (!e) return null;
  if (e.kind === 'rsu') return { kind: 'rsu', value: e.value, years: e.years, cliffMonths: e.cliff_months };
  return { kind: 'options', shares: e.shares ?? null, percent: e.percent ?? null, strike: e.strike ?? null, years: e.years, cliffMonths: e.cliff_months };
}

/** The file as the API's offer; the slug is the role's. */
export function offerFromFile(f: OfferFile, file: string): Offer {
  return {
    slug: f.role, file, role: f.role, levelName: f.level_name ?? null, level: f.level ?? null, currency: f.currency, base: f.base ?? null, bonusPercent: f.bonus_percent ?? null,
    equity: equityFromFile(f.equity), signOn: f.sign_on ?? null, team: f.team ? { name: f.team.name ?? null, size: f.team.size ?? null } : null, teamMatch: f.team_match,
    work: f.work ?? null, decideBy: f.decide_by ?? null, status: f.status, notes: f.notes ?? null, source: f.source, sourceRef: f.source_ref ?? null, created: f.created ?? null, updated: f.updated ?? null,
  };
}

// ── The form body (PUT /api/offers/:role) ──

/** An optional form value: null, blank or whitespace strings mean "not given". */
const blank = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (v === null || (typeof v === 'string' && v.trim() === '') ? undefined : v), schema.optional());

export const EquityInputSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('none') }),
  z.object({ kind: z.literal('rsu'), value: GrantSchema, years: YearsSchema.default(4), cliffMonths: CliffSchema.default(12) })
    .refine((e) => e.cliffMonths <= e.years * 12, { message: CLIFF_MESSAGE, path: ['cliffMonths'] }),
  z.object({ kind: z.literal('options'), shares: blank(SharesSchema), percent: blank(PercentSchema), strike: blank(StrikeSchema), years: YearsSchema.default(4), cliffMonths: CliffSchema.default(12) })
    .refine((e) => e.shares !== undefined || e.percent !== undefined, { message: SHARES_MESSAGE, path: ['shares'] })
    .refine((e) => e.cliffMonths <= e.years * 12, { message: CLIFF_MESSAGE, path: ['cliffMonths'] }),
]);
export type EquityInput = z.infer<typeof EquityInputSchema>;

export const OfferInputSchema = z.object({
  levelName: blank(text(OFFER_LIMITS.levelName)),
  level: blank(LevelIdSchema),
  currency: blank(CurrencySchema),
  base: blank(MoneySchema),
  bonusPercent: blank(BonusSchema),
  equity: blank(EquityInputSchema),
  signOn: blank(MoneySchema),
  team: blank(z.object({ name: blank(text(OFFER_LIMITS.team)), size: blank(TeamSizeSchema) })),
  teamMatch: z.boolean().default(false),
  work: blank(WorkSchema),
  decideBy: blank(DaySchema),
  status: OfferStatusSchema.default('open'),
  notes: blank(text(OFFER_LIMITS.notes)),
});
export type OfferInput = z.infer<typeof OfferInputSchema>;

function equityToFile(e: EquityInput | undefined): EquityFile | undefined {
  if (!e || e.kind === 'none') return undefined;
  if (e.kind === 'rsu') return { kind: 'rsu', value: e.value, years: e.years, cliff_months: e.cliffMonths };
  return { kind: 'options', shares: e.shares, percent: e.percent, strike: e.strike, years: e.years, cliff_months: e.cliffMonths };
}

/** The file for a form body; `keep` carries the source and times the form does not edit. */
export function offerFileOf(role: string, input: OfferInput, keep: Pick<OfferFile, 'source' | 'source_ref' | 'created' | 'updated'>): OfferFile {
  const team = input.team && (input.team.name !== undefined || input.team.size !== undefined) ? { name: input.team.name, size: input.team.size } : undefined;
  return {
    role, level_name: input.levelName, level: input.level, currency: input.currency ?? DEFAULT_CURRENCY, base: input.base, bonus_percent: input.bonusPercent, equity: equityToFile(input.equity),
    sign_on: input.signOn, team, team_match: input.teamMatch, work: input.work, decide_by: input.decideBy, status: input.status, notes: input.notes, ...keep,
  };
}

// ── Pure rules ──

export const YearOneSchema = z.object({ cash: z.number().nullable(), options: z.boolean(), rsu: z.enum(['counted', 'cliff', 'none']) });
export type YearOne = z.infer<typeof YearOneSchema>;

/** Base + target bonus + sign-on + the first year's RSU vest when the cliff is a year or less (D-395). */
export function yearOne(o: Pick<Offer, 'base' | 'bonusPercent' | 'signOn' | 'equity'>): YearOne {
  const e = o.equity;
  const rsu = e?.kind !== 'rsu' ? 'none' : e.cliffMonths <= 12 ? 'counted' : 'cliff';
  const options = e?.kind === 'options';
  if (o.base === null) return { cash: null, options, rsu };
  const bonus = Math.round((o.base * (o.bonusPercent ?? 0)) / 100);
  const vest = rsu === 'counted' && e?.kind === 'rsu' ? Math.round(e.value / e.years) : 0;
  return { cash: o.base + bonus + (o.signOn ?? 0) + vest, options, rsu };
}

/** "245,000": whole amounts with thousands separators. */
export const formatAmount = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 0 });

const cliffText = (months: number) => (months === 0 ? 'no cliff' : months % 12 === 0 ? `${months / 12}-yr cliff` : `${months}-month cliff`);

/** The equity cell: the grant, then its vesting terms. */
export function equityText(e: Equity | null): { main: string; terms: string } {
  if (!e) return { main: '—', terms: '' };
  const terms = `${e.years}-yr vest · ${cliffText(e.cliffMonths)}`;
  if (e.kind === 'rsu') return { main: `${formatAmount(e.value)} RSU`, terms };
  const size = e.shares !== null ? `${formatAmount(e.shares)} options${e.percent !== null ? ` (${e.percent}%)` : ''}` : `${e.percent}% options`;
  const strike = e.strike !== null ? ` · strike ${e.strike.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}` : '';
  return { main: `${size}${strike}`, terms };
}

/** The offer's level sits lower on the track than the role's confirmed level (research R4). */
export function levelBelow(offerLevel: string | null, roleLevel: string | null, levels: readonly string[]): boolean {
  if (offerLevel === null || roleLevel === null) return false;
  const a = levels.indexOf(offerLevel);
  const b = levels.indexOf(roleLevel);
  return a >= 0 && b >= 0 && a < b;
}

const dayNumber = (day: string) => {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d) / 86_400_000;
};
/** Whole days from `today` to `day`; negative once it has passed. */
export const daysUntil = (today: string, day: string) => dayNumber(day) - dayNumber(today);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** `2027-01-24` → "Jan 24". */
export const shortDay = (day: string) => `${MONTHS[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}`;

export const STEP_KINDS = ['more-time', 'counter-level', 'counter-package', 'team-match'] as const;
export const STEP_ACTIONS = ['draft', 'roleplay', 'team'] as const;
export type StepAction = (typeof STEP_ACTIONS)[number];
export const NegotiationStepSchema = z.object({ role: z.string(), kind: z.enum(STEP_KINDS), text: z.string(), action: z.enum(STEP_ACTIONS) });
export type NegotiationStep = z.infer<typeof NegotiationStepSchema>;

/** What the steps need of one open offer. */
export interface StepOffer {
  role: string;
  company: string;
  decideBy: string | null;
  below: boolean;
  teamMatch: boolean;
}

/** By deadline (none last), then company. */
export function byDeadline<T extends { decideBy: string | null; company: string }>(list: readonly T[]): T[] {
  return [...list].sort((a, b) => (a.decideBy ?? '9999').localeCompare(b.decideBy ?? '9999') || a.company.localeCompare(b.company));
}

const names = (list: readonly string[]) =>
  list.length <= 2 ? list.join(' and ') : `${list.slice(0, 2).join(', ')} and others`;

function moreTime(o: StepOffer, sorted: readonly StepOffer[], today: string, first: boolean): NegotiationStep | null {
  if (o.decideBy === null || daysUntil(today, o.decideBy) < 0) return null;
  const later = sorted.filter((x) => x.decideBy === null || x.decideBy > o.decideBy!).map((x) => x.company);
  if (later.length === 0) return null;
  return { role: o.role, kind: 'more-time', action: 'draft', text: `${o.company} decides ${first ? 'first' : 'next'} (${shortDay(o.decideBy)}): ask for more time to weigh ${names(later)}` };
}

/** Deadline-ordered next steps for the open offers (research R3, D-399). */
export function negotiationSteps(offers: readonly StepOffer[], today: string): NegotiationStep[] {
  const sorted = byDeadline(offers);
  const steps: NegotiationStep[] = [];
  for (const o of sorted) {
    const time = moreTime(o, sorted, today, !steps.some((s) => s.kind === 'more-time'));
    if (time) steps.push(time);
    steps.push(o.below
      ? { role: o.role, kind: 'counter-level', action: 'roleplay', text: `Counter ${o.company} on level, not just base` }
      : { role: o.role, kind: 'counter-package', action: 'roleplay', text: `Counter ${o.company} on the package` });
    if (o.teamMatch) steps.push({ role: o.role, kind: 'team-match', action: 'team', text: `${o.company} team match: questions for each team` });
  }
  return steps;
}

/** "Ferrous Pay · EM II": the company and the offer's level name, else the role's, else its title. */
export const offerHead = (company: string, offerLevelName: string | null, roleLevelName: string | null, title: string) => `${company} · ${offerLevelName ?? roleLevelName ?? title}`;

// ── Views (contracts/api.md) ──

export const OfferRoleSchema = z.object({
  slug: z.string(),
  company: z.string(),
  title: z.string(),
  track: TrackSchema,
  levelName: z.string().nullable(),
  /** The role's confirmed level only (research R4). */
  level: z.object({ id: z.string(), name: z.string() }).nullable(),
  archived: z.boolean(),
});
export type OfferRole = z.infer<typeof OfferRoleSchema>;

export const OfferViewSchema = z.object({
  offer: OfferSchema,
  role: OfferRoleSchema,
  head: z.string(),
  levelName: z.string().nullable(),
  askedFor: z.string().nullable(),
  yearOne: YearOneSchema,
  daysLeft: z.number().nullable(),
  warnings: z.array(z.string()),
});
export type OfferView = z.infer<typeof OfferViewSchema>;

export const DecidedViewSchema = OfferViewSchema.extend({ reason: z.enum(['accepted', 'declined', 'archived']) });
export type DecidedView = z.infer<typeof DecidedViewSchema>;

export const OffersViewSchema = z.object({
  library: z.boolean(),
  today: z.string(),
  open: z.array(OfferViewSchema),
  decided: z.array(DecidedViewSchema),
  missing: z.array(z.object({ slug: z.string(), company: z.string(), title: z.string() })),
  roles: z.array(z.object({ slug: z.string(), name: z.string() })),
  issues: z.array(FileIssueSchema),
  priorities: z.array(PrioritySchema),
  steps: z.array(NegotiationStepSchema),
  mixedCurrencies: z.boolean(),
  coach: AiUsedSchema,
  extraction: AiUsedSchema,
});
export type OffersView = z.infer<typeof OffersViewSchema>;

/** GET /api/offers/:role: the offer (or null) and what its form needs. */
export const OfferFormSchema = z.object({ offer: OfferSchema.nullable(), role: OfferRoleSchema, track: ScaleTrackSchema, coach: AiUsedSchema });
export type OfferForm = z.infer<typeof OfferFormSchema>;

export const OfferStatusRequestSchema = z.object({ status: OfferStatusSchema });
export const PrioritiesRequestSchema = z.object({ priorities: z.array(PrioritySchema) });
export const PrioritiesAnswerSchema = z.object({ priorities: z.array(PrioritySchema) });
export const OfferDeletedSchema = z.object({ deleted: z.string() });

// ── Offer terms from an offer letter (inbox kind `offer`, data-model.md OfferSuggestion) ──

/** A number given as a number or as form text ("245,000"); blank means null. Other text fails the check. */
const termNumber = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => {
    if (v === undefined || (typeof v === 'string' && v.trim() === '')) return null;
    if (typeof v !== 'string') return v;
    const n = Number(v.replace(/[,\s]/g, ''));
    return Number.isFinite(n) ? n : v;
  }, schema.nullable());
const termText = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (v === undefined || (typeof v === 'string' && v.trim() === '') ? null : v), schema.nullable());

export const OfferTermsSchema = z.object({
  levelName: termText(text(OFFER_LIMITS.levelName)),
  currency: termText(CurrencySchema),
  base: termNumber(MoneySchema),
  bonusPercent: termNumber(BonusSchema),
  equityKind: termText(z.enum(['rsu', 'options'])),
  equityValue: termNumber(GrantSchema),
  equityShares: termNumber(SharesSchema),
  equityPercent: termNumber(PercentSchema),
  strike: termNumber(StrikeSchema),
  vestingYears: termNumber(YearsSchema),
  cliffMonths: termNumber(CliffSchema),
  signOn: termNumber(MoneySchema),
  teamName: termText(text(OFFER_LIMITS.team)),
  teamSize: termNumber(TeamSizeSchema),
  decideBy: termText(DaySchema),
});
export type OfferTerms = z.infer<typeof OfferTermsSchema>;
export const OFFER_TERM_KEYS = Object.keys(OfferTermsSchema.shape) as (keyof OfferTerms)[];

/** The terms say something. */
export const hasTerms = (t: OfferTerms) => OFFER_TERM_KEYS.some((k) => t[k] !== null);

function patchEquity(current: EquityFile | undefined, t: OfferTerms): EquityFile | undefined {
  const kind = t.equityKind ?? current?.kind ?? (t.equityValue !== null ? 'rsu' : t.equityShares !== null || t.equityPercent !== null || t.strike !== null ? 'options' : null);
  if (kind === null) return current;
  const base = current?.kind === kind ? current : undefined;
  const years = t.vestingYears ?? base?.years ?? 4;
  const cliff_months = t.cliffMonths ?? base?.cliff_months ?? 12;
  if (kind === 'rsu') {
    const value = t.equityValue ?? (base?.kind === 'rsu' ? base.value : undefined);
    return value === undefined ? current : { kind, value, years, cliff_months };
  }
  const old = base?.kind === 'options' ? base : undefined;
  return { kind, shares: t.equityShares ?? old?.shares, percent: t.equityPercent ?? old?.percent, strike: t.strike ?? old?.strike, years, cliff_months };
}

/** The offer with only the given terms changed (FR-017). Unchanged fields keep their values. */
export function withTerms(offer: OfferFile, t: OfferTerms): OfferFile {
  const pick = <V>(v: V | null, old: V | undefined) => (v === null ? old : v);
  const team = t.teamName !== null || t.teamSize !== null ? { name: pick(t.teamName, offer.team?.name), size: pick(t.teamSize, offer.team?.size) } : offer.team;
  return {
    ...offer, level_name: pick(t.levelName, offer.level_name), currency: t.currency ?? offer.currency, base: pick(t.base, offer.base), bonus_percent: pick(t.bonusPercent, offer.bonus_percent),
    equity: patchEquity(offer.equity, t), sign_on: pick(t.signOn, offer.sign_on), team, decide_by: pick(t.decideBy, offer.decide_by),
  };
}
