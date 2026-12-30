import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { excalidrawAssets } from './excalidrawAssets.ts';

const apiPort = Number(process.env.API_PORT ?? 4317);
const webPort = Number(process.env.WEB_PORT ?? 5173);

export default defineConfig({
  plugins: [react(), excalidrawAssets()],
  // Pre-bundled once so the first visit to a design round does not trigger a dependency reload (020).
  optimizeDeps: { include: ['@excalidraw/excalidraw'] },
  server: {
    host: '127.0.0.1',
    port: webPort,
    strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${apiPort}` },
  },
});
