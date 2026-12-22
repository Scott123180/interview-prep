import { TodayViewSchema } from '@interview-prep/shared';
import { request } from '../api/request.ts';

export const getToday = () => request(TodayViewSchema, '/api/today');
