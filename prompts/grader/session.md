---
job: grader
description: The grading request for one session (007). The rubric, the company values of the session's role (018, empty when none apply), the rehearsed story's key points (019, empty for other sessions), the system design section (020, with the phase timeline, final diagram text and notes; empty for other sessions), the coding section (021, with the final code, test results, hints and phases; empty for other sessions) and the answered questions are rendered from data by the app.
variables: [type_name, level_name, level_summary, persona_name, rubric, company_values, story, design, coding, questions]
---
Grade this mock interview.

Interview type: {{type_name}}
Target level: {{level_name}}. {{level_summary}}
Interviewer persona: {{persona_name}}

# Rubric

{{rubric}}

{{company_values}}

{{story}}

{{design}}

{{coding}}

# Answered questions

{{questions}}
