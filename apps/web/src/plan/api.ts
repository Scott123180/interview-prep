import { InboxViewSchema, type IntakeInput, IntakeViewSchema, type ItemState, PlanViewSchema, RoleListSchema, type Rules, ScaleFileSchema, TaxonomyWithCountsSchema } from '@interview-prep/shared';
import { jsonBody, request } from '../api/request.ts';

/** Client for the plan API (specs/012-prep-plan/contracts/api.md). */

export const getPlan = () => request(PlanViewSchema, '/api/plan');
export const getIntake = () => request(IntakeViewSchema, '/api/plan/intake');
export const buildPlan = (input: IntakeInput) => request(PlanViewSchema, '/api/plan', jsonBody('POST', input));
export const setItemStatus = (id: string, status: ItemState) => request(PlanViewSchema, `/api/plan/items/${encodeURIComponent(id)}`, jsonBody('PUT', { status }));
export const saveRules = (rules: Rules) => request(PlanViewSchema, '/api/plan/rules', jsonBody('PUT', rules));
export const undoPlanChange = (id: string) => request(PlanViewSchema, `/api/plan/changes/${encodeURIComponent(id)}/undo`, { method: 'POST' });
/** An inbox change in What changed is undone by the inbox (010); the plan view is then read again. */
export async function undoInboxChange(id: string) {
  const undone = await request(InboxViewSchema, `/api/inbox/changes/${encodeURIComponent(id)}/undo`, { method: 'POST' });
  return undone.ok ? getPlan() : undone;
}
export const getRoles = () => request(RoleListSchema, '/api/roles');
export const getScale = () => request(ScaleFileSchema, '/api/scale');
export const getTaxonomy = () => request(TaxonomyWithCountsSchema, '/api/taxonomy');
