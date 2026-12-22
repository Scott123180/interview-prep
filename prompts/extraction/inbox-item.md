---
job: extraction
description: The inbox extraction request for one item (010). The item and the candidate's roles are rendered from data by the app.
variables: [title, source, today, roles, text]
---
Suggest updates from this inbox item.

Title: {{title}}
Source: {{source}}
Today: {{today}}

# The candidate's roles

{{roles}}

# The item's text

{{text}}
