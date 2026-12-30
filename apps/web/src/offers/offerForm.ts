import { type FieldError, type Offer, OfferInputSchema, type OfferRole, type OfferStatus, type Work } from '@interview-prep/shared';

/** The offer form as typed (specs/024-offers/contracts/ui.md); every number is text until saved. */
export type EquityKind = 'none' | 'rsu' | 'options';
export interface OfferFormValues {
  levelName: string;
  level: string;
  currency: string;
  base: string;
  bonusPercent: string;
  equityKind: EquityKind;
  value: string;
  shares: string;
  percent: string;
  strike: string;
  years: string;
  cliffMonths: string;
  signOn: string;
  teamName: string;
  teamSize: string;
  teamMatch: boolean;
  work: '' | Work;
  decideBy: string;
  status: OfferStatus;
  notes: string;
}
export type OfferFormErrors = Record<string, string>;

export const fieldId = (name: string) => `offer-${name}`;
const str = (v: number | string | null | undefined) => (v === null || v === undefined ? '' : String(v));

/** A new offer starts from the role: their level name and the confirmed level (FR-004). */
export function startValues(role: OfferRole): OfferFormValues {
  return {
    levelName: role.levelName ?? '', level: role.level?.id ?? '', currency: 'USD', base: '', bonusPercent: '', equityKind: 'none', value: '', shares: '', percent: '', strike: '',
    years: '4', cliffMonths: '12', signOn: '', teamName: '', teamSize: '', teamMatch: false, work: '', decideBy: '', status: 'open', notes: '',
  };
}

export function fromOffer(o: Offer): OfferFormValues {
  const e = o.equity;
  return {
    levelName: str(o.levelName), level: str(o.level), currency: o.currency, base: str(o.base), bonusPercent: str(o.bonusPercent), equityKind: e?.kind ?? 'none',
    value: e?.kind === 'rsu' ? str(e.value) : '', shares: e?.kind === 'options' ? str(e.shares) : '', percent: e?.kind === 'options' ? str(e.percent) : '',
    strike: e?.kind === 'options' ? str(e.strike) : '', years: str(e?.years ?? 4), cliffMonths: str(e?.cliffMonths ?? 12), signOn: str(o.signOn),
    teamName: str(o.team?.name), teamSize: str(o.team?.size), teamMatch: o.teamMatch, work: o.work ?? '', decideBy: str(o.decideBy), status: o.status, notes: str(o.notes),
  };
}

/** Blank is null; "245,000" is 245000; other text stays text so the check names it. */
function num(s: string): number | string | null {
  const t = s.trim();
  if (t === '') return null;
  const n = Number(t.replace(/[,\s]/g, ''));
  return Number.isFinite(n) ? n : t;
}
const textOf = (s: string) => (s.trim() === '' ? null : s.trim());
/** Vesting fields keep their defaults when blank. */
const vesting = (v: OfferFormValues) => ({ years: num(v.years) ?? undefined, cliffMonths: num(v.cliffMonths) ?? undefined });

function equityOf(v: OfferFormValues) {
  if (v.equityKind === 'rsu') return { kind: 'rsu', value: num(v.value), ...vesting(v) };
  if (v.equityKind === 'options') return { kind: 'options', shares: num(v.shares), percent: num(v.percent), strike: num(v.strike), ...vesting(v) };
  return { kind: 'none' };
}

/** The body for PUT /api/offers/:role. */
export function toInput(v: OfferFormValues) {
  const team = textOf(v.teamName) === null && num(v.teamSize) === null ? null : { name: textOf(v.teamName), size: num(v.teamSize) };
  return {
    levelName: textOf(v.levelName), level: textOf(v.level), currency: textOf(v.currency.toUpperCase()), base: num(v.base), bonusPercent: num(v.bonusPercent), equity: equityOf(v),
    signOn: num(v.signOn), team, teamMatch: v.teamMatch, work: v.work === '' ? null : v.work, decideBy: textOf(v.decideBy), status: v.status, notes: textOf(v.notes),
  };
}

const FIELD_NAMES: Readonly<Record<string, string>> = { 'equity.value': 'value', 'equity.shares': 'shares', 'equity.percent': 'percent', 'equity.strike': 'strike', 'equity.years': 'years', 'equity.cliffMonths': 'cliffMonths', 'team.name': 'teamName', 'team.size': 'teamSize' };

/** Server (or shared-schema) field errors keyed by form field, first message per field. */
export function serverErrors(fields: readonly FieldError[]): OfferFormErrors {
  const errors: OfferFormErrors = {};
  for (const f of fields) errors[FIELD_NAMES[f.field] ?? f.field] ??= f.message;
  return errors;
}

/** The same checks the server makes (FR-005), before saving. */
export function formErrors(v: OfferFormValues): OfferFormErrors {
  const parsed = OfferInputSchema.safeParse(toInput(v));
  return parsed.success ? {} : serverErrors(parsed.error.issues.map((i) => ({ field: i.path.map(String).join('.'), message: i.message })));
}

/** Fields in screen order, for focusing the first invalid one. */
export const FIELD_ORDER = ['levelName', 'level', 'currency', 'base', 'bonusPercent', 'value', 'shares', 'percent', 'strike', 'years', 'cliffMonths', 'signOn', 'teamName', 'teamSize', 'decideBy', 'notes'];
