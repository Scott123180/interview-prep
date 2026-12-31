import { DEFAULT_CODING_CONFIG } from '@interview-prep/shared';
import { loadCodingImages } from './config.ts';
import { type CodingService, createCodingService } from './service.ts';

/**
 * The real container runner for the runner and seed tests (033, research R8). They fail, never
 * skip, when the container tool or an image is missing (the D-356 pattern), naming the fix.
 */
export async function containerService(config: Partial<typeof DEFAULT_CODING_CONFIG> = {}): Promise<CodingService> {
  const service = createCodingService({ config: { ...DEFAULT_CODING_CONFIG, ...config }, images: await loadCodingImages() });
  const view = await service.view();
  if (!view.runtime.ready) throw new Error(`The real-container tests need Podman or Docker. ${view.runtime.message}`);
  const missing = view.images.filter((i) => i.state !== 'ready').map((i) => i.label);
  if (missing.length > 0) throw new Error(`The real-container tests need the language images: ${missing.join(', ')} not set up. Run \`npm run coding:images\`.`);
  return service;
}
