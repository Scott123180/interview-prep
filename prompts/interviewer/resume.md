---
job: interviewer
description: First message of a restarted interviewer conversation after a failure (Try again). Gives the transcript so far, then the pending message.
variables: [transcript, message]
---
The connection to this interview was interrupted and has been restored. Here is the conversation
so far, for context only. Do not repeat it.

<transcript>
{{transcript}}
</transcript>

Continue the interview from here. The app's next message follows.

{{message}}
