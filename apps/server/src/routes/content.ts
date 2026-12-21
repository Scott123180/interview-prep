import { type PersonaList, type Question, type QuestionList, type QuestionQuery, QuestionQuerySchema } from '@interview-prep/shared';
import { Hono } from 'hono';
import { type ContentLibrary, type QueryResult, toSummary } from '../content/index.ts';
import { apiError } from '../errors.ts';

type ParsedQuery = { ok: true; query: QuestionQuery } | { ok: false; field: string; message: string };

/** Query parameters as single values; a repeated parameter or an invalid value is an error naming it. */
function parseQuery(params: Record<string, string[] | undefined>): ParsedQuery {
  const repeated = Object.keys(params).find((key) => (params[key]?.length ?? 0) > 1);
  if (repeated) return { ok: false, field: repeated, message: `Give "${repeated}" only once.` };
  const single = Object.fromEntries(Object.entries(params).map(([key, values]) => [key, values?.[0]]));
  const parsed = QuestionQuerySchema.safeParse(single);
  if (parsed.success) return { ok: true, query: parsed.data };
  const issue = parsed.error.issues[0]!;
  const field = String(issue.path[0]);
  return { ok: false, field, message: `Invalid value for "${field}": ${issue.message}` };
}

/** Membership test of a computed collection (003: "Never practiced"); undefined for other ids. */
export type SmartFilter = (collectionId: string) => Promise<((question: Question) => boolean) | undefined>;

/** The query's questions; a computed collection is applied here, file collections by the content index. */
async function listQuestions(content: ContentLibrary, query: QuestionQuery, smartFilter: SmartFilter): Promise<QueryResult> {
  const smart = query.collection === undefined ? undefined : await smartFilter(query.collection);
  if (!smart) return content.listQuestions(query);
  const result = content.listQuestions({ ...query, collection: undefined });
  return result.ok ? { ok: true, questions: result.questions.filter(smart) } : result;
}

const noSmartCollections: SmartFilter = async () => undefined;

/** Read-only content routes (specs/002-content-library/contracts/api.md; smart collections from 003). */
export function contentRoutes(content: ContentLibrary, smartFilter: SmartFilter = noSmartCollections): Hono {
  return new Hono()
    .get('/questions', async (c) => {
      const parsed = parseQuery(c.req.queries());
      const result = parsed.ok ? await listQuestions(content, parsed.query, smartFilter) : parsed;
      if (!result.ok) return c.json(apiError('invalid_request', result.message, result.field), 400);
      return c.json<QuestionList>({ questions: result.questions.map(toSummary), total: result.questions.length });
    })
    .get('/questions/:id', (c) => {
      const id = c.req.param('id');
      const question = content.getQuestion(id);
      return question ? c.json(question) : c.json(apiError('not_found', `No question with id "${id}".`), 404);
    })
    .get('/taxonomy', (c) => c.json(content.taxonomy()))
    .get('/scale', (c) => c.json(content.scale()))
    .get('/personas', (c) => {
      const personas = content.snapshot().personas.filter((p) => p.kind === 'interviewer');
      return c.json<PersonaList>({ personas: [...personas].sort((a, b) => a.name.localeCompare(b.name)) });
    })
    .get('/content/issues', (c) => c.json(content.issues()));
}
