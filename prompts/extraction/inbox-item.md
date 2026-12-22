---
job: extraction
description: The inbox extraction request for one item (010). The item, the candidate's roles and the story competencies (019) are rendered from data by the app.
variables: [title, source, today, roles, competencies, text]
---
Suggest updates from this inbox item.

Title: {{title}}
Source: {{source}}
Today: {{today}}

# The candidate's roles

{{roles}}

# Story competencies

{{competencies}}

# The item's text

{{text}}
