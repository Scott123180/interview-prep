import {
  ApiErrorSchema,
  CollectionListSchema,
  PersonaListSchema,
  type PracticeSetup,
  QuestionListSchema,
  QuestionSchema,
  ScaleFileSchema,
  ScratchpadSavedSchema,
  SessionViewSchema,
  TaxonomyWithCountsSchema,
  type TurnEvent,
  TurnEventSchema,
} from '@interview-prep/shared';
import { jsonBody, type RequestError, request, type Result, UNREACHABLE } from '../api/request.ts';
import { readNdjson } from './ndjson.ts';

/** Client for the practice API (specs/006-text-mock-interview/contracts/api.md). */

const sessionUrl = (id: string) => `/api/sessions/${encodeURIComponent(id)}`;

export const getTaxonomy = () => request(TaxonomyWithCountsSchema, '/api/taxonomy');
export const getScale = () => request(ScaleFileSchema, '/api/scale');
export const getPersonas = () => request(PersonaListSchema, '/api/personas');
export const getCollections = () => request(CollectionListSchema, '/api/collections');
export const getQuestion = (id: string) => request(QuestionSchema, `/api/questions/${encodeURIComponent(id)}`);
export const getQuestionsOf = (category: string) => request(QuestionListSchema, `/api/questions?${new URLSearchParams({ category }).toString()}`);

export const createSession = (setup: PracticeSetup) => request(SessionViewSchema, '/api/sessions', jsonBody('POST', setup));
export const getSession = (id: string) => request(SessionViewSchema, sessionUrl(id));
export const pauseSession = (id: string) => request(SessionViewSchema, `${sessionUrl(id)}/pause`, { method: 'POST' });
export const resumeSession = (id: string) => request(SessionViewSchema, `${sessionUrl(id)}/resume`, { method: 'POST' });
export const endSession = (id: string) => request(SessionViewSchema, `${sessionUrl(id)}/end`, { method: 'POST' });
export const saveScratchpad = (id: string, text: string) => request(ScratchpadSavedSchema, `${sessionUrl(id)}/scratchpad`, jsonBody('PUT', { text }));

const LOST: RequestError = { code: 'unreachable', message: 'The connection to the app server was lost during the reply. Your session is saved; reload the page to continue.' };

async function errorOf(response: Response): Promise<RequestError> {
  const body: unknown = await response.json().catch(() => undefined);
  const parsed = ApiErrorSchema.safeParse(body);
  return parsed.success ? parsed.data.error : UNREACHABLE;
}

/**
 * Start the interviewer's next turn and pass each event to `onEvent` as it streams (FR-013, research R1).
 * Resolves when the stream ends; a refusal before streaming comes back as an error.
 */
export async function streamTurn(id: string, answer: string | undefined, onEvent: (event: TurnEvent) => void): Promise<Result<null>> {
  let response: Response;
  try {
    response = await fetch(`${sessionUrl(id)}/turns`, jsonBody('POST', answer === undefined ? {} : { answer }));
  } catch {
    return { ok: false, error: UNREACHABLE };
  }
  if (!response.ok || !response.body) return { ok: false, error: await errorOf(response) };
  try {
    for await (const value of readNdjson(response.body)) {
      const event = TurnEventSchema.safeParse(value);
      if (event.success) onEvent(event.data);
    }
  } catch {
    return { ok: false, error: LOST };
  }
  return { ok: true, data: null };
}
