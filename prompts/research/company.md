---
job: research
description: The research request for one role (018). Only the company, the role title and level, and the public job description are sent; the category list is the app's own taxonomy.
variables: [company, title, track_name, level_name, app_level, job_description, today, categories]
---
Research this company for a candidate preparing to interview there.

Company: {{company}}
Role title: {{title}}
Track: {{track_name}}
The company's level name: {{level_name}}
Level on the candidate's scale: {{app_level}}
Today's date: {{today}}

# Job description (public posting)

{{job_description}}

# Question categories (use these ids for reported questions)

{{categories}}
