#!/usr/bin/env -S node_modules/.bin/tsx
// Sets up the container images coding runs use (`npm run coding:images`, 033 research R6): pulls
// each pinned image by digest and builds the Go and C++ images from config/coding-images/. The same
// step as Settings › Code runner › Set up languages. Runs and tests never pull or build.
import { createCodingService, loadCodingConfig, loadCodingImages } from '../apps/server/src/coding/index.ts';

const service = createCodingService({
  config: await loadCodingConfig(),
  images: await loadCodingImages(),
  onStep: (image, index, total) => console.log(`[${index + 1}/${total}] ${image.source.kind === 'pull' ? 'Pulling' : 'Building'} ${image.label} (about ${image.sizeMb} MB)…`),
});
const started = performance.now();
const before = await service.view();
console.log(before.runtime.message);
if (!before.runtime.ready) process.exit(1);
const result = await service.setup();
if (!result.started) console.log('Every language is set up already.');
await service.settled();
const view = await service.view();
for (const image of view.images) console.log(`${image.state === 'ready' ? 'ready ' : 'FAILED'}  ${image.label}${image.message ? `: ${image.message}` : ''}`);
console.log(`Done in ${((performance.now() - started) / 1000).toFixed(1)} s.`);
process.exit(view.setup.error ? 1 : 0);
