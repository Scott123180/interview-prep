import {
  type ConfirmItem,
  type FindingAction,
  type FindingKind,
  type ResearchEvent,
  ResearchEventSchema,
  ResearchQuestionsPreviewSchema,
  ResearchQuestionsResultSchema,
  ResearchViewSchema,
} from '@interview-prep/shared';
import { postNdjson } from '../../api/ndjson.ts';
import { jsonBody, type RequestError, request } from '../../api/request.ts';

/** Client for the research API (specs/018-company-research/contracts/api.md). */

const LOST: RequestError = { code: 'lost', message: 'The connection to the app server was lost. Research keeps going; come back to this tab to see the brief.' };
const url = (slug: string) => `/api/roles/${encodeURIComponent(slug)}/research`;

export const getResearch = (slug: string) => request(ResearchViewSchema, url(slug));
export const startResearch = (slug: string, onEvent: (event: ResearchEvent) => void) => postNdjson(url(slug), {}, ResearchEventSchema, onEvent, LOST);
export const actOnFinding = (slug: string, kind: FindingKind, action: FindingAction) => request(ResearchViewSchema, `${url(slug)}/suggestions/${kind}`, jsonBody('PUT', { action }));
export const getReportedQuestions = (slug: string) => request(ResearchQuestionsPreviewSchema, `${url(slug)}/questions`);
export const confirmReportedQuestions = (slug: string, items: ConfirmItem[]) => request(ResearchQuestionsResultSchema, `${url(slug)}/questions`, jsonBody('POST', { items }));
