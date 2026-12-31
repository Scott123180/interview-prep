---
id: design-payment-system
title: Design a payment system
category: system-design
subcategory: transactions
tracks: [ic, em]
levels: [staff, senior_staff, principal, senior_em, director]
difficulty: hard
tags: [payments, idempotency, reconciliation]
why_asked: "Payments are a favorite for testing correctness under failure: idempotency, state machines, double-entry records and reconciliation with an external party."
signals:
  - Models payments as a state machine
  - Uses idempotency keys end to end
  - Keeps a double-entry ledger
  - Reconciles with the provider's records
  - Handles timeouts by checking status instead of retrying blindly
pitfalls:
  - Retries a timed-out charge without an idempotency key
  - Treats the provider's response as always available
follow_ups:
  - What happens if your service crashes after charging but before recording?
  - How do refunds work?
  - How do you find mismatches with the provider?
references:
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
---
Design how an online marketplace charges buyers and pays sellers through an outside payment provider. No payment may be charged twice or lost, even when calls time out.

Cover the payment flow, idempotency, the internal ledger and reconciliation.
