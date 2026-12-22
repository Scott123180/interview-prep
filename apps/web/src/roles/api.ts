import { HistoryListSchema, PlanViewSchema, RoleDetailSchema, RoleListSchema, type Stage, TaxonomyWithCountsSchema, type ThemesInput } from '@interview-prep/shared';
import { jsonBody, request } from '../api/request.ts';
import type { toInput } from './roleForm.ts';

/** Client for the roles API (specs/009-roles-pipeline/contracts/api.md). */

type RoleBody = ReturnType<typeof toInput>;
const roleUrl = (slug: string) => `/api/roles/${encodeURIComponent(slug)}`;

export const getRoles = () => request(RoleListSchema, '/api/roles');
/** The plan's readiness for the board (specs/013-today-and-picks/contracts/ui.md). */
export const getPlanReadiness = () => request(PlanViewSchema, '/api/plan');
export const getRole = (slug: string) => request(RoleDetailSchema, roleUrl(slug));
export const createRole = (input: RoleBody) => request(RoleDetailSchema, '/api/roles', jsonBody('POST', input));
export const updateRole = (slug: string, input: RoleBody) => request(RoleDetailSchema, roleUrl(slug), jsonBody('PUT', input));
export const setStage = (slug: string, stage: Stage) => request(RoleDetailSchema, `${roleUrl(slug)}/stage`, jsonBody('PUT', { stage }));
export const addNote = (slug: string, text: string) => request(RoleDetailSchema, `${roleUrl(slug)}/notes`, jsonBody('POST', { text }));
export const setArchived = (slug: string, archived: boolean) => request(RoleDetailSchema, `${roleUrl(slug)}/archived`, jsonBody('PUT', { archived }));
export const suggestLevel = (slug: string) => request(RoleDetailSchema, `${roleUrl(slug)}/level/suggest`, { method: 'POST' });
export const confirmLevel = (slug: string, level: string) => request(RoleDetailSchema, `${roleUrl(slug)}/level`, jsonBody('PUT', { level }));

/** Job description themes (specs/011-practice-for-role/contracts/api.md). */
export const extractThemes = (slug: string) => request(RoleDetailSchema, `${roleUrl(slug)}/themes/extract`, { method: 'POST' });
export const saveThemes = (slug: string, input: ThemesInput) => request(RoleDetailSchema, `${roleUrl(slug)}/themes`, jsonBody('PUT', input));
/** The role's sessions, newest first (008's list filtered by role). */
export const getRoleSessions = (slug: string) => request(HistoryListSchema, `/api/history?${new URLSearchParams({ role: slug }).toString()}`);
/** Category names and round words, to name each round's type (011). */
export const getTaxonomy = () => request(TaxonomyWithCountsSchema, '/api/taxonomy');
