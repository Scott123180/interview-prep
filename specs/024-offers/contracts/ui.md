# UI: Offers and negotiation (wireframe `#offers`)

## `/offers` — Offers (Roles navigation item highlighted)

- Header: h1 "Offers"; secondary link "Practice the negotiation" →
  `/coach?mode=offers`.
- No library: notice with a Settings link (as other screens).
- Table (region "Offer comparison"): a `<table>` with a caption "Your offers side by side"; column
  headers (`th scope="col"`) are links "<company> · <level name>" to the role; row headers
  (`th scope="row"`): Level on your scale, Base, Bonus target, Equity, Sign-on, Year 1 total (est.),
  Team, Where you work (only when any offer has it), Decide by, and a last row of Edit links
  ("Edit <company> offer"). The level cell shows "(asked for <level>)" with the warning style.
  Year 1 shows "471,750" bold, "253,000 + options", "—" without base, and a hint "no RSUs vest in
  year 1" for a long cliff. Decide by shows "Jan 24 · 6 days left", "today", or "passed". Amounts
  carry the currency code when it is not USD or when currencies are mixed; then a note "Totals are
  in each offer's currency and are not converted."
- The table sits in a card that scrolls sideways at 360 px.
- Under the table: "Typed in or pulled from an offer letter in the inbox." with an Inbox link, and
  the privacy line (research R8).
- Missing offers (region "Roles at the offer stage"): "<company> · <title>" with link "Add the
  offer" → `/offers/<role>/edit`.
- Add an offer: select "Add an offer for" (active roles without an offer) and button "Add offer"
  (the screen's primary action when there are no open offers).
- Empty state (no offers, no roles at Offer): "No offers yet. Add one for a role, or paste an offer
  letter into the Inbox."
- Two cards (stacked at 360 px):
  - "What matters to you" (region): toggle buttons with `aria-pressed` for the six priorities,
    saved on press; hint "The coach weighs offers against these, not just money."; a save failure
    shows an alert and the chip returns to its state.
  - "Negotiation coach" (region): a list of steps; each has its text and a button-styled link
    "Draft email" / "Role-play the call" / "Open" with an accessible name that includes the company
    ("Draft email: Ferrous Pay"). No steps: "Add offers to get next steps."
- Decided (region "Decided offers"): "<head> · Accepted|Declined|Role archived" with "Reopen" for
  accepted and declined.
- Problems: "Some offer files could not be read" with `file: field: message`.

## `/offers/:role/edit` — Offer form

- h1 "Offer: <company> · <title>"; fields (labels): Their level name, Level on your scale (select
  of the role's track, with "Not set"), Currency, Base, Bonus target (%), Equity (radio: None,
  RSUs, Options); for RSUs: Grant value, Vesting years, Cliff (months); for options: Shares,
  Percent of company, Strike price, Vesting years, Cliff (months); Sign-on; Team name; Team size;
  Team match still to come (checkbox); Where you work (select: Not set, On site, Hybrid, Remote);
  Decide by (date); Status (select: Open, Accepted, Declined); Notes.
- Primary: "Save offer"; secondary: "Cancel" (back to Offers) and, for an existing offer, "Delete
  offer" (confirm). Errors show next to each field and in a summary alert; nothing is saved.
- Hint under the form: the privacy line ("Offer terms stay in your library folder …").

## Coach changes

- Mode chip "Offers and negotiation".
- Subject line: "Offer: <label>" (from `CoachHome.offers` for a new conversation, from the view for
  a saved one); a deleted offer shows "This offer was deleted." and disables sending.
- Starters (`starterFor('offers', from, company)`):
  - `draft`: "Draft a short, friendly email to my <company> recruiter asking for one more week to
    decide, so I can weigh my other offer."
  - `roleplay`: "Let's role-play my call with the <company> recruiter. You play the recruiter; I'll
    open with my counter. Stay in character until I say \"feedback\"."
  - `team`: "Give me questions to ask each team in the <company> team match."
  - none: "Help me compare my offers against what matters to me."
- Context panel: checkbox "Offers and priorities"; when on, a line "Offer terms go to <provider>
  with your next message."

## Inbox changes

- Sentence: "Offer terms: base 230,000 · bonus 10% · 0.08% options · decide by Jan 24" (the given
  fields; "Offer terms" alone when only text fields are given).
- Edit form fields: Their level name, Currency, Base, Bonus target (%), Equity (RSUs or options),
  Grant value, Shares, Percent of company, Strike price, Vesting years, Cliff (months), Sign-on,
  Team name, Team size, Decide by.
- Applied offer suggestion: link "Open in Offers".

## Roles board

- "Compare offers" link → `/offers` (secondary, before Add role).
