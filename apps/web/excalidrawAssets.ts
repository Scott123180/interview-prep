import { createReadStream } from 'node:fs';
import { cp, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import type { Plugin } from 'vite';

/**
 * Serves Excalidraw's fonts from the installed package so the canvas works offline (020, D-329).
 * Excalidraw loads fonts from `window.EXCALIDRAW_ASSET_PATH`; without it, it fetches them from a CDN.
 * Dev: a middleware under /excalidraw-assets/. Build: the fonts folder is copied into the output.
 */
export const EXCALIDRAW_ASSET_BASE = '/excalidraw-assets/';

const TYPES: Record<string, string> = { '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' };

export function excalidrawFontsDir(): string {
  return join(dirname(createRequire(import.meta.url).resolve('@excalidraw/excalidraw')), 'fonts');
}

export function excalidrawAssets(): Plugin {
  const fonts = excalidrawFontsDir();
  let outDir = 'dist';
  return {
    name: 'excalidraw-assets',
    configResolved: (config) => void (outDir = resolve(config.root, config.build.outDir)),
    configureServer(server) {
      server.middlewares.use(`${EXCALIDRAW_ASSET_BASE}fonts/`, (req, res, next) => {
        const path = normalize(join(fonts, decodeURIComponent((req.url ?? '').split('?')[0]!)));
        if (!path.startsWith(fonts + sep)) return next();
        stat(path).then(
          (s) => {
            if (!s.isFile()) return next();
            res.setHeader('Content-Type', TYPES[extname(path)] ?? 'application/octet-stream');
            res.setHeader('Cache-Control', 'max-age=86400');
            createReadStream(path).pipe(res);
          },
          () => next(),
        );
      });
    },
    async writeBundle() {
      await cp(fonts, join(outDir, EXCALIDRAW_ASSET_BASE, 'fonts'), { recursive: true });
    },
  };
}
