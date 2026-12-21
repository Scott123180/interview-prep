import { ApiErrorSchema, type FieldError } from '@interview-prep/shared';
import type { z } from 'zod';

/** A failed request in plain language; `fields` lists form fields to mark invalid. */
export interface RequestError {
  code: string;
  message: string;
  field?: string;
  fields?: FieldError[];
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: RequestError };

export const UNREACHABLE: RequestError = {
  code: 'unreachable',
  message: 'The app server is not responding. Start it with npm run dev and try again.',
};

const BAD_RESPONSE: RequestError = { code: 'bad_response', message: 'The app server sent an unexpected response.' };

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

/** Fetch JSON and check it with `schema`; every failure becomes a RequestError. */
export async function request<S extends z.ZodType>(schema: S, url: string, init?: RequestInit): Promise<Result<z.output<S>>> {
  let response: Response;
  try {
    response = await (init === undefined ? fetch(url) : fetch(url, init));
  } catch {
    return { ok: false, error: UNREACHABLE };
  }
  const body = await readJson(response);
  if (response.ok) {
    const parsed = schema.safeParse(body);
    return parsed.success ? { ok: true, data: parsed.data } : { ok: false, error: BAD_RESPONSE };
  }
  const apiError = ApiErrorSchema.safeParse(body);
  return { ok: false, error: apiError.success ? apiError.data.error : UNREACHABLE };
}

/** A JSON request body with the matching header. */
export function jsonBody(method: string, body: unknown): RequestInit {
  return { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
}
