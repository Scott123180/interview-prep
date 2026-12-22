import { LATER_TYPES, type Persona, type PracticeSetup, type Question, type RehearseRequest, type Scale, type Story, STORY_CATEGORIES } from '@interview-prep/shared';

/** What choosing a rehearsal reads from the content. */
export interface RehearsalContent {
  questions: readonly Pick<Question, 'id' | 'category' | 'subcategory'>[];
  personas: readonly Pick<Persona, 'id' | 'kind' | 'pushback' | 'role'>[];
  scale: Scale;
}

export interface RehearsalChoice {
  setup: PracticeSetup;
  /** No question fits the story's competencies; a behavioral one is used (spec US4 scenario 2). */
  fallback: boolean;
  /** The competency the question was chosen for (or the story's first, on fallback). */
  competency: string | null;
}

const PREFERRED_LEVEL = 'senior_em';
const SENIOR = new Set(['senior_em', 'senior']);
const PERSONA = 'hiring-manager';

const practicable = (q: Pick<Question, 'category'>) => (STORY_CATEGORIES as readonly string[]).includes(q.category) && LATER_TYPES[q.category] === undefined;

/** Never practiced first, then by id. */
function firstOf<Q extends Pick<Question, 'id'>>(questions: readonly Q[], practiced: ReadonlySet<string>): Q | undefined {
  return [...questions].sort((a, b) => Number(practiced.has(a.id)) - Number(practiced.has(b.id)) || a.id.localeCompare(b.id))[0];
}

function levelFor(story: Story, scale: Scale): string {
  if (story.tracks.length === 1) {
    const levels = scale.tracks[story.tracks[0]!].levels;
    const senior = levels.find((l) => SENIOR.has(l.id)) ?? levels[Math.floor(levels.length / 2)];
    if (senior) return senior.id;
  }
  const all = [...scale.tracks.em.levels, ...scale.tracks.ic.levels];
  return (all.find((l) => l.id === PREFERRED_LEVEL) ?? all[0])?.id ?? PREFERRED_LEVEL;
}

function questionFor(story: Story, content: RehearsalContent, practiced: ReadonlySet<string>): { question: Pick<Question, 'id' | 'category'>; competency: string | null; fallback: boolean } | null {
  const usable = content.questions.filter(practicable);
  for (const competency of story.competencies) {
    const found = firstOf(usable.filter((q) => q.subcategory === competency), practiced);
    if (found) return { question: found, competency, fallback: false };
  }
  const behavioral = firstOf(usable.filter((q) => q.category === 'behavioral'), practiced) ?? firstOf(usable, practiced);
  return behavioral ? { question: behavioral, competency: story.competencies[0] ?? null, fallback: true } : null;
}

/** A one-question practice setup that rehearses the story (D-307, D-308); null when no question can be asked. */
export function rehearsalSetup(story: Story, content: RehearsalContent, practiced: ReadonlySet<string>, request: RehearseRequest = {}): RehearsalChoice | null {
  const chosen = questionFor(story, content, practiced);
  if (!chosen) return null;
  const general = content.personas.filter((p) => p.kind === 'interviewer' && p.role === undefined);
  const persona = general.find((p) => p.id === PERSONA) ?? general[0];
  const setup: PracticeSetup = {
    type: chosen.question.category, level: levelFor(story, content.scale), persona: persona?.id ?? PERSONA, pushback: persona?.pushback ?? 'medium',
    source: { kind: 'question', question: chosen.question.id }, length: { kind: 'questions', count: 1 }, feedback: 'end',
    ...(request.answerBy ? { answerBy: request.answerBy } : {}), ...(request.interviewerVoice !== undefined ? { interviewerVoice: request.interviewerVoice } : {}),
    story: { slug: story.slug },
  };
  return { setup, fallback: chosen.fallback, competency: chosen.competency };
}
