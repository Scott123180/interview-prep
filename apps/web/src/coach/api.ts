import {
  type CoachContextRequest,
  type CoachEvent,
  CoachDeletedSchema,
  CoachEventSchema,
  CoachHomeSchema,
  type CoachSend,
  type CoachStart,
  CoachStoppedSchema,
  ContextSummarySchema,
  ConversationViewSchema,
} from '@interview-prep/shared';
import { postNdjson } from '../api/ndjson.ts';
import { jsonBody, type RequestError, request } from '../api/request.ts';

/** Client for the coach API (specs/015-coach-chat/contracts/api.md). */

const LOST: RequestError = { code: 'lost', message: 'The connection to the app server was lost during the reply. Your message is saved; open the conversation again to continue.' };
const url = (id: string) => `/api/coach/conversations/${encodeURIComponent(id)}`;
const proposalUrl = (id: string, pid: string, action: string) => `${url(id)}/proposals/${encodeURIComponent(pid)}/${action}`;

export const getHome = () => request(CoachHomeSchema, '/api/coach');
export const getConversation = (id: string) => request(ConversationViewSchema, url(id));
export const getContext = (input: CoachContextRequest) => request(ContextSummarySchema, '/api/coach/context', jsonBody('POST', input));
export const deleteConversation = (id: string) => request(CoachDeletedSchema, url(id), { method: 'DELETE' });
export const stopReply = (id: string) => request(CoachStoppedSchema, `${url(id)}/stop`, { method: 'POST' });

type OnEvent = (event: CoachEvent) => void;
export const startConversation = (input: CoachStart, onEvent: OnEvent) => postNdjson('/api/coach/conversations', input, CoachEventSchema, onEvent, LOST);
export const sendMessage = (id: string, input: CoachSend, onEvent: OnEvent) => postNdjson(`${url(id)}/messages`, input, CoachEventSchema, onEvent, LOST);
export const retryMessage = (id: string, onEvent: OnEvent) => postNdjson(`${url(id)}/retry`, {}, CoachEventSchema, onEvent, LOST);

export const applyProposal = (id: string, pid: string, basis: string) => request(ConversationViewSchema, proposalUrl(id, pid, 'apply'), jsonBody('POST', { basis }));
export const dismissProposal = (id: string, pid: string) => request(ConversationViewSchema, proposalUrl(id, pid, 'dismiss'), { method: 'POST' });
export const undoProposal = (id: string, pid: string) => request(ConversationViewSchema, proposalUrl(id, pid, 'undo'), { method: 'POST' });
