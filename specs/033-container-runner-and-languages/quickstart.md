# Quickstart: Container runner and more languages

## Prerequisites

Podman (rootless) or Docker that can run containers. Network for the one-time setup.

## Set up the images

```sh
npm run coding:images      # pulls 4 images and builds 2; about 1.3 GB
podman images | grep -E 'interview-prep|python|node|temurin|ruby'
```

Or open Settings › Code runner and press "Set up languages"; the bar moves image by image.

## Validate

1. `npx vitest run apps/server/src/coding` — unit tests plus real-container runner and seed tests;
   with no images they fail with "Run `npm run coding:images`".
2. `npm run dev`, open a coding question, Practice this question, pick each language: the starter
   appears with highlighting; paste a correct solution; Run tests shows every example passing.
3. Try `while True: pass` in Python: the run stops with the time-out message;
   `podman ps -a --filter label=interview-prep.run` lists nothing afterwards.
4. Settings › Code runner shows "Podman 5.7.0, rootless: ready" and every language ready.
5. `npm run test:all` is green in under 300 s with no skips.
