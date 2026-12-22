---
job: grader
description: The grading request for one session (007). The rubric and the answered questions are rendered from data by the app.
variables: [type_name, level_name, level_summary, persona_name, rubric, questions]
---
Grade this mock interview.

Interview type: {{type_name}}
Target level: {{level_name}}. {{level_summary}}
Interviewer persona: {{persona_name}}

# Rubric

{{rubric}}

# Answered questions

{{questions}}
