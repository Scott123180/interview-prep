import { RehearseResultSchema, StoryBankViewSchema, StoryDeletedSchema, StoryDraftSchema, StoryFitListSchema, type StoryInputDraft, type StorySource, StoryViewSchema } from '@interview-prep/shared';
import { jsonBody, request } from '../api/request.ts';

/** Client for the story bank API (specs/019-story-bank/contracts/api.md). */

const storyUrl = (slug: string) => `/api/stories/${encodeURIComponent(slug)}`;

export const getBank = () => request(StoryBankViewSchema, '/api/stories');
export const getStory = (slug: string) => request(StoryViewSchema, storyUrl(slug));
export const getDraft = (session: string, question: string) => request(StoryDraftSchema, `/api/stories/draft?${new URLSearchParams({ session, question }).toString()}`);
export const getFit = (question: string) => request(StoryFitListSchema, `/api/stories/fit?${new URLSearchParams({ question }).toString()}`);
export const createStory = (input: StoryInputDraft, meta: { source?: StorySource; sourceRef?: string } = {}) => request(StoryViewSchema, '/api/stories', jsonBody('POST', { input, ...meta }));
export const updateStory = (slug: string, input: StoryInputDraft) => request(StoryViewSchema, storyUrl(slug), jsonBody('PUT', input));
export const setStoryStrength = (slug: string, strength: number) => request(StoryViewSchema, `${storyUrl(slug)}/strength`, jsonBody('PUT', { strength }));
export const deleteStory = (slug: string) => request(StoryDeletedSchema, storyUrl(slug), { method: 'DELETE' });
export const rehearseStory = (slug: string) => request(RehearseResultSchema, `${storyUrl(slug)}/rehearse`, jsonBody('POST', {}));
