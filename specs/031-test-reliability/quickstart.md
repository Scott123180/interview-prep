# Quickstart: Test reliability

1. `npm run screenshots -- M9` twice: both pass; `docs/milestones/M9/01-today.png` reads "Wednesday, Dec 30", week 2, Kestrel's screen on Jan 6. Delete `docs/milestones/M9/` afterwards.
2. `INTERVIEW_PREP_FIXED_NOW=2026-12-30T09:00:00-05:00 npm run dev` with a real provider: the server logs that the fixed clock is ignored, and Today shows the real date.
3. `npm run test:all`: green, zero skipped, under 300 s.
