import type { ApiError, ApiErrorCode } from '@interview-prep/shared';

/** Build the JSON body for an API error response. */
export function apiError(code: ApiErrorCode, message: string, field?: string): ApiError {
  return { error: field === undefined ? { code, message } : { code, message, field } };
}
