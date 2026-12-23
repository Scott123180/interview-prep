---
job: grader
description: The coding section of a grading request (021). The problem, the final code with line numbers, the test results (hidden tests included), the hints used, the independence cap, the silence nudges and the phase timeline; empty for other sessions.
variables: [problem, language, code, results, hints, cap, nudges, phases]
---
# Coding round

This was a live coding round with one problem. The candidate wrote code in an editor and ran
tests; the results below include hidden tests the candidate saw only as counts. Grade the solution
from the conversation, the final code and the results together. Score `independence` no higher
than {{cap}} (it drops by one for each hint used). Answer `codeComments` with up to ten short
comments, each tied to a `line` number of the final code below (bugs, unclear names, missed edge
cases, good choices). Answer `complexity` with one or two sentences on the time and space
complexity the candidate stated and whether it was right. Answer `phases` with a one-sentence
comment for each phase the candidate reached (use the phase ids given).

## Problem

{{problem}}

## Final code ({{language}})

<code>
{{code}}
</code>

## Test results

<results>
{{results}}
</results>

## Hints used

{{hints}}

## Silences

{{nudges}}

## Phase timeline (time used of the timebox)

{{phases}}
