import { LATER_TYPES, type PracticeSetup, type Role, roundPersona, roundTypes } from '@interview-prep/shared';
import type { SetupOptions } from './setupForm.ts';

/** What the form says next to a role's prefill (contracts/ui.md, FR-002, FR-005). */
export interface RoleNotes {
  /** How the level was chosen: the role's confirmed or suggested level, or none mapped. */
  level: 'confirmed' | 'suggested' | 'none';
  /** A type the round names that cannot be practiced yet; the type was left as it was. */
  laterType?: { name: string; later: string } | undefined;
}

type RoleFacts = Pick<Role, 'slug' | 'track' | 'level'>;

/** The role's level on the scale, else the current level when it is on the role's track, else the track's first. */
function levelFor(role: RoleFacts, setup: PracticeSetup, options: SetupOptions): string {
  const levels = options.scale.tracks[role.track].levels;
  if (role.level && levels.some((l) => l.id === role.level!.id)) return role.level.id;
  return levels.some((l) => l.id === setup.level) ? setup.level : (levels[0]?.id ?? setup.level);
}

/** The type and interviewer the round names (research R4); unchanged when it names neither. */
function roundHints(round: string, setup: PracticeSetup, options: SetupOptions): { change: Partial<PracticeSetup>; laterType?: RoleNotes['laterType'] } {
  const first = roundTypes(round, options.taxonomy.categories, LATER_TYPES)[0];
  const change: Partial<PracticeSetup> = {};
  if (first && !first.later && first.id !== setup.type) {
    change.type = first.id;
    if (setup.source.kind === 'category' || setup.source.kind === 'question') change.source = { kind: 'category' };
  }
  const persona = options.personas.find((p) => p.id === roundPersona(round, options.personas));
  if (persona) Object.assign(change, { persona: persona.id, pushback: persona.pushback });
  return { change, laterType: first?.later ? { name: first.name, later: first.later } : undefined };
}

/**
 * The setup for practicing for `role` (FR-002–FR-005): its level, the type and interviewer the
 * round names, and the role itself. Every field stays editable afterwards.
 */
export function applyRole(setup: PracticeSetup, options: SetupOptions, role: RoleFacts, round: string | undefined): { setup: PracticeSetup; notes: RoleNotes } {
  const hints = round ? roundHints(round, setup, options) : { change: {} };
  const next: PracticeSetup = { ...setup, ...hints.change, level: levelFor(role, setup, options), role: round ? { slug: role.slug, round } : { slug: role.slug } };
  const level = role.level && next.level === role.level.id ? role.level.status : 'none';
  return { setup: next, notes: { level, laterType: hints.laterType } };
}

/** General practice: the role is dropped, every other choice is kept (FR-006). */
export function clearRole(setup: PracticeSetup): PracticeSetup {
  const { role: _role, ...rest } = setup;
  return rest;
}
