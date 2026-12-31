# Feature Specification: Coding problem expansion

**Feature Branch**: `034-coding-problem-expansion`

**Created**: 2026-12-31

**Status**: Draft

**Input**: Roadmap feature 034 (M10 Content and coding): "A much bigger set of coding problems with tests, starters for every language, hints and complexity, sourced and written in our own words". Screens: `question-bank`, `question`. Your input (M9, D-423 and D-424):

> "I want a concerted effort to improve the question bank collection. there must be tons of blogs on the internet and references from hiring and management books with questions that people like to ask and why. that would be a great benefit to the program if you could beef up that the same with the coding problems."

Feature 032 grew the non-coding bank; this feature does the same for coding problems.

## Clarifications

### Session 2026-12-31

- Q: Which coding subcategories should the taxonomy gain? → A: Nine, one per pattern family the research names: `two-pointers` (Two pointers & sliding window), `stacks-queues` (Stacks & queues), `binary-search` (Binary search), `heaps` (Heaps & top-k), `linked-lists` (Linked lists), `backtracking` (Backtracking), `greedy` (Greedy), `bit-math` (Bits & math) and `data-structure-design` (Data structure design), for 15 coding subcategories in all. Hashing and strings stay in Arrays & strings, tries go in Trees, and topological sort, union-find and shortest paths go in Graphs, each with a tag, so no chip holds only two or three problems.
- Q: Should linked lists and trees be real node types or be written as arrays? → A: Real node types, `ListNode` and `TreeNode` with the field names interview tools use (`val`, `next`, `left`, `right`), alone or in a list, in all seven languages. Tests write a list as its values and a tree as its level-order array with null for a missing child; an empty array is "no node". Arrays alone would turn pointer problems (reverse, merge, detect a cycle) into array problems.
- Q: Where do the reference solutions live, and does the user see them? → A: One Python file per problem beside the coding tests, not in the bank; they prove the tests are right and are not shown in the app, so a practice round is never spoiled. Showing model solutions is a separate feature.
- Q: What runs in the full suite and what only in the verify command? → A: The full suite runs every problem's Python reference against all its tests in a real container, checks every problem file's quality and generated starters without containers, and proves the node types in all seven languages with reference solutions for two list and two tree problems. The verify command adds the starter of every problem in every language and the Python references, which is too slow for the 300 s budget.
- Q: Which levels and tracks do the new problems get? → A: IC: easy problems at Senior and Staff; medium and hard at all four IC levels. EM: a chosen set of easy and medium problems (practical ones: hashing, strings, intervals, simple graphs and design) also at EM and Senior EM; none at Director or above and no hard ones. The EM standard loop is unchanged.

## Background

- The built-in coding set has 8 questions; 7 have a `coding:` block (tests, hints, complexity) and the bounded-concurrency question has none because asynchronous tasks do not fit the function-and-value harness (D-357).
- 033 gave problems a language-neutral signature (`int`, `long`, `double`, `bool`, `string`, `T[]`, `map<string, T>`, D-524) from which every language's signature and starter are generated, and runs code in seven languages (Python, TypeScript, JavaScript, Java, C++, Go, Ruby) in pinned containers. Comparison happens in the server (D-525).
- 032 added `why_asked`, `pitfalls` and `references` to questions, shown on the question page and given to the coach. The coding questions do not have them yet.
- Wireframe `question-bank` notes: categories with counts and subcategory chips; the taxonomy is a data file; one Markdown file per question in a folder per category/subcategory. Wireframe `question` notes: metadata, signals, follow-ups, matching stories, attempts.
- Coding rounds take only questions with a `coding:` block (021, D-357). Practice by category, random practice, the coach's pick (025), the plan (012), loops (023) and role rounds (011) all choose from the bank. The IC standard loop has a coding round; the EM loop does not.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Practice coding across every common pattern (Priority: P1)

A senior engineer preparing for coding rounds opens the Question bank's Coding category and finds well over a hundred problems spread across the patterns interviewers use (hashing, two pointers, sliding window, stacks, binary search, intervals, heaps, linked lists, trees, tries, graphs, backtracking, greedy, dynamic programming, bit manipulation and math, data-structure design), each a subcategory chip, at easy, medium and hard. Every one can start a coding round in any of the seven languages with runnable tests.

**Why this priority**: seven runnable problems run out after a week; the coding round is only useful with a deep, varied set.

**Independent Test**: open Coding in the Question bank; count at least 120 problems, at least 4 in every subcategory, all three difficulties; open any new problem and start a coding round; Run returns example results.

**Acceptance Scenarios**:

1. **Given** the built-in bank, **When** the Coding category opens, **Then** it lists at least 127 problems with tests, every coding subcategory except Concurrency (D-357, D-538) has at least 4, and easy, medium and hard each have at least 25.
2. **Given** any new problem, **When** a coding round starts, **Then** all seven languages offer a signature and starter code that compiles or loads and runs every example to a result.
3. **Given** a correct solution, **When** Submit runs, **Then** every example and hidden test passes; the hidden tests include edge cases (empty input, a single element, duplicates, limits).
4. **Given** practice by subcategory (for example Linked lists), **When** a round starts, **Then** it draws a problem from that subcategory.

### User Story 2 - Linked lists and trees as real structures (Priority: P1)

The user practices linked-list and binary-tree problems the way interviews ask them: the function receives and returns list nodes and tree nodes in their chosen language, and the test results show the lists and trees as readable arrays.

**Why this priority**: linked lists and binary trees are interview staples; flattening them to arrays loses the pointer work interviewers test.

**Independent Test**: start the "reverse a linked list" problem in each language; the starter shows the node definition; a correct solution passes; a wrong one shows the expected and actual list as arrays.

**Acceptance Scenarios**:

1. **Given** a problem whose signature takes a list node, **When** the starter opens, **Then** it shows how a node is defined in that language (value and next) and returns an empty list by default.
2. **Given** a tree problem, **When** a test runs, **Then** the tree is built from its level-order array (missing children written as null) and a returned tree is shown the same way.
3. **Given** a solution that returns a list with a cycle, **When** the test runs, **Then** that test fails with a message saying the list has a cycle, and the run does not hang.

### User Story 3 - Know why a problem is asked and where it comes from (Priority: P2)

Before or after a round, the user opens a coding problem and reads why interviewers ask it, what a strong answer shows, the common pitfalls, follow-ups, the reference complexity (after the round) and the books and articles that describe the pattern.

**Why this priority**: D-424 asks for problems "people like to ask and why"; the intent makes the practice transfer.

**Independent Test**: open any built-in coding problem; it shows why it is asked, at least three signals, at least two pitfalls, at least two follow-ups and at least one reference.

**Acceptance Scenarios**:

1. **Given** any built-in coding problem (new or one of the 8 existing), **When** its page opens, **Then** it shows why it is asked, signals, pitfalls, follow-ups and references.
2. **Given** a problem's text, examples and tests, **When** compared with well-known problem sites, **Then** they are written in our own words with our own data, and no reference cites a problem-site number.

### User Story 4 - Lighter problems for engineering managers (Priority: P2)

An engineering manager whose loop includes a coding screen picks Coding practice at their level and gets easy and medium problems suited to a manager's coding round.

**Why this priority**: some EM loops include a lighter coding round; today an EM level finds no coding problem at all.

**Independent Test**: choose practice type Coding at level EM; a round starts with an easy or medium problem.

**Acceptance Scenarios**:

1. **Given** EM levels EM and Senior EM, **When** coding practice is chosen, **Then** at least 20 problems are offered, all easy or medium.
2. **Given** the EM standard loop, **When** it runs, **Then** it is unchanged (no coding round added).

### User Story 5 - Problems are checked, not trusted (Priority: P2)

A maintainer (or another agent) adding or editing problems runs one command that checks every problem: the starter in every language compiles or loads and runs, and the reference solution passes every test. The regular full test suite also verifies every problem's reference solution and file quality without exceeding the time budget.

**Why this priority**: 120+ problems with wrong expected values would teach the wrong answer; a check keeps them honest.

**Independent Test**: break one expected value in a problem file; the full suite fails naming that problem and test; the verify command reports it too.

**Acceptance Scenarios**:

1. **Given** the built-in problems, **When** the full suite runs, **Then** every problem's reference solution passes all its tests, and every problem has examples, hidden tests, 3 or 4 hints, complexity, constraints and starters for all seven languages.
2. **Given** the verify command, **When** it runs, **Then** it reports per problem and language whether the starter runs and the reference passes, and exits non-zero on any failure.

### Edge Cases

- A list-node or tree-node argument that is empty (`[]`) arrives as no node (null / None / nil); a function returning no node is read as `[]`.
- A tree array whose first value is null, or a list array holding null, is a file error that names the file and field.
- A returned tree or list larger than a safety cap, or a list with a cycle, fails that test with a clear message instead of hanging.
- Node types nested deeper than a list of nodes (for example a map of trees) are rejected at load with a message naming the allowed forms.
- The bounded-concurrency question still has no tests: it stays out of coding-round selection and its page says it has no tests yet (D-357).
- A user's own library problem in the 021 form or with 033 types keeps working unchanged.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The built-in bank MUST hold at least 120 new coding problems with a `coding:` block, in addition to the 7 existing ones.
- **FR-002**: The coding taxonomy MUST gain nine subcategories (two-pointers, stacks-queues, binary-search, heaps, linked-lists, backtracking, greedy, bit-math, data-structure-design) for 15 in all, so each pattern named in User Story 1 belongs to a subcategory; every coding subcategory except concurrency MUST hold at least 4 problems with tests.
- **FR-003**: Each difficulty (easy, medium, hard) MUST have at least 25 coding problems with tests; every IC level MUST have at least 40. Easy problems are offered at Senior and Staff, medium and hard at all four IC levels.
- **FR-004**: At least 20 easy or medium problems MUST be offered to the EM track at the EM and Senior EM levels; no hard problem, and no Director or Sr Director level, is offered to the EM track. The EM standard loop is unchanged.
- **FR-005**: Every coding problem with tests MUST have a statement with an example, 1 to 10 examples, at least 6 hidden tests (at most 30) including edge cases, constraints, 3 or 4 hints laddered from a nudge to an approach to pseudocode, and a reference time and space complexity.
- **FR-006**: Every built-in coding question (including the existing 8) MUST have `why_asked`, at least 3 signals, at least 2 pitfalls, at least 2 follow-ups and at least 1 reference; references name the source of the pattern or the reason it is asked, are real (web pages with the day they were read, books with title and author), and never cite a problem-site problem number.
- **FR-007**: Problem statements, examples and tests MUST be written in our own words and with our own data; problem titles and statements MUST NOT duplicate each other within the bank.
- **FR-008**: The neutral signature MUST support `ListNode` (a singly linked list of integers, fields `val` and `next`) and `TreeNode` (a binary tree of integers, fields `val`, `left` and `right`), alone or as a list (`ListNode[]`, `TreeNode[]`), as parameters and return types, in all seven languages. Tests write a list as an array of its values and a tree as its level-order array with null for missing children.
- **FR-009**: Starters for problems using these types MUST show the language's node definition as a comment and return "no node" by default; the harness provides the node types so the person does not define them.
- **FR-010**: A returned list with a cycle, or a returned structure above 100,000 nodes, MUST fail that test with a message, not stop the run.
- **FR-011**: Design-style problems (for example an LRU cache) MUST be expressed as a function over a sequence of operations returning the results of the queries, so they run in the existing harness.
- **FR-012**: Every coding problem with tests MUST have a Python reference solution kept with the tests (not in the bank and not shown in the app), and the full suite MUST prove each reference passes all its problem's tests in a real container.
- **FR-013**: The full suite MUST check each problem's file quality (FR-005, FR-006) and that its starters are generated for all seven languages; the node types MUST be proven in every language by real-container tests with reference solutions for two list problems and two tree problems.
- **FR-014**: A verify command MUST run, for every problem, each language's starter against the examples and the reference solution against all tests, and report failures by problem and language with a non-zero exit.
- **FR-015**: Practice selection, the coach's pick, the plan, loops and role rounds MUST keep working with the larger set; coding rounds MUST still take only problems with tests, and the bounded-concurrency question keeps D-357's behavior.
- **FR-016**: The full suite MUST stay under 300 seconds with zero skipped tests.

### Key Entities

- **Coding problem**: a question in category `coding` with a `coding:` block (signature, examples, hidden tests, constraints, hints, complexity, compare mode) plus `why_asked`, signals, pitfalls, follow-ups and references.
- **Node types**: `ListNode` (value, next) and `TreeNode` (value, left, right), written in tests as arrays.
- **Reference solution**: one correct solution per problem, kept as a test fixture, run against every test.
- **Coding subcategory**: a pattern chip in the taxonomy's coding category.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The Coding category shows at least 127 problems with tests (7 existing + at least 120 new), across 15 subcategories.
- **SC-002**: 100% of problems with tests have a reference solution that passes every example and hidden test in the full suite.
- **SC-003**: The verify command reports 100% of starters running in all seven languages and 100% of references passing.
- **SC-004**: A user practicing one coding problem a day for four months would not repeat a problem.
- **SC-005**: The full suite completes in under 300 seconds with zero skipped tests.

## Assumptions

- Reference solutions are written once per problem in Python (the harness's comparison is language-independent); the seven-language matrix stays for the 7 seed problems plus the node-type problems.
- Node values are 32-bit integers; other value types for nodes are out of scope.
- Class-style design problems (the person writes a class whose methods the harness calls) are out of scope; operation-sequence functions cover them.
- The EM standard loop stays as is; EM coding practice is available by choosing the coding type.
- Sources are cited for patterns and the reason a problem is asked; problem sites are not cited by problem number.
