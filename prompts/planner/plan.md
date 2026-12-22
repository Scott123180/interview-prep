---
job: planner
description: The prep plan request (012). The candidate's intake, included roles, measured scores and the question bank are rendered from data by the app.
variables: [today, weeks, weekly_minutes, practice_days, rules, direction, level_today, current_role, self_ratings, scores, notes, roles, categories, collections, questions]
---
Build the prep plan.

Today: {{today}}

# Weeks

{{weeks}}

# Time and rules

Weekly minutes: {{weekly_minutes}}
Practice days: {{practice_days}}
{{rules}}

# The candidate

Direction and target levels: {{direction}}
Level today: {{level_today}}
Current role: {{current_role}}

Self-ratings (1-5, a starting guess):
{{self_ratings}}

Measured scores from graded mock interviews (1-5):
{{scores}}

Notes or résumé:
{{notes}}

# Roles to plan for

{{roles}}

# Interview categories

{{categories}}

# Collections

{{collections}}

# Questions in the bank

{{questions}}
