## Requirements
- Families share albums; uploads from phones
- 10M users, 2 uploads/day each, 3 MB per photo

## Estimates
- 20M uploads/day ≈ 230/s, peak 700/s
- 60 TB/day new storage

## Decisions
- Bytes in object storage, metadata in a database
- Serve thumbnails through a CDN
