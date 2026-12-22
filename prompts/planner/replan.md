---
job: planner
description: Rebuild the remaining weeks of the prep plan (014). Progress, missed items, scores, the roles and the question bank are rendered from data by the app.
variables: [today, weeks, this_week, weekly_minutes, practice_days, rules, layers, done, missed, scores, roles, categories, collections, questions]
---
Rebuild the rest of this prep plan around the candidate's progress. The candidate fell behind;
plan only the weeks below, numbered from 1 (week 1 is this week). Keep the same layers, put
what matters most for the nearest interview first, and leave out what can wait. Do not plan
items again that are already done. Missed items may come back if they still matter.

Today: {{today}}

# Weeks to plan

{{weeks}}

# Time and rules

Time left this week (week 1): {{this_week}} minutes
Weekly minutes (later weeks): {{weekly_minutes}}
Practice days: {{practice_days}}
{{rules}}

# Layers of the plan

{{layers}}

# Done so far

{{done}}

# Missed

{{missed}}

# Measured scores from graded mock interviews (1-5)

{{scores}}

# Roles to plan for

{{roles}}

# Interview categories

{{categories}}

# Collections

{{collections}}

# Questions in the bank

{{questions}}
