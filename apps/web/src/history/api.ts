import { AttemptListSchema, FeedbackViewSchema, HistoryListSchema, SessionDeletedSchema, TrendsViewSchema } from '@interview-prep/shared';
import { request } from '../api/request.ts';

/** Client for the history API (specs/008-history/contracts/api.md). */

const sessionUrl = (id: string) => `/api/sessions/${encodeURIComponent(id)}`;

/** `search` is the page's own query string (same parameter names). */
export const getHistory = (search: string) => request(HistoryListSchema, `/api/history${search ? `?${search}` : ''}`);

/** The session page reads 007's feedback view: session, transcript, scratchpad and report (D-111). */
export const getSession = (id: string) => request(FeedbackViewSchema, `${sessionUrl(id)}/feedback`);

export const deleteSession = (id: string) => request(SessionDeletedSchema, sessionUrl(id), { method: 'DELETE' });

export const getAttempts = (questionId: string) => request(AttemptListSchema, `/api/questions/${encodeURIComponent(questionId)}/attempts`);

/** History's Trends tab (specs/022-trends/contracts/api.md). */
export const getTrends = () => request(TrendsViewSchema, '/api/trends');
