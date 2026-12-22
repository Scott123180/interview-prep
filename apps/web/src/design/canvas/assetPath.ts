// Imported before Excalidraw: its fonts load from this path, served from the installed package by
// the Vite plugin in apps/web/excalidrawAssets.ts, never from a CDN (020, D-329).
declare global {
  interface Window {
    EXCALIDRAW_ASSET_PATH?: string | string[];
  }
}

window.EXCALIDRAW_ASSET_PATH = '/excalidraw-assets/';

export {};
