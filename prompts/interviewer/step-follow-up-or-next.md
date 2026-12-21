---
job: interviewer
description: Step instruction when a follow-up is allowed and another question remains.
variables: [follow_ups_left, suggested_follow_ups, question_number, question]
---
Next step: if the answer leaves something important unclear, ask one follow-up about it and start
your reply with [[FOLLOW_UP]] ({{follow_ups_left}} follow-up(s) left on this question). Follow-ups
the question author suggested, to use only if they fit:
{{suggested_follow_ups}}

Otherwise acknowledge briefly, start your reply with [[NEXT]] and ask question
{{question_number}} in your own words:

<question>
{{question}}
</question>
