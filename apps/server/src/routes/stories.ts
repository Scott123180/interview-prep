import { draftFromReport, RehearseRequestSchema, StoryCreateSchema, StoryInputSchema, STORY_CATEGORIES, StrengthRequestSchema, storiesThatFit, type StoryDraft, type FeedbackView } from '@interview-prep/shared';
import { type Context, Hono } from 'hono';
import type { ContentLibrary } from '../content/index.ts';
import type { FeedbackService } from '../feedback/index.ts';
import type { PracticeService } from '../practice/index.ts';
import { BankError, practicedQuestionIds } from '../questionBank/index.ts';
import { rehearsalSetup, type StoryService } from '../stories/index.ts';
import { body, formBody, respond } from './handlers.ts';

export interface StoryRouteDeps {
  stories: StoryService;
  content: ContentLibrary;
  feedback: Pick<FeedbackService, 'view'>;
  practice: Pick<PracticeService, 'create'>;
}

const notFound = (message: string) => new BankError('not_found', message, 404);

/** The prefill of "Save as story" from one graded question (D-304). */
function draftOf(view: FeedbackView, number: number, content: ContentLibrary): StoryDraft {
  const question = view.report?.questions.find((q) => q.number === number);
  if (!view.report || !question) throw notFound('This session has no graded question with that number.');
  const snapshot = content.snapshot();
  const known = snapshot.questionsById.get(question.id);
  const subcategory = known && (STORY_CATEGORIES as readonly string[]).includes(known.category) ? known.subcategory : null;
  const level = view.session.setup.level;
  const track = (['em', 'ic'] as const).find((t) => snapshot.scale.tracks[t].levels.some((l) => l.id === level));
  const answers = view.session.transcript.filter((e) => e.kind === 'answer' && e.question === number).map((e) => e.text);
  const input = draftFromReport({ question: { title: question.title, outline: question.outline, answers }, subcategory, track, role: view.session.setup.role?.slug ?? null });
  return { input, source: 'feedback', sourceRef: view.session.id, from: `${view.session.labels.type} mock, ${view.session.startedAt.slice(0, 10)}` };
}

/** The story bank (specs/019-story-bank/contracts/api.md). */
export function storyRoutes(deps: StoryRouteDeps): Hono {
  const { stories, content } = deps;
  const slug = (c: Context) => c.req.param('slug')!;
  return new Hono()
    .get('/stories', (c) => respond(c, async () => c.json(await stories.bank())))
    .get('/stories/draft', (c) =>
      respond(c, async () => {
        const session = c.req.query('session') ?? '';
        const number = Number(c.req.query('question'));
        const view = await deps.feedback.view(session).catch(() => undefined);
        if (!view || !Number.isInteger(number)) throw notFound(`There is no graded session "${session}".`);
        return c.json(draftOf(view, number, content));
      }),
    )
    .get('/stories/fit', (c) =>
      respond(c, async () => {
        const question = content.snapshot().questionsById.get(c.req.query('question') ?? '');
        if (!question) throw notFound('There is no such question.');
        return c.json({ stories: storiesThatFit(await stories.list(), { subcategory: question.subcategory, tags: question.tags }) });
      }),
    )
    .post('/stories', (c) =>
      respond(c, async () => {
        const json = await formBody(c, StoryCreateSchema);
        return c.json(await stories.create(json.input, { source: json.source, sourceRef: json.sourceRef }), 201);
      }),
    )
    .get('/stories/:slug', (c) => respond(c, async () => c.json(await stories.get(slug(c)))))
    .put('/stories/:slug', (c) => respond(c, async () => c.json(await stories.update(slug(c), await formBody(c, StoryInputSchema)))))
    .put('/stories/:slug/strength', (c) => respond(c, async () => c.json(await stories.setStrength(slug(c), (await body(c, StrengthRequestSchema, 422)).strength))))
    .delete('/stories/:slug', (c) => respond(c, async () => c.json(await stories.remove(slug(c)))))
    .post('/stories/:slug/rehearse', (c) =>
      respond(c, async () => {
        const request = await body(c, RehearseRequestSchema);
        const story = (await stories.get(slug(c))).story;
        const choice = rehearsalSetup(story, content.snapshot(), await practicedQuestionIds(content.roots().libraryDir), request);
        if (!choice) throw new BankError('validation_failed', 'There is no behavioral or people-management question to ask. Add one in the question bank.', 422);
        return c.json({ session: await deps.practice.create(choice.setup), fallback: choice.fallback, competency: choice.competency }, 201);
      }),
    );
}
