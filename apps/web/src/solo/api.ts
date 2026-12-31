import {
  CodeSavedSchema,
  type SoloCreateRequest,
  SoloAttemptViewSchema,
  SoloProblemsViewSchema,
  SoloProblemViewSchema,
  type SoloRunRequest,
  SoloRunResponseSchema,
  type SoloSaveRequest,
  type SoloTimer,
} from '@interview-prep/shared';
import { jsonBody, request } from '../api/request.ts';

/** Client for solo coding practice (specs/036-coding-practice-mode/contracts/api.md). */
const attemptUrl = (id: string) => `/api/solo/attempts/${encodeURIComponent(id)}`;

export const getProblems = () => request(SoloProblemsViewSchema, '/api/solo/problems');
export const getProblem = (id: string) => request(SoloProblemViewSchema, `/api/solo/problems/${encodeURIComponent(id)}`);
export const createAttempt = (body: SoloCreateRequest) => request(SoloAttemptViewSchema, '/api/solo/attempts', jsonBody('POST', body));
export const getAttempt = (id: string) => request(SoloAttemptViewSchema, attemptUrl(id));
export const saveAttemptCode = (id: string, body: SoloSaveRequest) => request(CodeSavedSchema, `${attemptUrl(id)}/code`, jsonBody('PUT', body));
export const setAttemptTimer = (id: string, timer: SoloTimer) => request(SoloAttemptViewSchema, `${attemptUrl(id)}/timer`, jsonBody('PUT', { timer }));
export const runAttempt = (id: string, body: SoloRunRequest) => request(SoloRunResponseSchema, `${attemptUrl(id)}/run`, jsonBody('POST', body));
export const attemptAction = (id: string, action: 'hints' | 'approach' | 'reference' | 'review', elapsedMs = 0) =>
  request(SoloAttemptViewSchema, `${attemptUrl(id)}/${action}`, jsonBody('POST', { elapsedMs }));
