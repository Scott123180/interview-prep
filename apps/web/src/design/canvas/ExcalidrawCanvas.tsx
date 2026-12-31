import './assetPath.ts';
import { convertToExcalidrawElements, Excalidraw, getSceneVersion, MainMenu } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import type { ExcalidrawElementSkeleton } from '@excalidraw/excalidraw/data/transform';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import type { SceneElement } from '@interview-prep/shared';
import { type RefObject, useEffect, useRef, useState } from 'react';
import type { CanvasProps } from '../canvasProps.ts';

/** The dev-only hook the E2E draws through, with Excalidraw's own imperative API (research R7, D-332). */
declare global {
  interface Window {
    __designCanvas?: { draw: (skeletons: unknown[]) => void; elements: () => readonly unknown[] };
  }
}

// Menus that would load or export files, change the theme or insert images are off (FR-005).
const UI_OPTIONS = {
  canvasActions: { loadScene: false, export: false, saveToActiveFile: false, toggleTheme: false, saveAsImage: false, clearCanvas: true, changeViewBackgroundColor: false },
  tools: { image: false },
} as const;

function useTestHook(api: ExcalidrawImperativeAPI | null, enabled: boolean) {
  useEffect(() => {
    if (!api || !enabled || !import.meta.env.DEV) return;
    window.__designCanvas = {
      draw: (skeletons) => {
        api.updateScene({ elements: [...api.getSceneElements(), ...convertToExcalidrawElements(skeletons as ExcalidrawElementSkeleton[])] });
        // Bring the drawing into view, as a person drawing it would see it (screenshots, 037).
        api.scrollToContent(api.getSceneElements(), { fitToContent: true, animate: false });
      },
      elements: () => api.getSceneElements(),
    };
    return () => void delete window.__designCanvas;
  }, [api, enabled]);
}

/** Excalidraw's menu button is icon-only with no name: give it one whenever it is rendered (WCAG 4.1.2). */
function useMenuLabel(root: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const label = () => node.querySelectorAll('.main-menu-trigger:not([aria-label])').forEach((b) => b.setAttribute('aria-label', 'Canvas menu'));
    label();
    const observer = new MutationObserver(label);
    observer.observe(node, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [root]);
}

/** Excalidraw, loaded only on screens that draw (D-329). Reports a change only when the scene changed. */
export default function ExcalidrawCanvas({ initialElements, viewMode = false, onChange }: CanvasProps) {
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const version = useRef<number | undefined>(undefined);
  const root = useRef<HTMLDivElement>(null);
  useTestHook(api, !viewMode);
  useMenuLabel(root);
  // The read-only History view shows the whole drawing at once, once the scene is in (D-323).
  useEffect(() => {
    if (!api || !viewMode) return;
    let tries = 0;
    const timer = setInterval(() => {
      const elements = api.getSceneElements();
      tries += 1;
      if (elements.length === 0 && tries < 20) return;
      clearInterval(timer);
      api.scrollToContent(elements, { fitToViewport: true, viewportZoomFactor: 0.75, animate: false });
    }, 50);
    return () => clearInterval(timer);
  }, [api, viewMode]);
  return (
    <div ref={root} className="design-canvas-root">
    <Excalidraw
      excalidrawAPI={setApi}
      initialData={{ elements: initialElements as never, appState: { viewBackgroundColor: '#ffffff' }, scrollToContent: true }}
      viewModeEnabled={viewMode}
      zenModeEnabled={viewMode}
      UIOptions={UI_OPTIONS}
      // No AI tools, no web embeds: nothing on the canvas reaches another host (FR-004, FR-006).
      aiEnabled={false}
      validateEmbeddable={false}
      handleKeyboardGlobally={false}
      autoFocus={false}
      onChange={(elements) => {
        const next = getSceneVersion(elements);
        if (version.current === undefined) version.current = next;
        if (next === version.current || !onChange) return;
        version.current = next;
        onChange(elements as unknown as readonly SceneElement[]);
      }}
    >
      {/* Only local actions: the default menu adds Excalidraw's social links and Help, which link out. */}
      <MainMenu>
        <MainMenu.DefaultItems.SearchMenu />
        <MainMenu.DefaultItems.ClearCanvas />
      </MainMenu>
    </Excalidraw>
    </div>
  );
}
