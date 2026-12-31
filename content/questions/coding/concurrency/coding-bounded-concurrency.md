---
id: coding-bounded-concurrency
title: Run tasks with a concurrency limit
category: coding
subcategory: concurrency
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [concurrency, async]
why_asked: "A practical concurrency question: a worker pool or semaphore with ordered results shows whether you reason about races, not just syntax."
signals:
  - Clarifies failure behavior and result order up front
  - "Uses a correct worker-pool or semaphore pattern; never more than k running"
  - Keeps results in input order by index
  - Handles an empty list and k larger than the number of tasks
  - Reasons about races and tests with tasks of different durations
follow_ups:
  - How would you add a timeout per task?
  - How would you cancel the remaining tasks on the first failure?
  - How do you test that no more than k tasks ever run at once?
  - How would you add retries with backoff?
pitfalls:
  - "Starts every task at once and ignores the limit"
  - "Collects results in finish order instead of input order"
  - "Hangs when the list is empty or a task fails"
references:
  - title: "Tech Interview Handbook"
    author: "Yangshun Tay"
    publisher: "GitHub"
    url: https://github.com/yangshun/tech-interview-handbook
    accessed: 2026-12-31
  - title: "Semaphore (programming)"
    publisher: "Wikipedia"
    url: https://en.wikipedia.org/wiki/Semaphore_(programming)
    accessed: 2026-12-31
  - title: "Thread pool"
    publisher: "Wikipedia"
    url: https://en.wikipedia.org/wiki/Thread_pool
    accessed: 2026-12-31
---
Write a function that takes a list of asynchronous tasks (functions that return a promise or a future) and a limit k. It runs the tasks with at most k in flight at any moment and returns their results in the original order. If a task fails, the function reports the failure; agree with your interviewer whether the other tasks keep running.

Use the language you are most comfortable with.
