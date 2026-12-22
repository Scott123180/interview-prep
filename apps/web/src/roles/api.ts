import { RoleDetailSchema, RoleListSchema, type Stage } from '@interview-prep/shared';
import { jsonBody, request } from '../api/request.ts';
import type { toInput } from './roleForm.ts';

/** Client for the roles API (specs/009-roles-pipeline/contracts/api.md). */

type RoleBody = ReturnType<typeof toInput>;
const roleUrl = (slug: string) => `/api/roles/${encodeURIComponent(slug)}`;

export const getRoles = () => request(RoleListSchema, '/api/roles');
export const getRole = (slug: string) => request(RoleDetailSchema, roleUrl(slug));
export const createRole = (input: RoleBody) => request(RoleDetailSchema, '/api/roles', jsonBody('POST', input));
export const updateRole = (slug: string, input: RoleBody) => request(RoleDetailSchema, roleUrl(slug), jsonBody('PUT', input));
export const setStage = (slug: string, stage: Stage) => request(RoleDetailSchema, `${roleUrl(slug)}/stage`, jsonBody('PUT', { stage }));
export const addNote = (slug: string, text: string) => request(RoleDetailSchema, `${roleUrl(slug)}/notes`, jsonBody('POST', { text }));
export const setArchived = (slug: string, archived: boolean) => request(RoleDetailSchema, `${roleUrl(slug)}/archived`, jsonBody('PUT', { archived }));
export const suggestLevel = (slug: string) => request(RoleDetailSchema, `${roleUrl(slug)}/level/suggest`, { method: 'POST' });
export const confirmLevel = (slug: string, level: string) => request(RoleDetailSchema, `${roleUrl(slug)}/level`, jsonBody('PUT', { level }));
