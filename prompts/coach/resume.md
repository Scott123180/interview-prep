---
job: coach
description: First message of a new coach conversation for a saved or interrupted one (015). Gives the conversation so far, then the pending message.
variables: [transcript, message]
---
This coaching conversation is being continued. Here is the conversation so far, for context only.
Do not repeat it or answer it again.

<transcript>
{{transcript}}
</transcript>

The candidate's next message follows.

{{message}}
