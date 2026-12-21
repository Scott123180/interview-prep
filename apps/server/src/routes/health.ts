import type { Health } from '@interview-prep/shared';
import { Hono } from 'hono';
import pkg from '../../../../package.json' with { type: 'json' };

export const healthRoutes = new Hono().get('/health', (c) => c.json<Health>({ status: 'ok', version: pkg.version }));
