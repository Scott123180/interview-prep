import { DeletedCollectionSchema as Schema } from '@interview-prep/shared';
import { describe, expect, it, vi } from 'vitest';
import { request } from './request.ts';

function stubFetch(response: Response | Error) {
  const fetchMock = vi.fn(async () => (response instanceof Error ? Promise.reject(response) : response));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('request', () => {
  it('returns the body parsed by the schema', async () => {
    const fetchMock = stubFetch(json({ id: 'a' }));

    const result = await request(Schema, '/api/x', { method: 'POST' });

    expect(result).toEqual({ ok: true, data: { id: 'a' } });
    expect(fetchMock).toHaveBeenCalledWith('/api/x', { method: 'POST' });
  });

  it('passes an API error through, with its field errors', async () => {
    const error = { code: 'validation_failed', message: 'Fix the highlighted fields.', fields: [{ field: 'text', message: 'Required.' }] };
    stubFetch(json({ error }, 422));

    expect(await request(Schema, '/api/x')).toEqual({ ok: false, error });
  });

  it('reports an unreachable server when fetch fails', async () => {
    stubFetch(new TypeError('Failed to fetch'));

    const result = await request(Schema, '/api/x');

    expect(result.ok === false && result.error.code).toBe('unreachable');
  });

  it('reports an unexpected response body', async () => {
    stubFetch(json({ nope: true }));

    const result = await request(Schema, '/api/x');

    expect(result.ok === false && result.error.code).toBe('bad_response');
  });

  it('reports a non-JSON error body as unreachable', async () => {
    stubFetch(new Response('<html>', { status: 502 }));

    const result = await request(Schema, '/api/x');

    expect(result.ok === false && result.error.code).toBe('unreachable');
  });
});
