import { ApiErrorSchema, HealthSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import { emptyContent, fakeAi } from '../test-helpers.ts';

const app = createApp({ env: {}, homeDir: '/nonexistent-home', content: await emptyContent(), ai: await fakeAi() });

describe('GET /api/health', () => {
  it('reports that the server is running and its version', async () => {
    const res = await app.request('/api/health');

    expect(res.status).toBe(200);
    expect(HealthSchema.parse(await res.json())).toEqual({ status: 'ok', version: '0.1.0' });
  });
});

describe('host check (DNS rebinding)', () => {
  it.each(['127.0.0.1:4317', 'localhost:5173', '[::1]:4317'])('accepts the local host %s', async (host) => {
    const res = await app.request(`http://${host}/api/health`);

    expect(res.status).toBe(200);
  });

  it('rejects any other host with 403', async () => {
    const res = await app.request('http://evil.example:4317/api/settings/library', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ path: '/tmp/x' }),
    });

    expect(res.status).toBe(403);
    expect(ApiErrorSchema.parse(await res.json()).error.code).toBe('forbidden_host');
  });
});

describe('unknown API routes', () => {
  it('answer 404 with a structured not_found error', async () => {
    const res = await app.request('/api/nope');

    expect(res.status).toBe(404);
    expect(ApiErrorSchema.parse(await res.json()).error.code).toBe('not_found');
  });
});
