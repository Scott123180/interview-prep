# UI: Full loop

## /practice › All options, type Full loop

- The Full loop type chip is available (no "Coming in M8"). Choosing it sets Length to 45 min.
- Interviewer, Pushback and Questions from are replaced by a "Rounds" section:
  - a note: for a role, "<Company>'s upcoming rounds"; with no upcoming rounds, "<Company> has no
    upcoming rounds, so this is the standard <track> loop. Add rounds on the role page." (link);
    for General, "The standard loop for <track name>"; without one, "Your scale has no standard
    loop for <track name>. Add `loop:` to scale.yaml, or practice for a role." and Start disabled;
    when rounds were cut, "Only the first 8 rounds are used (N more)."
  - an ordered list; each round is a group labelled "Round N: <name>" with a Type select (the
    available types plus "Leave out") and an Interviewer select (personas allowed for the role).
  - a summary line: "N rounds · about H h M min" (minutes lengths) or "N rounds".
- Practice for still offers General and the roles; choosing a role does not change the type away
  from Full loop; the Round select is hidden.
- The primary button reads "Start loop"; it is disabled with the hint "Pick a type for at least
  one round." when every round is left out. A refusal shows the message (naming the round).
- `?type=full-loop` (with or without `role=`) opens All options on Full loop.

## /live/:id for a loop round

- The header tag reads "Loop round N of M · Question X of Y" (or the phase tag for design/coding
  rounds, prefixed "Loop round N of M · ").
- End (confirmed) stays on the screen. The ended panel ("Round N of M done." or "Loop complete.")
  has one primary button: "Start round N+1: <name>" or "See the loop report", and links "Loop
  overview" and "See this round's feedback". While starting: "Starting round N+1…". A refusal is
  shown with role=alert.

## /loops/:id (new)

- h1: the loop title; a line "Created <date> · <level>" and, for a role, a link to the role.
- A note: "Each round is graded on its own, like any session. Graded rounds count toward
  readiness for <company>'s rounds." (role loops) / "...count toward your foundation readiness."
- Primary action (one at a time): "Rejoin round N" (link to /live), "Start round N: <name>",
  "Grade the loop" (while grading: "Grading round N of M: <name>…", progress role=status), none.
- Round list (ordered list): "Round N · <name>", "<type> · <interviewer> · <length>", status text
  (Not started, Running, Complete, Ended early, Interrupted), the signal label and "score X.X / 5"
  when graded, links "Feedback" (/feedback/:id) and "Session" (/history/:id) once started.
- Debrief card when every round is graded: "Loop signal (practice estimate): <signal>",
  "Strongest: Round N · <name> (X.X)", "Weakest: Round N · <name> (X.X)".
- Unknown loop: "There is no loop "<id>"." with a link to Practice.

## /history (Sessions) and /history/:id

- A loop round's row shows the link "Loop round N of M" to /loops/:id; the session page shows
  "Part of a full loop: round N of M" linking to the loop.

## /roles/:slug Prep tab, rounds card

- Next to "Practice for <company>": "Practice the full loop" → `/practice?role=<slug>&type=full-loop`
  (shown when the role has at least one upcoming round).
