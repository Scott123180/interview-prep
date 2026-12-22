import { PicksViewSchema } from '@interview-prep/shared';
import { jsonBody, request } from '../api/request.ts';

/** Client for the coach's pick (specs/013-today-and-picks/contracts/api.md). */
export const getPicks = () => request(PicksViewSchema, '/api/picks');
export const refreshPicks = (force = false) => request(PicksViewSchema, '/api/picks/refresh', jsonBody('POST', { force }));
export const setNotToday = (key: string) => request(PicksViewSchema, '/api/picks/not-today', jsonBody('POST', { key }));
