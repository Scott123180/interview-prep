import { homedir } from 'node:os';
import { serve } from '@hono/node-server';
import { createApp } from './app.ts';

const HOST = '127.0.0.1';
const port = Number(process.env.PORT ?? 4317);
const app = createApp({ env: process.env, homeDir: homedir() });

serve({ fetch: app.fetch, hostname: HOST, port }, (info) => {
  console.log(`Interview Prep server on http://${HOST}:${info.port} (AI provider: ${process.env.AI_PROVIDER ?? 'claude'})`);
});
