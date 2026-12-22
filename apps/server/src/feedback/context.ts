import type { Question, Rubric, Scale, SessionView, Track, TranscriptEntry } from '@interview-prep/shared';
import { type RoleValues, valuesFor, withCompanyValues } from './companyValues.ts';
import { chooseRubric } from './rubricChoice.ts';
import type { GradingStory } from './storyPoints.ts';

/** One question the candidate answered, with what the grader needs about it. */
export interface AnsweredQuestion {
  number: number;
  id: string;
  title: string;
  signals: string[];
  rubric: string | undefined;
  /** Every transcript entry of this question (questions, follow-ups, answers). */
  entries: TranscriptEntry[];
  /** The candidate's answers only, in order. */
  answers: string[];
}

export interface Blocked {
  code: 'session_active' | 'nothing_to_grade' | 'no_rubric';
  message: string;
}

export interface GradingContext {
  view: SessionView;
  answered: AnsweredQuestion[];
  level: { id: string; name: string; summary: string; track: Track | undefined };
  rubric: Rubric | undefined;
  blocked: Blocked | null;
  /** The company values this session is graded with (018); undefined when none apply. */
  values?: RoleValues | undefined;
  /** The story this session rehearsed and its key points (019); undefined otherwise or when the story is gone. */
  story?: GradingStory | undefined;
}

/** The parts of the content snapshot grading reads. */
export interface ContentFacts {
  rubrics: readonly Rubric[];
  questionsById: ReadonlyMap<string, Pick<Question, 'signals' | 'rubric'>>;
  scale: Scale;
}

function answeredQuestions(view: SessionView, content: ContentFacts): AnsweredQuestion[] {
  return view.questions.flatMap(({ id, title }, i) => {
    const entries = view.transcript.filter((e) => e.question === i + 1);
    const answers = entries.filter((e) => e.kind === 'answer').map((e) => e.text);
    if (answers.length === 0) return [];
    const question = content.questionsById.get(id);
    return [{ number: i + 1, id, title, signals: question?.signals ?? [], rubric: question?.rubric, entries, answers }];
  });
}

function levelOf(view: SessionView, scale: Scale): GradingContext['level'] {
  for (const track of ['em', 'ic'] as const) {
    const level = scale.tracks[track].levels.find((l) => l.id === view.setup.level);
    if (level) return { id: level.id, name: level.name, summary: level.summary, track };
  }
  return { id: view.setup.level, name: view.labels.level, summary: '', track: undefined };
}

function blockedBy(view: SessionView, answered: AnsweredQuestion[], rubric: Rubric | undefined): Blocked | null {
  if (view.status === 'active') return { code: 'session_active', message: 'This interview is still running. End it to get your report.' };
  if (answered.length === 0) return { code: 'nothing_to_grade', message: 'Nothing to grade: no question was answered in this session.' };
  if (!rubric) return { code: 'no_rubric', message: `No rubric grades ${view.labels.type} interviews. Add one in rubrics/ in your library.` };
  return null;
}

/** What grading a session needs, and why it cannot be graded yet if so (FR-003, edge cases). */
export function gradingContext(view: SessionView, content: ContentFacts, roleValues?: RoleValues, story?: GradingStory): GradingContext {
  const answered = answeredQuestions(view, content);
  const level = levelOf(view, content.scale);
  const chosen = chooseRubric(content.rubrics, { type: view.setup.type, track: level.track, questionRubrics: answered.map((q) => q.rubric) });
  const values = valuesFor(view, roleValues);
  const rubric = chosen && values ? withCompanyValues(chosen, values) : chosen;
  return { view, answered, level, rubric, blocked: blockedBy(view, answered, rubric), values, story };
}
