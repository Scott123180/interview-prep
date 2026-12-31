import {
  allowsSmallTalk,
  type FeedbackTiming,
  liveFeedbackUnavailable,
  FULL_LOOP,
  LOOP_DEFAULT_MINUTES,
  type CollectionSummary,
  isCodingType,
  isDesignType,
  roundLength,
  LATER_TYPES,
  type Persona,
  type PracticeSetup,
  type Question,
  QUESTION_COUNTS,
  type RoleDetail,
  type Scale,
  SESSION_MINUTES,
  type SessionLength,
  type TaxonomyWithCounts,
} from '@interview-prep/shared';
import type { RoleNotes } from './rolePrefill.ts';

/** What the setup form offers, and its defaults (FR-002 to FR-008). */
export interface SetupOptions {
  taxonomy: TaxonomyWithCounts;
  scale: Scale;
  personas: Persona[];
  collections: CollectionSummary[];
}

export interface TypeOption {
  id: string;
  name: string;
  description?: string | undefined;
  /** The milestone it arrives in, when it is not available yet. */
  later?: string | undefined;
}

export function typeOptions(taxonomy: TaxonomyWithCounts): TypeOption[] {
  const categories = taxonomy.categories.map((c) => ({ id: c.id, name: c.name, description: c.description, later: LATER_TYPES[c.id] }));
  return [...categories, { id: FULL_LOOP, name: 'Full loop', description: 'Several rounds back to back' }];
}

export const LENGTH_OPTIONS: { label: string; length: SessionLength }[] = [
  ...QUESTION_COUNTS.map((count) => ({ label: count === 1 ? '1 question' : `${count} questions`, length: { kind: 'questions', count } as const })),
  ...SESSION_MINUTES.map((minutes) => ({ label: `${minutes} min`, length: { kind: 'minutes', minutes } as const })),
];

export const lengthKey = (length: SessionLength) => (length.kind === 'questions' ? `questions-${length.count}` : `minutes-${length.minutes}`);

const PREFERRED_LEVEL = 'senior_em';
const PREFERRED_PERSONA = 'hiring-manager';

function defaultLevel(scale: Scale): string {
  const levels = [...scale.tracks.em.levels, ...scale.tracks.ic.levels];
  return (levels.find((l) => l.id === PREFERRED_LEVEL) ?? levels[0])?.id ?? '';
}

/** The role being practiced for, with the notes shown beside it and the round chosen. */
export interface Chosen {
  detail: RoleDetail;
  notes: RoleNotes;
  round: string | undefined;
}

export interface Prefill {
  question?: Question | undefined;
  setup?: PracticeSetup | undefined;
  /** A role from the address (`?role=&round=`) or the earlier setup (011). */
  role?: { detail: RoleDetail; round: string | undefined } | undefined;
  /** A type from the address (`?type=`, plan links in 012). */
  type?: string | undefined;
}

/** The interviewers offered: general personas, and research personas only for their own role (018, D-291). */
export function personasFor(personas: readonly Persona[], roleSlug: string | undefined): Persona[] {
  return personas.filter((p) => p.role === undefined || p.role === roleSlug);
}

/** The interviewer a general session starts with. */
export function generalPersona(personas: readonly Persona[]): Persona | undefined {
  const general = personasFor(personas, undefined);
  return general.find((p) => p.id === PREFERRED_PERSONA) ?? general[0];
}

/** A system design or coding round is timed by phase: a question count becomes its 45-minute base (020, 021). */
export const lengthForType = roundLength;

/** The length a type starts with: 45 minutes for rounds timed by phase and for a full loop's rounds (D-381), else 35. */
export const defaultMinutes = (type: string): 35 | 45 => (isDesignType(type) || isCodingType(type) || type === FULL_LOOP ? LOOP_DEFAULT_MINUTES : 35);

/** A question Practice can start with: its type is available, and a coding problem has tests (021). */
const practicable = (q: Question, available: readonly { id: string }[]) => available.some((t) => t.id === q.category) && (!isCodingType(q.category) || q.coding !== undefined);

/** The form's starting values: an earlier setup, a question to practice, or the defaults. */
export function defaultSetup(options: SetupOptions, prefill: Prefill = {}): PracticeSetup {
  if (prefill.setup) return prefill.setup;
  const available = typeOptions(options.taxonomy).filter((t) => !t.later);
  const persona = generalPersona(options.personas);
  const q = prefill.question;
  const practiceQuestion = q && practicable(q, available) ? q : undefined;
  const type = practiceQuestion?.category ?? available.find((t) => t.id === prefill.type)?.id ?? available[0]?.id ?? '';
  return {
    type,
    level: defaultLevel(options.scale),
    persona: persona?.id ?? '',
    pushback: persona?.pushback ?? 'medium',
    source: practiceQuestion ? { kind: 'question', question: practiceQuestion.id } : { kind: 'category' },
    length: { kind: 'minutes', minutes: defaultMinutes(type) },
    feedback: 'end',
  };
}

/** The feedback timing a type keeps: notes and hints only for conversation interviews (029, D-475). */
export function feedbackFor(type: string, feedback: FeedbackTiming): FeedbackTiming {
  return liveFeedbackUnavailable(type, type === FULL_LOOP) ? 'end' : feedback;
}

/** Small talk (028): offered before conversation interviews, and for a loop when its first round is one (D-463, D-466). */
export function smallTalkOffered(type: string, firstRoundType: string | null | undefined): boolean {
  return type === FULL_LOOP ? firstRoundType != null && allowsSmallTalk(firstRoundType) : allowsSmallTalk(type);
}
