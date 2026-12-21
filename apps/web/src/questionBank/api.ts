import {
  CollectionListSchema,
  CollectionSummarySchema,
  ContentIssuesSchema,
  DeletedCollectionSchema,
  DeletedQuestionSchema,
  type QuestionDraft,
  QuestionListSchema,
  QuestionSchema,
  ScaleFileSchema,
  TaxonomyWithCountsSchema,
  type UpdateCollectionRequest,
} from '@interview-prep/shared';
import { jsonBody, request } from '../api/request.ts';

/** Client for the content (002) and question bank (003) API. */

const questionUrl = (id: string) => `/api/questions/${encodeURIComponent(id)}`;
const collectionUrl = (id: string) => `/api/collections/${encodeURIComponent(id)}`;

export const getQuestions = (query: Record<string, string>) => request(QuestionListSchema, `/api/questions?${new URLSearchParams(query).toString()}`);
export const getQuestion = (id: string) => request(QuestionSchema, questionUrl(id));
export const getTaxonomy = () => request(TaxonomyWithCountsSchema, '/api/taxonomy');
export const getScale = () => request(ScaleFileSchema, '/api/scale');
export const getIssues = () => request(ContentIssuesSchema, '/api/content/issues');
export const getCollections = () => request(CollectionListSchema, '/api/collections');

export const createQuestion = (draft: QuestionDraft) => request(QuestionSchema, '/api/questions', jsonBody('POST', draft));
export const updateQuestion = (id: string, draft: QuestionDraft) => request(QuestionSchema, questionUrl(id), jsonBody('PUT', draft));
export const deleteQuestion = (id: string) => request(DeletedQuestionSchema, questionUrl(id), { method: 'DELETE' });

export const createCollection = (name: string) => request(CollectionSummarySchema, '/api/collections', jsonBody('POST', { name }));
export const updateCollection = (id: string, change: UpdateCollectionRequest) => request(CollectionSummarySchema, collectionUrl(id), jsonBody('PATCH', change));
export const deleteCollection = (id: string) => request(DeletedCollectionSchema, collectionUrl(id), { method: 'DELETE' });
