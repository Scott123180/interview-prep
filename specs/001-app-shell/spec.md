# Feature Specification: App shell

**Feature Branch**: `001-app-shell`

**Created**: 2026-12-19

**Status**: Draft

**Input**: User description: "Feature 001-app-shell. The first runnable version of Interview Prep: npm workspaces with a local API server and a web app; the app navigation and a placeholder screen for every top-level destination per wireframe v0.3.1; a small token-based design system (light and dark); the Library folder setting; and the project's test tooling (targeted runs, a full run with a 5-minute budget, headless end-to-end tests, headless screenshots), lint and typecheck. Screens: flow (navigation structure), app-settings (Library folder only)."

## Clarifications

### Session 2026-12-19

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`.

- Q: Where does the app config file (which records the library folder) live? → A: In the user's
  config folder, `~/.config/interview-prep/config.yaml` (honoring `XDG_CONFIG_HOME`), overridable
  with the `INTERVIEW_PREP_CONFIG` environment variable; tests always point it at a temporary
  file.
- Q: What addresses do the screens use? → A: Real paths, not hash fragments: `/today`, `/roles`,
  `/plan`, `/practice`, `/question-bank`, `/story-bank`, `/history`, `/coach`, `/inbox`,
  `/settings`; `/` redirects to `/today`.
- Q: Does the app offer a manual light/dark switch in this feature? → A: No. It follows the
  operating system preference; a manual switch can come later with no token changes.
- Q: When the library folder is saved, does the app also create its subfolders (questions/,
  stories/, plans/, sessions/)? → A: No. Only the library folder itself is created; each later
  feature creates its own subfolder on first write.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Launch the app and move between screens (Priority: P1)

The person starts the app locally with one command, opens it in a browser and sees the app
navigation from the wireframes: Today, Roles, Prep plan, Practice, Question bank, Story bank,
History, Coach, Inbox, and Settings set apart at the bottom. Today is the start screen. Choosing
an item opens that screen and highlights the item. Screens that later features fill in show
their name, one line on what they will do, and the milestone they arrive in.

**Why this priority**: every later feature hangs off this shell. Without it nothing else can be
seen or tested.

**Independent Test**: start the app, open it, visit each navigation item, and check the heading,
the highlighted item and the "coming in Mx" line.

**Acceptance Scenarios**:

1. **Given** the app is running, **When** the person opens its address, **Then** the Today
   screen shows and "Today" is marked as the current item.
2. **Given** any screen, **When** the person chooses "Question bank" in the navigation,
   **Then** the Question bank placeholder shows its title, its one-line purpose and "Coming in
   M1", and "Question bank" is marked current.
3. **Given** a screen address is opened directly (bookmark or reload), **When** the page loads,
   **Then** that screen shows with its navigation item marked current.
4. **Given** an address that matches no screen, **When** it is opened, **Then** a "Page not
   found" message shows with a link back to Today.
5. **Given** a 360 px wide window, **When** the app loads, **Then** the navigation is collapsed
   behind a "Menu" button, opening it lists all ten items, and choosing one closes the menu and
   opens that screen.
6. **Given** keyboard-only use, **When** the person tabs through the page, **Then** a "Skip to
   content" link comes first, every navigation item is reachable, and focus is always visible.

---

### User Story 2 - Choose where the library lives (Priority: P2)

On Settings the person sees the Library section: the Library folder (default
`~/InterviewPrep`), a short line explaining that questions, stories, plans and sessions are plain
files there, and a Save button. Saving a new folder stores the choice, creates the folder if it
does not exist, and confirms at once. A folder that cannot be used gets a plain error and the
previous choice is kept.

**Why this priority**: the library folder is where every later feature reads and writes files.
It must be settable before content arrives in feature 002.

**Independent Test**: on Settings, change the folder to a new path, save, reload the page and
confirm the new path is shown and the folder exists on disk.

**Acceptance Scenarios**:

1. **Given** no saved choice, **When** the person opens Settings, **Then** the Library folder
   shows `~/InterviewPrep`.
2. **Given** Settings is open, **When** the person enters a new absolute path that does not
   exist and saves, **Then** the folder is created, "Saved" is announced, and the path is still
   shown after a reload and after the app restarts.
3. **Given** Settings is open, **When** the person enters a path that is an existing file, a
   relative path, or nothing, and saves, **Then** a plain error names the problem, the field is
   marked invalid, and the stored choice does not change.
4. **Given** the folder cannot be created (no permission), **When** the person saves, **Then**
   the error says the folder cannot be created and the stored choice does not change.
5. **Given** the server cannot be reached, **When** Settings loads or saves, **Then** a plain
   message says the app server is not responding.

---

### User Story 3 - Trustworthy, fast, quiet test tooling (Priority: P1)

A developer or agent working on the project runs only the tests their change affects while
working, and one command for the full check before finishing. The full check reports how long it
took and fails if it takes 5 minutes or more. End-to-end tests and screenshots never open a
visible window or take focus. Screenshots of every navigation screen can be captured for a
milestone review.

**Why this priority**: constitution principles II and III are non-negotiable. Every later feature
depends on this tooling being fast and quiet.

**Independent Test**: run the full check and confirm it passes with its duration printed, then
run the screenshot command for a milestone and confirm one image per navigation screen appears
in that milestone's folder, with no window opening.

**Acceptance Scenarios**:

1. **Given** a change to one source file, **When** the targeted test command runs, **Then** only
   tests related to the changed files run.
2. **Given** a clean checkout with dependencies installed, **When** the full check runs, **Then**
   typecheck, lint, unit and integration tests and end-to-end tests all run, the wall-clock
   duration is printed, and the exit code is zero.
3. **Given** the full check takes 300 seconds or more, **When** it finishes, **Then** it prints
   that the budget was exceeded and exits non-zero even if every test passed.
4. **Given** the end-to-end command runs, **When** the browser starts, **Then** it runs headless,
   against a fake AI provider and a temporary library folder, and starts and stops the app
   itself.
5. **Given** the screenshot command runs with milestone `M1`, **When** it finishes, **Then**
   `docs/milestones/M1/` holds one image per navigation screen, in light theme at desktop width.

---

### User Story 4 - Calm, readable visual design in light and dark (Priority: P3)

The app uses a small set of named design tokens (color, type, spacing, radius, focus) with a
light and a dark theme that follows the operating system setting. The tokens are documented so
later features reuse them instead of inventing colors.

**Why this priority**: the wireframes are grey on purpose. The real UI should be calm and
readable from the first screen, and consistent as screens are added.

**Independent Test**: open the app with the system in light, then dark mode, and check text
contrast and the visible focus ring; read the design system document and find each token used.

**Acceptance Scenarios**:

1. **Given** the operating system prefers dark mode, **When** the app opens, **Then** it uses
   the dark theme, and body text meets WCAG AA contrast (4.5:1).
2. **Given** the design system document, **When** a developer reads it, **Then** it lists every
   token with its light and dark value and its intended use.

### Edge Cases

- The saved config file is missing: the default library folder is used and nothing is written
  until the person saves.
- The saved config file is malformed or fails validation: the app still starts on the default,
  and the error names the file and the field (constitution IV); Settings shows the problem.
- The library path starts with `~`: it is expanded to the home folder when used and shown as
  typed.
- The path has surrounding spaces: they are trimmed before validation.
- Saving the same path again succeeds and changes nothing.
- A sub-screen address from the wireframes (for example role detail) is not built yet: it shows
  "Page not found" until the feature that owns it adds it.

## Requirements *(mandatory)*

### Functional Requirements

**Navigation and screens (flow)**

- **FR-001**: The app MUST show a persistent navigation with, in this order: Today, Roles, Prep
  plan, Practice, Question bank, Story bank, History, Coach, Inbox, and Settings visually separated
  at the bottom.
- **FR-002**: Each navigation item MUST open its own screen at its own path (`/today`, `/roles`,
  `/plan`, `/practice`, `/question-bank`, `/story-bank`, `/history`, `/coach`, `/inbox`,
  `/settings`), and the item for the current screen MUST be marked current both visually and for
  assistive technology.
- **FR-003**: Today MUST be the start screen; the root path `/` redirects to `/today`.
- **FR-004**: Each screen other than Settings MUST show a heading with its name, one sentence on
  its purpose, and the milestone it arrives in: Today M4, Roles M3, Prep plan M4, Practice M2,
  Question bank M1, Story bank M6, History M2, Coach M4, Inbox M3.
- **FR-005**: The navigation MUST support later sub-screens being marked under their parent item
  (Roles: role detail, offers; Prep plan: getting started, behind schedule; Practice: live
  screens, feedback; Question bank: question detail, import), so those features only add a
  route.
- **FR-006**: An unknown address MUST show "Page not found" with a link to Today.
- **FR-007**: At widths below 768 px the navigation MUST collapse behind a labelled "Menu" button
  that shows and hides it; at 360 px nothing scrolls horizontally.
- **FR-008**: The app MUST be keyboard and screen-reader usable: a "Skip to content" link, labelled
  landmarks, one level-1 heading per screen, visible focus on every interactive element, and the
  page title naming the current screen.

**Library folder (app-settings, note 4)**

- **FR-009**: Settings MUST show a Library section with the Library folder field, a line stating
  that questions/, stories/, plans/ and sessions/ live there as plain files, and one primary Save
  action.
- **FR-010**: The default library folder MUST be `~/InterviewPrep` when no choice is saved.
- **FR-011**: Saving MUST validate the path: not empty, absolute or starting with `~/`, and not
  an existing file. Invalid input MUST produce a plain error naming the problem, and the stored
  choice MUST NOT change.
- **FR-012**: Saving a valid path MUST create the folder (and missing parents) if it does not
  exist, then store the choice in a small human-readable YAML config file that the server reads
  on each request. Only the library folder itself is created, not its subfolders. The config
  file lives at `~/.config/interview-prep/config.yaml` (honoring `XDG_CONFIG_HOME`), or at the
  path in `INTERVIEW_PREP_CONFIG` when set.
- **FR-013**: Save results MUST be announced immediately (status region): "Saved" on success, the
  error otherwise. The Save button MUST be disabled while saving.
- **FR-014**: The config file MUST be validated when loaded; a malformed file MUST NOT stop the
  app, and the error MUST name the file and the field.
- **FR-015**: Settings MUST NOT show AI provider, voice, privacy, export or re-scan controls in
  this feature (they arrive with features 005, 017 and later).

**Server**

- **FR-016**: The server MUST listen on the loopback address only and expose a health check that
  reports it is running and its version.
- **FR-017**: The server MUST expose reading and updating the library setting, returning the
  path as stored, the resolved absolute path, and whether the folder exists.
- **FR-018**: Request bodies MUST be validated, and invalid requests MUST get a structured error
  with a plain message and the offending field.

**Design system**

- **FR-019**: Visual styling MUST come from named design tokens for color, typography, spacing,
  radius, shadow and focus, with light and dark values following the operating system
  preference. There is no manual theme switch in this feature.
- **FR-020**: The tokens MUST be documented in `docs/design-system.md` with values and intended use.
- **FR-021**: Text and interactive colors MUST meet WCAG AA contrast in both themes.

**Developer tooling**

- **FR-022**: The project MUST provide commands for: running the app for development (server and
  web together), targeted tests for changed files, all unit and integration tests, end-to-end
  tests, the full check, screenshots, lint, and typecheck.
- **FR-023**: The full check MUST run typecheck, lint, unit and integration tests and end-to-end
  tests, print its wall-clock duration, and exit non-zero on any failure, any skipped test, or a
  duration of 300 s or more.
- **FR-024**: End-to-end tests MUST run headless and in parallel, start the real server and web
  app themselves with the fake AI provider and a temporary library folder, and never use headed,
  UI or debug modes. No command may open a visible browser window.
- **FR-025**: The screenshot command MUST take a milestone name (argument or environment
  variable), capture each navigation screen headlessly, and write the images to
  `docs/milestones/<milestone>/`.
- **FR-026**: Unit and integration tests MUST run in-process without opening network ports, and
  no test may call a real AI provider, network or CLI.
- **FR-027**: Every navigation screen MUST have end-to-end coverage.

### Key Entities

- **Navigation destination**: a screen the navigation lists. Attributes: label, address, purpose
  line, milestone it arrives in, sub-screens it covers, whether it sits at the bottom.
- **App config**: the small YAML file of app-level settings. In this feature it holds only the
  library folder path as typed. Later features add fields; unknown fields are kept.
- **Library setting**: the stored path, its resolved absolute path, and whether the folder exists.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From a fresh checkout with dependencies installed, the app is running and showing
  Today within 10 seconds of the single start command.
- **SC-002**: All 10 navigation items open the correct screen in one click or key press, at both
  desktop width and 360 px.
- **SC-003**: Changing the library folder takes one edit and one save, and the result is shown
  in under 1 second.
- **SC-004**: The full check finishes in under 300 seconds (target under 60 s for this feature),
  green, with zero skipped tests, and prints its duration.
- **SC-005**: No browser window appears on screen during end-to-end tests or screenshots.
- **SC-006**: Automated accessibility checks report no serious or critical violations on any
  navigation screen in either theme.

## Assumptions

- A single local user; no accounts, no telemetry (constitution).
- The app config file is separate from the library folder, because it says where the library is.
- AI providers are not used by any screen in this feature; the fake provider setting is passed to
  the server only so the test harness is ready for feature 005.
- Placeholder copy for each screen comes from the wireframe screen purposes in
  `docs/wireframes/README.md`.
- The developer machine runs Node 22 or later (25 today) and has a Chromium build that Playwright
  can install.
- The "flow" wireframe (the flow map) is a design artifact; in the app it is realized as the
  navigation structure, not a separate screen.
