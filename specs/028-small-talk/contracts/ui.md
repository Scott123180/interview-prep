# UI contracts: Small talk (028)

## /practice (All options)
- Checkbox "Start with small talk" (loop: "Start round 1 with small talk") after Interviewer voice; hint "A minute or two of warm-up chat before the first question, rated separately." Disabled, unticked, with hint "Small talk is offered before behavioral, people management and open-ended interviews." for design/coding or a loop whose first included round is one.

## /live/:id
- Header tag "Small talk" during the warm-up (loop: "Loop round 1 of N · Small talk").
- Side panel: region "Small talk" card: "Warm-up chat before the first question. Keep it short and friendly; it gets its own rating and does not count toward the interview score." The Answer shape panel returns with question 1.

## /feedback/:id
- Region "Small talk" after the signal and rubric cards: "Rating 3.8/5", a bar per dimension (`<name>: <score> out of 5`) with its comment, the summary, "Tip: …", and an AI-inferred line. Failed: "Small talk could not be rated: <reason>. Grade again to try once more."

## /history/:id
- Transcript section "Small talk" before Q1.
