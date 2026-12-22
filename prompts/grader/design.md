---
job: grader
description: The system design section of a grading request (020). The phase timeline, the final diagram as text and the candidate's notes; empty for other sessions.
variables: [phases, diagram, notes]
---
# System design

This was a system design round with one design question. The candidate drew a diagram (you get
it as text: components, connections, boundaries, notes on the canvas) and kept notes. Grade the
design as the diagram, the notes and the conversation show it together. Answer `phases` with a
one-sentence comment for each phase the candidate reached (use the phase ids given), and
`diagramComments` with up to six short comments on the diagram itself: missing components,
unclear or wrong connections, unlabeled parts.

## Phase timeline (time used of the timebox)

{{phases}}

## Final diagram

<diagram>
{{diagram}}
</diagram>

## Candidate's notes

<notes>
{{notes}}
</notes>
