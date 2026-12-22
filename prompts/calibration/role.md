---
job: calibration
description: The calibration request for one role (009). The role's fields and the scale's levels are rendered from data by the app.
variables: [company, title, track_name, level_name, job_description, levels]
---
Map this role onto the app's level scale.

Company: {{company}}
Job title: {{title}}
Track: {{track_name}}
The company's level name: {{level_name}}

# Job description

{{job_description}}

# Levels of the app's scale for this track

{{levels}}
