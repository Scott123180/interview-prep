import { FeedbackViewSchema, type GradeEvent, GradeEventSchema } from '@interview-prep/shared';
import { postNdjson } from '../api/ndjson.ts';
import { type RequestError, request, type Result } from '../api/request.ts';

/** Client for the feedback API (specs/007-feedback-report/contracts/api.md). */

const feedbackUrl = (id: string) => `/api/sessions/${encodeURIComponent(id)}/feedback`;

const LOST: RequestError = { code: 'unreachable', message: 'The connection to the app server was lost while grading. Grading goes on; reload the page to see the report.' };

export const getFeedback = (id: string) => request(FeedbackViewSchema, feedbackUrl(id));

/** Start (or join) grading and pass each progress event to `onEvent` (D-097). */
export function streamGrade(id: string, replace: boolean, onEvent: (event: GradeEvent) => void): Promise<Result<null>> {
  return postNdjson(feedbackUrl(id), replace ? { replace: true } : {}, GradeEventSchema, onEvent, LOST);
}
