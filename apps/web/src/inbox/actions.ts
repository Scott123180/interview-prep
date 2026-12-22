import type { InboxView } from '@interview-prep/shared';
import type { RequestError, Result } from '../api/request.ts';

/** Run one inbox request; on success the screen shows the new view and `done` in the status line. */
export type Act = (request: () => Promise<Result<InboxView>>, done: string) => Promise<RequestError | undefined>;
