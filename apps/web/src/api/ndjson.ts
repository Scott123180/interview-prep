import { ApiErrorSchema } from '@interview-prep/shared';
import type { z } from 'zod';
import { jsonBody, type RequestError, type Result, UNREACHABLE } from './request.ts';

/** JSON values from a newline-delimited JSON byte stream (research R1). */
export async function* readNdjson(body: ReadableStream<Uint8Array>): AsyncGenerator<unknown> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = done ? '' : lines.pop()!;
      for (const line of lines) if (line.trim()) yield JSON.parse(line);
      if (done) return;
    }
  } finally {
    reader.releaseLock();
  }
}

async function errorOf(response: Response): Promise<RequestError> {
  const body: unknown = await response.json().catch(() => undefined);
  const parsed = ApiErrorSchema.safeParse(body);
  return parsed.success ? parsed.data.error : UNREACHABLE;
}

/**
 * POST `body` as JSON and pass each NDJSON event of the answer that matches `schema` to `onEvent`.
 * Resolves when the stream ends; a refusal before streaming comes back as its ApiError, a stream
 * cut short as `lost`.
 */
export async function postNdjson<T>(url: string, body: unknown, schema: z.ZodType<T>, onEvent: (event: T) => void, lost: RequestError): Promise<Result<null>> {
  let response: Response;
  try {
    response = await fetch(url, jsonBody('POST', body));
  } catch {
    return { ok: false, error: UNREACHABLE };
  }
  if (!response.ok || !response.body) return { ok: false, error: await errorOf(response) };
  try {
    for await (const value of readNdjson(response.body)) {
      const event = schema.safeParse(value);
      if (event.success) onEvent(event.data);
    }
  } catch {
    return { ok: false, error: lost };
  }
  return { ok: true, data: null };
}
