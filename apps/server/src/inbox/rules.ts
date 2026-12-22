import { type Role, type RoleContact, type RoleKind, type RoleRound, ROLE_LIMITS, STAGE_LABELS, type Suggestion } from '@interview-prep/shared';
import { BankError } from '../questionBank/index.ts';
import type { Change } from '../roles/index.ts';

/** A suggestion that changes the role its item is about. */
export type RoleSuggestion = Extract<Suggestion, { kind: RoleKind }>;

/** A rule's result: the role change, a readable summary, and the values for the change log. */
export interface Applied {
  change: Change;
  summary: string;
  before: unknown;
  after: unknown;
}

/** An apply line of the change log, as far as undo needs it. */
export interface AppliedLine {
  type: string;
  summary: string;
  before: unknown;
  after: unknown;
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const noChange = (message: string) => new BankError('no_change', message, 409);
const changedSince = (message: string) => new BankError('changed_since', `${message} Edit the role by hand instead.`, 409);
const short = (text: string) => (text.length > 80 ? `${text.slice(0, 79)}…` : text);
const roundText = (r: RoleRound) => `${r.name}${r.date ? `, ${r.date}` : ''}`;
const contactText = (c: RoleContact) => `${c.name}${c.relation ? ` (${c.relation})` : ''}`;
/** Rounds and contacts compared field by field in a fixed order. */
const roundKey = (r: unknown) => JSON.stringify(r && typeof r === 'object' ? { name: (r as RoleRound).name, date: (r as RoleRound).date ?? null, done: (r as RoleRound).done ?? false } : r);
const contactKey = (c: unknown) => JSON.stringify(c && typeof c === 'object' ? { name: (c as RoleContact).name, relation: (c as RoleContact).relation ?? null, email: (c as RoleContact).email ?? null } : c);

function applied(role: Role, text: string, at: string, via: string, before: unknown, after: unknown): Applied {
  return { change: { role, events: [{ at, kind: 'applied', text, via }] }, summary: text, before, after };
}

function applyStage(s: Extract<RoleSuggestion, { kind: 'stage' }>, role: Role, at: string, via: string): Applied {
  if (role.stage === s.stage) throw noChange(`${role.company} is already in ${STAGE_LABELS[s.stage]}.`);
  const change: Change = { role: { ...role, stage: s.stage }, events: [{ at, kind: 'stage', from: role.stage, to: s.stage, via }] };
  return { change, summary: `Moved ${role.company} to ${STAGE_LABELS[s.stage]}`, before: role.stage, after: s.stage };
}

function applyRound(s: Extract<RoleSuggestion, { kind: 'round' }>, role: Role, at: string, via: string): Applied {
  const index = role.rounds.findIndex((r) => sameName(r.name, s.name));
  const existing = role.rounds[index];
  const round: RoleRound = { name: existing?.name ?? s.name, date: s.date ?? existing?.date ?? null, done: existing?.done ?? false };
  if (existing && roundKey(existing) === roundKey(round)) throw noChange(`${role.company} already has the round ${roundText(round)}.`);
  if (!existing && role.rounds.length >= ROLE_LIMITS.rounds) throw new BankError('validation_failed', `A role has at most ${ROLE_LIMITS.rounds} rounds.`, 422);
  const rounds = existing ? role.rounds.map((r, i) => (i === index ? round : r)) : [...role.rounds, round];
  return applied({ ...role, rounds }, `Round ${existing ? 'updated' : 'added'}: ${roundText(round)}`, at, via, existing ?? null, round);
}

function applyContact(s: Extract<RoleSuggestion, { kind: 'contact' }>, role: Role, at: string, via: string): Applied {
  const index = role.contacts.findIndex((c) => sameName(c.name, s.name));
  const existing = role.contacts[index];
  const contact: RoleContact = { name: existing?.name ?? s.name, relation: existing?.relation ?? s.relation, email: existing?.email ?? s.email };
  if (existing && contactKey(existing) === contactKey(contact)) throw noChange(`${role.company} already has the contact ${contactText(contact)}.`);
  if (!existing && role.contacts.length >= ROLE_LIMITS.contacts) throw new BankError('validation_failed', `A role has at most ${ROLE_LIMITS.contacts} contacts.`, 422);
  const contacts = existing ? role.contacts.map((c, i) => (i === index ? contact : c)) : [...role.contacts, contact];
  return applied({ ...role, contacts }, `Contact ${existing ? 'updated' : 'added'}: ${contactText(contact)}`, at, via, existing ?? null, contact);
}

/** The change one suggestion makes to `role` (FR-017); `no_change` when it would change nothing. */
export function applyRule(s: RoleSuggestion, role: Role, at: string, via: string): Applied {
  switch (s.kind) {
    case 'stage':
      return applyStage(s, role, at, via);
    case 'round':
      return applyRound(s, role, at, via);
    case 'contact':
      return applyContact(s, role, at, via);
    case 'level-name':
      if (role.levelName === s.levelName) throw noChange(`${role.company}'s level name is already ${s.levelName}.`);
      return applied({ ...role, levelName: s.levelName }, `Their level name set to ${s.levelName}`, at, via, role.levelName, s.levelName);
    case 'note':
      return { change: { role, events: [{ at, kind: 'note', text: s.text, via }] }, summary: `Note added: ${short(s.text)}`, before: null, after: s.text };
  }
}

/** Replace the entry named like `after` by `before` (or remove it), only while it still equals `after`. */
function revertEntry<T extends { name: string }>(list: readonly T[], before: unknown, after: unknown, key: (v: unknown) => string, what: string): T[] {
  const name = (after as { name?: string } | null)?.name ?? '';
  const index = list.findIndex((e) => sameName(e.name, name));
  if (index < 0 || key(list[index]) !== key(after)) throw changedSince(`The ${what} ${name} has changed since.`);
  return before === null ? list.filter((_, i) => i !== index) : list.map((e, i) => (i === index ? (before as T) : e));
}

function reverted(line: AppliedLine, role: Role): Role {
  switch (line.type) {
    case 'stage':
      if (role.stage !== line.after) throw changedSince(`${role.company} has moved to ${STAGE_LABELS[role.stage]} since.`);
      return { ...role, stage: line.before as Role['stage'] };
    case 'round':
      return { ...role, rounds: revertEntry(role.rounds, line.before, line.after, roundKey, 'round') };
    case 'contact':
      return { ...role, contacts: revertEntry(role.contacts, line.before, line.after, contactKey, 'contact') };
    case 'level-name':
      if (role.levelName !== line.after) throw changedSince(`${role.company}'s level name has changed since.`);
      return { ...role, levelName: (line.before as string | null) ?? null };
    default:
      return role;
  }
}

/** Undo an applied change (FR-021): the role as before, plus an `undone` event; `changed_since` when it moved on. */
export function undoRule(line: AppliedLine, role: Role, at: string, via: string): Change {
  return { role: reverted(line, role), events: [{ at, kind: 'undone', text: `Undid: ${line.summary}`, via }] };
}
