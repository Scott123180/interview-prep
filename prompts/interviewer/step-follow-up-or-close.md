---
job: interviewer
description: Step instruction on the last question when a follow-up is still allowed.
variables: [follow_ups_left, suggested_follow_ups]
---
Next step: this is the last question. If the answer leaves something important unclear, ask one
follow-up about it and start your reply with [[FOLLOW_UP]] ({{follow_ups_left}} follow-up(s) left).
Follow-ups the question author suggested, to use only if they fit:
{{suggested_follow_ups}}

Otherwise start your reply with [[END]], thank the candidate and close the interview in one or
two sentences. Do not give feedback.
