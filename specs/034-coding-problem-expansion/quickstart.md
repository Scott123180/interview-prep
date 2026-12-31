# Quickstart: Coding problem expansion

Prerequisites: Podman or Docker and the language images (`npm run coding:images`).

1. `npx vitest run apps/server/src/content/seedCoding.test.ts` — bank quality: counts, fields, starters, references present.
2. `npx vitest run apps/server/src/coding/referenceSolutions.test.ts` — every Python reference passes its problem's tests in a container.
3. `npx vitest run apps/server/src/coding/nodeTypes.test.ts` — ListNode/TreeNode in all seven languages.
4. `npm run coding:verify` — every starter in every language and every reference; expect all PASS.
5. `npm run dev`, open Question bank › Coding: 15 subcategory chips, ~130 problems; open "Reverse a linked list", Practice, switch languages: each starter shows the node definition; Run shows lists as arrays.
6. Practice › Coding at level EM: a round starts with an easy or medium problem.
7. `npm run test:all` — green, zero skips, under 300 s.
