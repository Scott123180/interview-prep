---
id: design-multi-tenant-saas
title: Design data isolation for a multi-tenant product
category: system-design
subcategory: storage
tracks: [ic, em]
levels: [staff, senior_staff, senior_em, director]
difficulty: hard
tags: [multi-tenancy, isolation, scaling]
why_asked: Multi-tenancy questions test trade-offs between cost, isolation, noisy neighbors and operations. They often lead into how the business and the architecture interact.
signals:
  - Compares shared tables, schemas per tenant and dedicated databases
  - Handles noisy neighbors with limits or isolation
  - Offers a path for large or regulated tenants
  - Considers migrations and operations across many tenants
pitfalls:
  - One approach for all tenants without trade-offs
  - Ignores the risk of leaking data between tenants
follow_ups:
  - How do you move a tenant to a dedicated database?
  - How do you prevent one tenant's query from hurting others?
  - How do you back up and restore one tenant?
references:
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
---
A B2B product serves 20,000 companies from shared infrastructure; a few of them are a hundred times larger than the rest, and some demand that their data be kept separate.

Design how tenant data is stored and isolated, and how you handle the very large tenants.
