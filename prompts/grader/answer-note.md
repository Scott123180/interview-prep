---
job: grader
description: The request for a note on one answer (029). The rubric, the question and its transcript up to and including the answer to note are rendered from data by the app.
variables: [type_name, level_name, rubric, question, transcript, answer_number]
---
Write a short note on the candidate's latest answer (answer {{answer_number}} of the interview).

Interview type: {{type_name}}
Target level: {{level_name}}

# Rubric

{{rubric}}

# Question

{{question}}

# Transcript of this question so far

{{transcript}}
