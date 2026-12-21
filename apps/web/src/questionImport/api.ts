import { type ConfirmRequest, type ImportFile, ImportResultSchema, PreviewResponseSchema, TaxonomyWithCountsSchema } from '@interview-prep/shared';
import { jsonBody, request } from '../api/request.ts';

/** Client for the import API (004) and the taxonomy it picks categories from (002). */

export const getTaxonomy = () => request(TaxonomyWithCountsSchema, '/api/taxonomy');
export const previewImport = (files: ImportFile[]) => request(PreviewResponseSchema, '/api/import/preview', jsonBody('POST', { files }));
export const confirmImport = (body: ConfirmRequest) => request(ImportResultSchema, '/api/import', jsonBody('POST', body));
