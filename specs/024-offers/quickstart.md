# Quickstart: Offers and negotiation

1. `npm run dev` with `AI_PROVIDER=fake`, a library that has two roles (the E2E fixture library
   works: Northwind and Ferrous).
2. Roles › Compare offers → Offers shows the empty state. Add an offer for Northwind (base 245000,
   bonus 15, RSUs 600000 over 4 years, 12-month cliff, sign-on 40000, team match on, decide by Jan
   30) and Ferrous (base 230000, bonus 10, options 0.08% at 4.10, level EM, decide by Jan 24).
3. Check the table: Northwind year 1 reads 471,750; Ferrous reads 253,000 + options; Ferrous's level
   reads "EM (asked for …)" when its role's level is confirmed above EM.
4. Toggle priorities, reload: they persist in `offers/priorities.yaml`.
5. Negotiation coach lists: Ferrous decides first (Draft email), Counter Ferrous on level
   (Role-play the call), Counter Northwind on the package, Northwind team match (Open).
6. Press Role-play the call: the Coach opens in Offers and negotiation with "Offer: Ferrous Pay ·
   EM II", the starter in the box and "Offers and priorities" ticked. Send: the fake reply streams.
7. Inbox: paste an offer letter for a role, Extract (fake script), apply Offer terms, check the
   offer file; Undo removes it.

Tests: `npm run test:changed` while working; `npx playwright test e2e/offers.spec.ts`; `npm run
test:all` before done.
