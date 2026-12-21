import type { ApiError, ApiErrorCode, FieldError } from '@interview-prep/shared';

/** Build the JSON body for an API error response; `fields` lists invalid form fields. */
export function apiError(code: ApiErrorCode, message: string, field?: string, fields?: FieldError[]): ApiError {
  return { error: { code, message, ...(field === undefined ? {} : { field }), ...(fields === undefined ? {} : { fields }) } };
}
