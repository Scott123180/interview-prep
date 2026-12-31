import { CodeSavedSchema, type CodeSaveRequest, HintResponseSchema, RunResponseSchema, type RunRequest, RuntimesViewSchema, SessionViewSchema } from '@interview-prep/shared';
import { jsonBody, request } from '../api/request.ts';

/** Client for the coding round API (specs/021-coding-round/contracts/api.md). */
const sessionUrl = (id: string) => `/api/sessions/${encodeURIComponent(id)}`;

export const saveCode = (id: string, body: CodeSaveRequest) => request(CodeSavedSchema, `${sessionUrl(id)}/code`, jsonBody('PUT', body));
export const runCode = (id: string, body: RunRequest) => request(RunResponseSchema, `${sessionUrl(id)}/run`, jsonBody('POST', body));
export const requestHint = (id: string) => request(HintResponseSchema, `${sessionUrl(id)}/hints`, jsonBody('POST', {}));
export const nudge = (id: string) => request(SessionViewSchema, `${sessionUrl(id)}/nudge`, jsonBody('POST', {}));
export const getRuntimes = () => request(RuntimesViewSchema, '/api/coding/runtimes');
/** Settings › Code runner (033): look for the container tool and the images again. */
export const checkRuntimes = () => request(RuntimesViewSchema, '/api/coding/check', jsonBody('POST', {}));
/** Settings › Code runner (033): set up every image that is not ready; poll getRuntimes for progress. */
export const setUpLanguages = () => request(RuntimesViewSchema, '/api/coding/setup', jsonBody('POST', {}));
