import type { ApiErrorCode, FieldError } from '@interview-prep/shared';

export type ErrorStatus = 400 | 404 | 409 | 413 | 422 | 500 | 502 | 503;

/** An expected failure of a question bank write, turned into an ApiError by the routes. */
export class BankError extends Error {
  readonly code: ApiErrorCode;
  readonly status: ErrorStatus;
  readonly fields: FieldError[] | undefined;

  constructor(code: ApiErrorCode, message: string, status: ErrorStatus, fields?: FieldError[]) {
    super(message);
    this.name = 'BankError';
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}

export function validationFailed(fields: FieldError[]): BankError {
  return new BankError('validation_failed', 'Fix the highlighted fields; nothing was saved.', 422, fields);
}

export function notFound(what: string, id: string): BankError {
  return new BankError('not_found', `No ${what} with id "${id}".`, 404);
}
