import { FULL_LOOP, LATER_TYPES, type PracticeSetup, type Role, roundPersona, roundTypes } from '@interview-prep/shared';
import { generalPersona, personasFor, type SetupOptions } from './setupForm.ts';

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

/**
 * The type and interviewer the round names (research R4); without a named interviewer, the role's
 * research persona (018, D-291). Unchanged when there is neither.
 */
function roundHints(round: string | undefined, setup: PracticeSetup, options: SetupOptions, slug: string): { change: Partial<PracticeSetup>; laterType?: RoleNotes['laterType'] } {
  const first = round ? roundTypes(round, options.taxonomy.categories, LATER_TYPES)[0] : undefined;
  const change: Partial<PracticeSetup> = {};
  // A full loop keeps its type: each of its rounds gets its own type and interviewer (023).
  if (setup.type === FULL_LOOP) return { change };
  if (first && !first.later && first.id !== setup.type) {
    change.type = first.id;
    if (setup.source.kind === 'category' || setup.source.kind === 'question') change.source = { kind: 'category' };
  }
  const available = personasFor(options.personas, slug);
  const named = round ? available.find((p) => p.id === roundPersona(round, available)) : undefined;
  // Another role's research persona is not offered here: fall back to a general one.
  const kept = available.some((p) => p.id === setup.persona) ? undefined : generalPersona(options.personas);
  const persona = named ?? available.find((p) => p.role === slug) ?? kept;
  if (persona) Object.assign(change, { persona: persona.id, pushback: persona.pushback });
  return { change, laterType: first?.later ? { name: first.name, later: first.later } : undefined };
}

/**
 * The setup for practicing for `role` (FR-002–FR-005): its level, the type and interviewer the
 * round names, and the role itself. Every field stays editable afterwards.
 */
export function applyRole(setup: PracticeSetup, options: SetupOptions, role: RoleFacts, round: string | undefined): { setup: PracticeSetup; notes: RoleNotes } {
  const hints = roundHints(round, setup, options, role.slug);
  const next: PracticeSetup = { ...setup, ...hints.change, level: levelFor(role, setup, options), role: round ? { slug: role.slug, round } : { slug: role.slug } };
  const level = role.level && next.level === role.level.id ? role.level.status : 'none';
  return { setup: next, notes: { level, laterType: hints.laterType } };
}

/** General practice: the role is dropped, every other choice is kept (FR-006) but a role's own research persona (018). */
export function clearRole(setup: PracticeSetup, options?: SetupOptions): PracticeSetup {
  const { role: _role, ...rest } = setup;
  const tied = options?.personas.find((p) => p.id === setup.persona)?.role !== undefined;
  const persona = tied ? generalPersona(options!.personas) : undefined;
  return persona ? { ...rest, persona: persona.id, pushback: persona.pushback } : rest;
}
