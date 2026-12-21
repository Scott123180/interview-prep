import { ApiErrorSchema, type LibrarySetting, LibrarySettingSchema } from '@interview-prep/shared';

const URL = '/api/settings/library';

export interface RequestError {
  code: string;
  message: string;
  field?: string;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: RequestError };

const UNREACHABLE: RequestError = {
  code: 'unreachable',
  message: 'The app server is not responding. Start it with npm run dev and try again.',
};

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

/** Fetch a library setting; every failure becomes a plain-language RequestError. */
async function request(init?: RequestInit): Promise<Result<LibrarySetting>> {
  let response: Response;
  try {
    response = await fetch(URL, init);
  } catch {
    return { ok: false, error: UNREACHABLE };
  }
  const body = await readJson(response);
  if (response.ok) {
    const parsed = LibrarySettingSchema.safeParse(body);
    if (parsed.success) return { ok: true, data: parsed.data };
    return { ok: false, error: { code: 'bad_response', message: 'The app server sent an unexpected response.' } };
  }
  const apiError = ApiErrorSchema.safeParse(body);
  return { ok: false, error: apiError.success ? apiError.data.error : UNREACHABLE };
}

export function getLibrary(): Promise<Result<LibrarySetting>> {
  return request();
}

export function saveLibrary(path: string): Promise<Result<LibrarySetting>> {
  return request({ method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ path }) });
}
