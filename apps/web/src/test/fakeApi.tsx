import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { vi } from 'vitest';

/** Test-only fake API (stubbed `fetch`) and a router render helper for screen tests. */

export interface Call {
  method: string;
  url: string;
  body?: unknown;
}

/** A reply: JSON (`body`, status 200 unless given) or NDJSON `lines`, optionally held until `gate` resolves. */
export type Reply = { status?: number; body?: unknown; lines?: unknown[]; gate?: Promise<void> };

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

/** Every request goes to `handler`; no reply is a 404 ApiError. */
export function stubFetch(handler: (call: Call) => Reply | undefined) {
  const calls: Call[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init?: RequestInit) => {
      const call: Call = { method: init?.method ?? 'GET', url: input, body: typeof init?.body === 'string' ? JSON.parse(init.body) : (init?.body ?? undefined) };
      calls.push(call);
      const reply = handler(call);
      if (reply?.lines) return ndjson(reply.lines, reply.gate);
      await reply?.gate;
      const payload = reply?.body ?? { error: { code: 'not_found', message: `No route for ${call.method} ${input}.` } };
      return new Response(JSON.stringify(payload), { status: reply?.status ?? (reply ? 200 : 404), headers: { 'content-type': 'application/json' } });
    }),
  );
  return calls;
}

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location" data-state={JSON.stringify(location.state ?? null)}>{`${location.pathname}${location.search}`}</div>;
}

export function renderRoute(entry: string | { pathname: string; state: unknown }, route: string, element: ReactNode) {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path={route} element={element} />
        <Route path="*" element={<p>Elsewhere</p>} />
      </Routes>
      <LocationProbe />
    </MemoryRouter>,
  );
  return { user };
}
