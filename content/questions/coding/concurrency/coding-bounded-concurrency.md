---
id: coding-bounded-concurrency
title: Run tasks with a concurrency limit
category: coding
subcategory: concurrency
tracks: [ic]
levels: [senior, staff]
difficulty: hard
tags: [concurrency, async]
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
---
Write a function that takes a list of asynchronous tasks (functions that return a promise or a future) and a limit k. It runs the tasks with at most k in flight at any moment and returns their results in the original order. If a task fails, the function reports the failure; agree with your interviewer whether the other tasks keep running.

Use the language you are most comfortable with.
