# Feature Specification: Offers and negotiation

**Feature Branch**: `024-offers`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "Feature 024-offers (roadmap M8, row: Offers comparison, priorities,
negotiation coach (drafts, role-play); screen offers). A new Offers screen (under Roles; the Roles
board's Compare offers opens it) compares the offers you hold side by side: level on your scale,
base, bonus target, equity with terms, sign-on, an estimated first-year total, team and decide-by
date. Each offer belongs to one role and is a plain YAML library file. Terms are typed in on an
offer form, or come from an offer letter in the inbox through a new 'offer terms' suggestion kind
(applied to the item's role, logged with Undo). 'What matters to you' is a priorities chip set
saved as a library file; the coach weighs offers against these. The negotiation coach card lists
deadline-ordered next steps computed in code, each opening the existing coach in a new 'Offers and
negotiation' mode with that offer as the subject and a starter message: Draft email, Role-play the
call (the coach plays the recruiter), Open (team-match questions). Offers and priorities are a new
coach context source, on by default only in that mode. Compensation stays local and is sent only to
the configured coach provider (and to extraction when you press Extract on an offer letter); the
screens say so. Only what you enter is held; no market data. Out of scope: market data, currency
conversion, tax, equity valuation, accepting an offer changing roles automatically, voice in
role-play, grading the role-play."

## Clarifications

### Session 2026-12-30

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`
(D-393 to D-397).

- Q: Where does "Role-play the call" run: in a coach conversation, or as a graded practice session
  with an interviewer? → A: In a coach conversation in the Offers and negotiation mode, where the
  coach plays the company's recruiter until the person asks for feedback. Both wireframe buttons
  (Practice the negotiation, the flow's "Negotiation coach") lead to the Coach; a practice session
  would need bank questions, a rubric and a new session type. It is typed and not graded.
- Q: Does the app hold any market compensation data, or only what the person enters? → A: Only
  what the person enters or what their own offer letter says (wireframe open question 12, D-006);
  research agents are not asked for compensation, and the coach is told not to invent market
  figures.
- Q: Is the bonus target entered as a percent of base or as an amount? → A: As a percent of base,
  as the wireframe shows ("15%"); the first-year total uses base × percent.
- Q: Are priorities a ranking or simple on/off choices? → A: On/off chips, as in the wireframe,
  kept in the fixed list order; they change no number or order on the screen and are read by the
  coach only.
- Q: Does applying an offer-terms suggestion also move the role to the Offer stage? → A: No. It
  writes only the offer; the stage moves through its own stage suggestion or the role form, so each
  applied change has its own Undo.

## User Scenarios & Testing *(mandatory)*

The person has two offers: Northwind (Senior EM) and Ferrous (EM II, one level below the Senior EM
they interviewed for). Ferrous wants an answer a week before Northwind does. They need to see the
offers side by side on the terms that matter, know which deadline bites first, and walk into the
recruiter call having rehearsed the counter. The numbers are private: they must stay on their
machine except when the person deliberately asks the coach for help.

### User Story 1 - Enter an offer and compare offers side by side (Priority: P1)

From a role that has an offer (or from the Offers screen), the person adds the offer's terms on a
form: the company's level name, the level on the app's scale, base, target bonus, equity (RSUs with
a grant value, or options with a share count or percent and a strike price; vesting years and
cliff), sign-on, team (name and size, or "team match still to come"), where they would work, the
decide-by date, the currency and notes. The Offers screen shows every open offer as a column of one
table with the rows of the wireframe, including an estimated first-year total, and a warning when
an offer's level is below the level the role was calibrated at.

**Why this priority**: The comparison is the screen's core; without offers there is nothing to
weigh or negotiate.

**Independent Test**: Create two roles, add an offer to each through the form, open Offers, and
check every row and the first-year totals against hand-computed values; check the file written for
each offer.

**Acceptance Scenarios**:

1. **Given** Northwind's offer of base 245,000, bonus target 15%, 600,000 in RSUs over 4 years with
   a 1-year cliff and a 40,000 sign-on, **When** the person opens Offers, **Then** its first-year
   total reads 471,750 (245,000 + 36,750 + 40,000 + 150,000).
2. **Given** Ferrous's offer of base 230,000, bonus 10%, 0.08% options at a strike of 4.10 and no
   sign-on, **When** Offers is open, **Then** the equity cell reads "0.08% options · strike 4.10",
   the sign-on cell reads "—" and the first-year total reads "253,000 + options".
3. **Given** the Ferrous role's confirmed level is Senior EM and the offer is at EM, **When** Offers
   is open, **Then** the level cell reads "EM" with "(asked for Senior EM)" marked as a warning.
4. **Given** a saved offer, **When** the person edits a field and saves, **Then** the offer file in
   the library changes and the table shows the new value; invalid input (a negative base, a bonus
   over 200%, a cliff longer than the vesting period, a malformed date) is refused naming the field
   and nothing is written.
5. **Given** a role with no offer at stage Offer, **When** Offers is open, **Then** it lists that
   role with "Add the offer" so the table can be completed.
6. **Given** no offers and no role at stage Offer, **When** Offers is open, **Then** an empty state
   explains that offers are added from a role or from an offer letter in the inbox.

---

### User Story 2 - Say what matters and get deadline-ordered negotiation steps (Priority: P1)

The person picks what matters to them (level, scope, team, cash, equity upside, remote); the choice
is saved in the library and used by the coach. The negotiation coach card lists the next steps for
the open offers, earliest deadline first, each with one action: Draft email, Role-play the call, or
Open (team-match questions).

**Why this priority**: The wireframe's second half; the steps turn a comparison into action and
are computed without any AI call.

**Independent Test**: With the two sample offers, toggle priorities and reload (they persist); check
the steps listed and their order against the rules.

**Acceptance Scenarios**:

1. **Given** Ferrous decides on Jan 24 and Northwind on Jan 30, **When** Offers is open, **Then** the
   first step is "Ferrous decides first (Jan 24): ask for more time to weigh Northwind" with Draft
   email.
2. **Given** Ferrous's offer level is below the role's level, **When** Offers is open, **Then** a
   step reads "Counter Ferrous on level, not just base" with Role-play the call; an offer at or
   above the role's level gets "Counter Northwind on the package" instead.
3. **Given** Northwind's team is still to be matched, **When** Offers is open, **Then** a step reads
   "Northwind team match: questions for each team" with Open.
4. **Given** the person turns Cash off and Remote on, **When** they reload the screen, **Then** the
   same chips are on.
5. **Given** an offer whose decide-by date has passed, **When** Offers is open, **Then** its column
   says the date has passed and no "ask for more time" step is listed for it.

---

### User Story 3 - Draft, role-play and talk it through with the coach (Priority: P1)

Each step's button, and "Practice the negotiation", opens the Coach in the "Offers and
negotiation" mode with a starter message ready to send. With the offer as the subject, the coach
sees every open offer, their first-year estimates, the deadlines, the roles' levels and the
priorities. Draft email asks the coach for an email the person can copy; Role-play the call asks
the coach to play the company's recruiter, stay in character and step out with feedback when the
person asks; Open asks for questions to put to each team.

**Why this priority**: The negotiation coach is the value the roadmap row names; it reuses the
existing coach, so it is cheap.

**Independent Test**: With the fake provider, press Role-play the call; check the coach screen
opens in the new mode with the offer named, the starter message, and the Offers context source on;
send it and check the conversation file records the mode and the offer.

**Acceptance Scenarios**:

1. **Given** the Ferrous step "Counter Ferrous on level", **When** the person presses Role-play the
   call, **Then** the Coach opens in "Offers and negotiation" mode, shows "Offer: Ferrous · EM II",
   and the message box holds a starter asking the coach to play Ferrous's recruiter until the person
   asks for feedback.
2. **Given** that conversation, **When** the person sends the starter, **Then** the reply streams
   as in any coach conversation and the conversation is saved as a coach file with the mode and the
   offer.
3. **Given** a new conversation in any other mode, **When** the person opens the context panel,
   **Then** the Offers source is off; in the Offers and negotiation mode it is on.
4. **Given** the Offers source is on, **When** the person looks at the context panel, **Then** it
   says that offer terms will be sent to the coach's provider with the next message.
5. **Given** the offer a conversation is about was deleted, **When** the conversation is opened,
   **Then** it says the offer was deleted and sending is disabled, like a deleted session.

---

### User Story 4 - Offer terms from an offer letter in the inbox (Priority: P2)

The person pastes or drops an offer letter into the inbox and presses Extract. Among the
suggestions is "Offer terms" with the base, bonus, equity, sign-on, decide-by date, level name and
team the letter states, each with its quote. Applying it creates the role's offer (or updates the
fields the letter gives on the existing one); Undo restores the offer as it was, only while no one
has changed it since.

**Why this priority**: The wireframe's note 2 names the inbox as a source; typing is enough for a
first pass, so this comes second.

**Independent Test**: With a scripted fake extraction answer for an offer letter about a known role,
apply the suggestion, check the offer file and the change log, then Undo and check the file is gone
(or restored).

**Acceptance Scenarios**:

1. **Given** an inbox item about Ferrous with an offer-terms suggestion, **When** the person applies
   it, **Then** `offers/` holds Ferrous's offer with those terms, the inbox change log has a line
   "Offer terms: Ferrous · EM II", and Offers shows the column.
2. **Given** Ferrous already has an offer, **When** an offer-terms suggestion with a new base is
   applied, **Then** only the fields the suggestion gives change; the other fields keep their values.
3. **Given** the applied change, **When** the person presses Undo, **Then** the offer returns to its
   earlier terms (or is removed if the apply created it) and the suggestion is pending again.
4. **Given** the offer was edited after the apply, **When** the person presses Undo, **Then** the
   undo is refused with a message that the offer changed since.
5. **Given** an offer-terms suggestion on an item not about any role, **When** the person tries to
   apply it, **Then** it asks to create or pick the role first, as other role suggestions do.

---

### User Story 5 - Mark an offer decided (Priority: P3)

The person marks an offer accepted or declined (or reopens it). Decided offers leave the comparison
and the negotiation steps and are listed below the table with their status. Nothing else changes:
the role's stage is the person's to move.

**Why this priority**: Keeps the comparison to live decisions; small.

**Independent Test**: Mark Ferrous declined, check it leaves the table and steps and shows under
Decided, then reopen it.

**Acceptance Scenarios**:

1. **Given** two open offers, **When** Ferrous is marked declined, **Then** the table has one column,
   Ferrous is listed under "Decided" as Declined, and its steps are gone.
2. **Given** a declined offer, **When** the person reopens it, **Then** it returns to the table.

### Edge Cases

- An offer file that does not parse is listed by file and field under the table and left out of the
  comparison; the other offers still show.
- An offer whose role was deleted is listed as a file problem ("the role … is not in your
  library"); an offer whose role is archived is listed under Decided with "role archived".
- Offers in different currencies: each column shows its own currency code, and a note says totals
  are not converted between currencies.
- An offer with no base: the first-year total shows "—" (not 0), and the steps still list its
  deadline.
- RSUs with a cliff longer than 12 months: the first-year total counts no RSU vest and says so
  ("no RSUs vest in year 1").
- Options only: "+ options" after the cash total; RSUs and options together are not allowed in one
  offer (one equity grant per offer) in this feature.
- No library folder chosen: Offers says to choose one in Settings, like other screens.
- Many offers: the table scrolls sideways on narrow screens (360 px) with the row labels kept
  readable.
- Two offers with the same deadline: the steps order them by company name.
- Priorities file missing: no chips are on; the coach is told no priorities were given.
- A coach conversation about offers while no offers exist: the coach is told there are no offers.

## Requirements *(mandatory)*

### Functional Requirements

**Offers as files**

- **FR-001**: Each offer MUST be one YAML file in the library's `offers/` folder, naming the role it
  belongs to; a role MUST have at most one offer. The file is validated when read, with errors
  naming the file and the field.
- **FR-002**: An offer MUST hold: role, their level name (optional), the level on the app scale
  (optional, from the role's track), currency (three-letter code, default USD), base, bonus target
  percent, equity (none, RSUs with grant value, or options with a share count or percent and an
  optional strike; vesting years, default 4; cliff months, default 12), sign-on, team name and size
  or "team match still to come", where they would work (on site, hybrid, remote; optional),
  decide-by date, status (open, accepted, declined), notes, where it came from (typed or an inbox
  item), created and updated times. Every money and team field is optional.
- **FR-003**: The person MUST be able to add an offer for a role, edit it and delete it from an
  offer form; saving validates every field with plain messages and writes the file atomically;
  deleting asks first and removes the file.
- **FR-004**: The priorities MUST be one library file holding the chosen priorities in the order of
  the fixed list (level, scope, team, cash, equity upside, remote); each is on or off (no ranking),
  changing a chip saves at once, and priorities change no number or order on the screen.

**Comparison**

- **FR-005**: The Offers screen MUST show the open offers whose roles are active as columns of one
  table, ordered by decide-by date (no date last, then by company), with the rows: level on your
  scale, base, bonus target, equity (value and terms), sign-on, year 1 total (est.), team, where you
  work (only when any offer gives it), decide by. The column head is the company and the offer's
  level name (else the role's, else the role title), linking to the role.
- **FR-006**: The estimated first-year total MUST be base + base × bonus target + sign-on + (RSU
  grant value ÷ vesting years when the cliff is 12 months or less); options add "+ options"; a
  missing base gives "—". Amounts are shown with thousands separators in the offer's currency,
  without conversion; when the open offers use more than one currency a note says totals are not
  converted.
- **FR-007**: The level cell MUST show the level's name on the app scale and, when the role has a
  confirmed level above the offer's level on the same track, "(asked for <role level>)" as a
  warning.
- **FR-008**: The screen MUST list active roles at stage Offer without an offer with "Add the offer",
  decided offers (accepted, declined, or role archived) under "Decided" with their status and a
  Reopen action, and unreadable offer files by file and field.
- **FR-009**: The screen MUST show, near the table, that offer terms stay in the library folder and
  are sent only to the coach's provider when the person talks to the coach about offers (and to
  the extraction provider when they press Extract on an offer letter), naming the coach's provider.

**Negotiation steps**

- **FR-010**: The negotiation card MUST list steps computed without AI from the open offers, offers
  ordered by decide-by date: (a) "ask for more time" for an offer whose decide-by date is today or
  later when another open offer decides later (Draft email); (b) "Counter <company> on level, not
  just base" when the offer's level is below the role's confirmed level, else "Counter <company> on
  the package" (Role-play the call); (c) "<company> team match: questions for each team" when the
  team is still to be matched (Open). Steps of one offer stay together in that order.
- **FR-011**: Each step's action and "Practice the negotiation" MUST open the Coach in the "Offers
  and negotiation" mode with the offer as the subject (none for Practice the negotiation) and a
  starter message for the action; nothing is sent until the person presses Send.

**Coach mode**

- **FR-012**: The Coach MUST gain the mode "Offers and negotiation", with its own prompt file, on
  the existing coach job, conversation files, streaming, Stop, Try again and resume; an offer may be
  the conversation's subject and is shown as "Offer: <company> · <level name>".
- **FR-013**: A new context source "Offers" MUST send the open offers (terms, first-year estimate,
  decide-by dates and days left, the roles' levels), the decided offers in one line each, and the
  priorities; it is on by default only in the Offers and negotiation mode, off in every other mode
  and in older conversation files, and it can be turned off. The context panel MUST say that offer
  terms go to the coach's provider while it is on.
- **FR-014**: The mode's prompt MUST tell the coach to weigh offers against the priorities and not
  only money, to never invent market figures (only the person's numbers and what they say), to
  write drafts as ready-to-send emails, and in a role-play to play the recruiter of the subject
  offer's company in character until the person asks for feedback, then step out and give feedback.
- **FR-015**: A conversation whose offer was deleted MUST say so and disable sending.

**Inbox offer terms**

- **FR-016**: Inbox extraction MUST be able to suggest "Offer terms" with the fields an offer letter
  states (level name, currency, base, bonus target, equity kind and amounts, strike, vesting, cliff,
  sign-on, team name and size, decide-by date), each suggestion with an exact quote; numbers are
  plain numbers, never invented.
- **FR-017**: Applying an offer-terms suggestion MUST need the item's role; it creates the role's
  offer (status open, source the inbox item) or changes only the given fields of the existing offer,
  and logs a change line with what the offer was before; the suggestion can be edited before
  applying, with the offer form's rules. It never changes the role's stage.
- **FR-018**: Undo MUST restore the offer as it was before (or remove it when the apply created it)
  only while the offer is unchanged since the apply; otherwise it is refused with a plain message.

**Decided offers**

- **FR-019**: The person MUST be able to mark an offer accepted or declined and reopen it; the role
  is not changed.

**Privacy and quality**

- **FR-020**: Offer terms and priorities MUST NOT be sent to any AI job except the coach (when the
  Offers source is on) and extraction (the item's own text, on Extract); research requests stay as
  they are.
- **FR-021**: The Offers screen and the offer form MUST be keyboard and screen-reader accessible
  (labelled table headers and fields, visible focus) and work at 360 px width.

### Key Entities

- **Offer**: one role's offer: level, money, equity grant, team, where you work, decide-by date,
  status, notes, source and times. Belongs to one role.
- **Priorities**: the person's chosen priorities from a fixed list, in list order.
- **Negotiation step**: a computed next step for one offer: kind (more time, counter on level,
  counter on package, team match), wording and action. Not stored.
- **Offer terms suggestion**: an inbox suggestion kind carrying offer fields and a quote.
- **Offers context source**: the coach context part holding offers and priorities.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A person can type in an offer and see it compared with another in under 3 minutes.
- **SC-002**: The first-year total matches the documented formula for every combination of base,
  bonus, sign-on, RSU and options in the tests, to the unit of currency.
- **SC-003**: From the Offers screen, one press opens a coach conversation about the right offer with
  a ready starter, and no AI call happens before Send.
- **SC-004**: No request to an AI job other than the coach (Offers source on) and extraction
  (Extract pressed) contains offer terms, checked by tests over the requests the fake provider
  receives.
- **SC-005**: An offer letter's suggestion applied and undone leaves the offer file byte-for-byte as
  before.

## Assumptions

- Compensation is only what the person enters or what their own offer letter says (D-006, wireframe
  open question 12); there is no market data, no conversion, no tax and no option valuation.
- One offer per role; a revised offer updates the same file. One equity grant per offer.
- The negotiation coach reuses 015's coach chat, its job and its files; role-play is a coach
  conversation in which the coach plays the recruiter, so it is typed, not spoken, and not graded.
- The `/offers` path already belongs to the Roles navigation item (001).
- The role's level used for "asked for" is its confirmed level (009); a suggested level is not used.
