import type { ApiErrorCode } from '@interview-prep/shared';
import { BankError } from '../questionBank/index.ts';

type Status = 400 | 404 | 409 | 422 | 500 | 502 | 503;

/** An expected practice failure; the shared route helpers turn it into an ApiError (contracts/api.md). */
export class PracticeError extends BankError {
  constructor(code: ApiErrorCode, message: string, status: Status, field?: string) {
    super(code, message, status, field === undefined ? undefined : [{ field, message }]);
    this.name = 'PracticeError';
  }
}

/** A setup field the app cannot use (422 naming the field). */
export const invalidSetup = (field: string, message: string) => new PracticeError('validation_failed', message, 422, field);
export const sessionNotFound = (id: string) => new PracticeError('not_found', `No practice session "${id}".`, 404);
