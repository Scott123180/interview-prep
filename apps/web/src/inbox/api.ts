import { type AddItemRequest, InboxViewSchema, QuestionsPreviewSchema } from '@interview-prep/shared';
import { jsonBody, request } from '../api/request.ts';

/** Client for the inbox API (specs/010-context-inbox/contracts/api.md). */

const itemUrl = (id: string) => `/api/inbox/items/${encodeURIComponent(id)}`;
const suggestionUrl = (id: string, sid: string) => `${itemUrl(id)}/suggestions/${encodeURIComponent(sid)}`;
const post = (url: string, body?: unknown) => request(InboxViewSchema, url, body === undefined ? { method: 'POST' } : jsonBody('POST', body));

export const getInbox = () => request(InboxViewSchema, '/api/inbox');
export const addItem = (body: AddItemRequest) => post('/api/inbox/items', body);
export const extractItem = (id: string) => post(`${itemUrl(id)}/extract`);
export const setItemRole = (id: string, role: string | null) => request(InboxViewSchema, `${itemUrl(id)}/role`, jsonBody('PUT', { role }));
export const setItemDismissed = (id: string, dismissed: boolean) => request(InboxViewSchema, `${itemUrl(id)}/dismissed`, jsonBody('PUT', { dismissed }));
export const applySuggestion = (id: string, sid: string, edit?: Record<string, unknown>) => post(`${suggestionUrl(id, sid)}/apply`, edit ? { edit } : {});
export const dismissSuggestion = (id: string, sid: string) => post(`${suggestionUrl(id, sid)}/dismiss`);
export const restoreSuggestion = (id: string, sid: string) => post(`${suggestionUrl(id, sid)}/restore`);
export const undoChange = (change: string) => post(`/api/inbox/changes/${encodeURIComponent(change)}/undo`);
export const getQuestionsPreview = (id: string, sid: string) => request(QuestionsPreviewSchema, `${suggestionUrl(id, sid)}/preview`);
export const markImported = (id: string, sid: string, collection: string) => post(`${suggestionUrl(id, sid)}/imported`, { collection });
