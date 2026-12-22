import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { vi } from 'vitest';
import { collections, personas, question, scale, taxonomy } from './fixtures.ts';

/** Test-only fake API and render helper for the practice screens. */

export interface Call {
  method: string;
  url: string;
  body?: unknown;
}

/** A reply: JSON (`body`), or NDJSON lines (`lines`), optionally held until `gate` resolves. */
export type Reply = { status?: number; body?: unknown; lines?: unknown[]; gate?: Promise<void> };
export type Handler = (call: Call) => Reply | undefined;

function ndjson(lines: unknown[], gate?: Promise<void>): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const [first, ...rest] = lines;
      if (first !== undefined) controller.enqueue(encoder.encode(`${JSON.stringify(first)}\n`));
      await gate;
      for (const line of rest) controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
      controller.close();
    },
  });
  return new Response(body, { status: 200, headers: { 'content-type': 'application/x-ndjson' } });
}

const reads: Record<string, unknown> = {
  '/api/taxonomy': taxonomy,
  '/api/scale': scale,
  '/api/personas': { personas },
  '/api/collections': { collections },
  '/api/questions': { questions: [question(), question({ id: 'manager', title: 'Disagreeing with your manager' })], total: 2 },
};

export function stubApi(handler: Handler = () => undefined, overrides: Record<string, unknown> = {}) {
  const calls: Call[] = [];
  const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
    const call: Call = { method: init?.method ?? 'GET', url: input, body: typeof init?.body === 'string' ? JSON.parse(init.body) : (init?.body ?? undefined) };
    calls.push(call);
    const reply = handler(call);
    if (reply?.lines) return ndjson(reply.lines, reply.gate);
    await reply?.gate;
    const path = new URL(input, 'http://app').pathname;
    const body = reply ? reply.body : call.method === 'GET' ? (overrides[path] ?? reads[path]) : undefined;
    const status = reply?.status ?? (body === undefined ? 404 : 200);
    const payload = body ?? { error: { code: 'not_found', message: `No route for ${call.method} ${input}.` } };
    return new Response(JSON.stringify(payload), { status, headers: { 'content-type': 'application/json' } });
  });
  vi.stubGlobal('fetch', fetchMock);
  return { calls, fetchMock };
}

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location" data-state={JSON.stringify(location.state ?? null)}>{`${location.pathname}${location.search}`}</div>;
}

export function renderAt(path: string | { pathname: string; search?: string; state: unknown }, route: string, element: ReactNode, user = userEvent.setup()) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={route} element={element} />
        <Route path="*" element={<p>Elsewhere</p>} />
      </Routes>
      <LocationProbe />
    </MemoryRouter>,
  );
  return { user };
}
