import { type AiJob, AiSettingsViewSchema, AiTestResultSchema, type JobSetting } from '@interview-prep/shared';
import { jsonBody, request } from '../api/request.ts';

/** Client for Settings › AI, per job (specs/005-llm-providers/contracts/api.md). */
const BASE = '/api/settings/ai';

export const getAi = () => request(AiSettingsViewSchema, BASE);
export const refreshAi = () => request(AiSettingsViewSchema, `${BASE}/refresh`, { method: 'POST' });
export const saveJob = (job: AiJob, setting: JobSetting) => request(AiSettingsViewSchema, `${BASE}/jobs/${job}`, jsonBody('PUT', setting));
export const testJob = (job: AiJob) => request(AiTestResultSchema, `${BASE}/jobs/${job}/test`, { method: 'POST' });
export const restoreAi = () => request(AiSettingsViewSchema, `${BASE}/restore-defaults`, { method: 'POST' });
