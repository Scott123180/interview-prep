import {
  AnswerNoteResponseSchema,
  CoachHintResponseSchema,
  type CoachHintRequest,
  CollectionListSchema,
  type LoopRequest,
  LoopStartedSchema,
  LoopViewSchema,
  PersonaListSchema,
  type PracticeSetup,
  QuestionListSchema,
  QuestionSchema,
  RoleDetailSchema,
  RoleListSchema,
  ScaleFileSchema,
  ScratchpadSavedSchema,
  SessionViewSchema,
  TaxonomyWithCountsSchema,
  type TurnEvent,
  TurnEventSchema,
} from '@interview-prep/shared';
import { jsonBody, type RequestError, request, type Result } from '../api/request.ts';
import { postNdjson } from '../api/ndjson.ts';

/** Client for the practice API (specs/006-text-mock-interview/contracts/api.md). */

const sessionUrl = (id: string) => `/api/sessions/${encodeURIComponent(id)}`;

export const getTaxonomy = () => request(TaxonomyWithCountsSchema, '/api/taxonomy');
export const getScale = () => request(ScaleFileSchema, '/api/scale');
export const getPersonas = () => request(PersonaListSchema, '/api/personas');
export const getCollections = () => request(CollectionListSchema, '/api/collections');
export const getQuestion = (id: string) => request(QuestionSchema, `/api/questions/${encodeURIComponent(id)}`);
export const getQuestionsOf = (category: string) => request(QuestionListSchema, `/api/questions?${new URLSearchParams({ category }).toString()}`);

/** Roles to practice for (011); the roles API of 009. */
export const getRoles = () => request(RoleListSchema, '/api/roles');
export const getRole = (slug: string) => request(RoleDetailSchema, `/api/roles/${encodeURIComponent(slug)}`);

export const createSession = (setup: PracticeSetup) => request(SessionViewSchema, '/api/sessions', jsonBody('POST', setup));
export const getSession = (id: string) => request(SessionViewSchema, sessionUrl(id));
export const pauseSession = (id: string) => request(SessionViewSchema, `${sessionUrl(id)}/pause`, { method: 'POST' });
export const resumeSession = (id: string) => request(SessionViewSchema, `${sessionUrl(id)}/resume`, { method: 'POST' });
export const endSession = (id: string) => request(SessionViewSchema, `${sessionUrl(id)}/end`, { method: 'POST' });
/** Make a phase of a system design round current (020). */
export const setRoundPhase = (id: string, phase: string) => request(SessionViewSchema, `${sessionUrl(id)}/phase`, jsonBody('POST', { phase }));
/** A coach hint during a live interview (029). */
export const requestCoachHint = (id: string, body: CoachHintRequest) => request(CoachHintResponseSchema, `${sessionUrl(id)}/coach-hints`, jsonBody('POST', body));
/** A note on one answer, with notes after each answer (029). */
export const requestAnswerNote = (id: string, answer: number) => request(AnswerNoteResponseSchema, `${sessionUrl(id)}/answer-notes`, jsonBody('POST', { answer }));
export const saveScratchpad = (id: string, text: string) => request(ScratchpadSavedSchema, `${sessionUrl(id)}/scratchpad`, jsonBody('PUT', { text }));

/** Full loops (023, specs/023-full-loop/contracts/api.md). */
const loopUrl = (id: string) => `/api/loops/${encodeURIComponent(id)}`;
export const createLoop = (body: LoopRequest) => request(LoopStartedSchema, '/api/loops', jsonBody('POST', body));
export const getLoop = (id: string) => request(LoopViewSchema, loopUrl(id));
export const startNextRound = (id: string) => request(LoopStartedSchema, `${loopUrl(id)}/next`, { method: 'POST' });

const LOST: RequestError = { code: 'unreachable', message: 'The connection to the app server was lost during the reply. Your session is saved; reload the page to continue.' };

/**
 * Start the interviewer's next turn and pass each event to `onEvent` as it streams (FR-013, research R1).
 * Resolves when the stream ends; a refusal before streaming comes back as an error.
 */
export function streamTurn(id: string, answer: string | undefined, onEvent: (event: TurnEvent) => void, recording?: string, startMs?: number): Promise<Result<null>> {
  const body = answer === undefined ? {} : { answer, ...(recording === undefined ? {} : { recording }), ...(startMs === undefined ? {} : { startMs }) };
  return postNdjson(`${sessionUrl(id)}/turns`, body, TurnEventSchema, onEvent, LOST);
}
