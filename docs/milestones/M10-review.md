# M10 review: content and coding

## What you can do now

Run `npm run dev` and open http://127.0.0.1:5173.

1. **A much bigger question bank (032).** Question bank has 290 non-coding questions (33 before),
   across every level and both tracks. Each one has **Why interviewers ask this**, **Common
   pitfalls** and **References**: 42 blogs and books, all in our own words.
2. **Code in containers, 7 languages (033).** Every Run and Submit starts a fresh rootless Podman
   container with no network and strict limits. Code never runs on your machine itself, and there
   is no fallback to that.
   - **Languages:** Python, TypeScript, JavaScript, Java, C++, Go and Ruby.
   - **Setup:** Settings › **Code runner** shows the tool, each image with its size, and **Set up
     languages**. `npm run coding:images` does the same. Everything is already set up on this
     machine, about 1.27 GB.
   - **Speed:** a run starts in about 0.2–0.6 s, and C++ in 1.3 s.
3. **145 coding problems (034).** They cover 15 patterns, with linked lists and trees, examples,
   hidden tests, hints, complexity and references. `npm run coding:verify` checked every problem
   in all 7 languages: 145 of 145 passed.
4. **Coding screen wireframe (035), design only.** Open `docs/wireframes/index.html`:
   - **#live-coding:** the interview round fits one window.
   - **#coding-practice:** a new solo, LeetCode-style mode.
   - **Practice › Solve problems:** the problem list.

   The design note is `specs/035-coding-screen-wireframe/design.md`.

## Screenshots

Wireframe captures, in `specs/035-coding-screen-wireframe/`:

- [Coding round, one window](../../specs/035-coding-screen-wireframe/live-coding-1280x800.png)
- [Solo solving](../../specs/035-coding-screen-wireframe/coding-practice-1280x800.png)
- [Solve problems list](../../specs/035-coding-screen-wireframe/setup-solve-problems-1280x800.png)

App screenshots are in `docs/milestones/M10/`, including the Code runner settings and the live
coding screen in Go.

## Questions for you (wireframe, 035)

Answering these approves the wireframe for M11. The builder's recommendation is first.

1. **Round layout:** dock the interviewer under the problem *(rec)*, under the test console, or in a
   full-width bottom bar?
2. **Solo entry:** a third Practice tab, "Solve problems" *(rec)*, its own navigation item, or only
   from the question bank?
3. **Reference solution:** show the Python reference after the first Submit, and record that you
   saw it *(rec)*, never, or any time? This would reverse 034's hidden-reference rule (D-550).
4. **Plan credit:** solo solves count toward plan items that ask for coding problems but not toward
   readiness *(rec)*, toward nothing, or toward readiness at a lower weight?
5. **Solo timer:** off by default, with time always recorded *(rec)*, or a countdown by difficulty?
6. **System design:** give it the same one-window layout later *(rec: yes, but not in M11)*?

## Decisions to look at (flagged `review`)

- **Question bank:**
  - D-506: 11 new subcategories.
  - D-512: the 257 new questions and their spread.
- **Code runner:**
  - D-517: containers are required.
  - D-518: Ruby is added; Rust, C# and Kotlin are left out.
  - D-522: the images.
  - D-523: the security limits. Rootless Podman here can't set a CPU limit, so the 5 s time limit
    stands in for it.
- **Coding problems:**
  - D-531: 9 new coding subcategories.
  - D-532: ListNode and TreeNode, with trees written as level-order lists.
  - D-535 and D-540: which levels see coding. EM and Senior EM get easy and medium problems,
    Director and above get none.
  - D-537: design problems are a list of operations.
- **Wireframe:** D-547 to D-553 (above).

Gate fix (D-556): `test:all` failed in 2 of 8 runs. Under the full suite's load, `podman info`
went over its 10 s limit, and the failed check was kept. Timeouts are now reported as timeouts,
the checks get 30 s and are retried, and a failed check isn't kept. After that, 5 runs in a row
were green.

Review fix (D-557): the live-coding header's phase pills no longer shrink until their text spills
out. Narrower frames drop upcoming phases' times, then switch to the phase menu. The solo coding
header got the same fix.

Known gaps:

- **Go:** a top-level name that matches one of the harness's imports fails to compile.
- **SELinux:** the read-only mount setting for SELinux machines is untested.
- **Import keywords:** `exec` and `grow` still put some imported prompts in the wrong category.
  This predates M10.

## Blocked or deferred

Nothing blocked. M11 waits for your answers to the six wireframe questions.

## Numbers

- **Features done:** 4 of 4 (032 to 035).
- **Tests:** 3,560 Vitest (the runner, reference-solution and node-type tests start real
  containers), 83 Playwright and the
  sidecar pytest suites, none skipped.
- **Full `test:all`:** 61–62 s against the 300 s budget, green 5 times in a row.
- **Screenshots:** all 61 captures green twice in a row.

## Next milestone

M11: build the approved coding screen and the solo practice mode (036).
