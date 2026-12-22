import { Hono } from 'hono';
import { apiError } from '../errors.ts';
import type { SavedAudioStore } from '../practice/index.ts';

/** Kept answer audio: replay, the Privacy count and delete all (specs/017-spoken-voice/contracts/api.md). */
export function audioRoutes(audio: SavedAudioStore): Hono {
  return new Hono()
    .get('/sessions/:id/audio/:file', async (c) => {
      const found = await audio.read(c.req.param('id'), c.req.param('file'));
      if (!found) return c.json(apiError('not_found', 'This recording is no longer in the session folder.'), 404);
      return c.body(found.bytes as Uint8Array<ArrayBuffer>, 200, { 'content-type': found.mime, 'cache-control': 'no-store' });
    })
    .get('/audio', async (c) => c.json(await audio.summary()))
    .delete('/audio', async (c) => c.json(await audio.deleteAll()));
}
