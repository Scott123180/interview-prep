# Research: Question bank expansion

## R1 Sources (verified 2026-12-31)

Web sources were opened and read on 2026-12-31; only their themes were used, never their text.

| Key | Source | Used for |
|-----|--------|----------|
| amazon-lp | "How to use Amazon's Leadership Principles in your interview", Amazon (aboutamazon.com), 2025 | ownership, customer focus, learning, STAR, measurable results |
| pe-amazon | "Learnings from conducting ~1,000 interviews at Amazon", Steve Huynh, The Pragmatic Engineer | scope/contribution/impact/difficulty, authenticity, pitfalls |
| iio-meta | "How software engineering behavioral interviews are evaluated at Meta", Lior Neu-ner, interviewing.io | motivation, proactivity, ambiguity, perseverance, conflict, empathy, growth, communication; scope by level |
| aced-em | "Engineering Manager Interview Guide", Aced (formerly Exponent) | EM people management, cross-functional, system design scoping |
| leaddev-em | "How to prepare for your engineering manager interview", Vaidehi Joshi, LeadDev, 2026 | poor performance, hiring, promotions, AI tools, story bank |
| kalsey | "Software engineering manager interview questions", Adam Kalsey, 2020 | hiring, staying out of the weeds, information flow, growth |
| hogan-senior | "Interviewing at senior levels", Lara Hogan, 2019 | one-liner + story, leadership philosophy, org design |
| larson-staff-interview | "Interviewing for Staff-plus roles", Will Larson, 2020 | deep dives into past work, presentations, architecture |
| haq-em | "How I learned to crack engineering manager interviews…", Fahim ul Haq, 2026 | root-cause framing, trade-offs, hiring maturity, ownership |
| linkedin-soft | "30 behavioral interview questions to assess soft skills", LinkedIn Talent Solutions | adaptability, culture add, collaboration, prioritization, growth potential |
| hello-sd | "System Design in a Hurry", Hello Interview | evaluation areas, problem catalog |
| sd-primer | "The System Design Primer", Donne Martin, GitHub | system design topics |
| majors-pendulum | "The Engineer/Manager Pendulum", Charity Majors, 2017 | manager vs engineer career questions |
| bhayani-questions | "Questions to Ask Your Interviewer", Arpit Bhayani, 2024 | questions for them |
| muse-tmay | "How to Answer 'Tell Me About Yourself'", The Muse | present-past-future pitch |
| gitlab-em | "Engineering Manager" job family, GitLab Handbook | EM responsibilities |

Books cited by title and author from general knowledge (never quoted): The Manager's Path
(Fournier), An Elegant Puzzle and Staff Engineer (Larson), The Staff Engineer's Path (Reilly),
Radical Candor (Scott), High Output Management (Grove), Who (Smart, Street), Work Rules! (Bock),
Cracking the Coding Interview (McDowell), Designing Data-Intensive Applications (Kleppmann),
System Design Interview vols 1–2 (Xu; Xu, Lam), Site Reliability Engineering (Beyer et al.),
Accelerate (Forsgren, Humble, Kim), Team Topologies (Skelton, Pais), The Making of a Manager (Zhuo),
Resilient Management (Hogan), Become an Effective Software Engineering Manager (Stanier),
Good Strategy Bad Strategy (Rumelt), Crucial Conversations (Patterson et al.), Thanks for the
Feedback (Stone, Heen), The First 90 Days (Watkins), The Software Engineer's Guidebook (Orosz),
The Five Dysfunctions of a Team (Lencioni), The Fearless Organization (Edmondson), Building
Microservices (Newman), Never Split the Difference (Voss), Thinking in Bets (Duke).

## R2 Taxonomy gaps

- Decision: eleven new subcategories (D-506).
- Rationale: Meta's focus areas include growth and perseverance; Amazon's include delivering results and learning; EM guides list team health, morale and delivery/execution as separate themes; Hello Interview's catalog has feeds, payments, media/streaming and monitoring problems that fit no existing system-design chip; recruiter screens ask strengths/weaknesses, working style and offer logistics.
- Alternatives: tags only (rejected: the bank's category cards and practice-by-subcategory are the main way in); 15+ subcategories (rejected: story matrix too wide at 360 px).

## R3 Authoring and copyright

- Decision: every question, rationale, signal, pitfall and follow-up is written fresh in the house style (short, plain sentences; second person in questions). Common interview prompts ("tell me about a time you disagreed…") are generic, so they are rephrased, not copied; no list is reproduced in order or in full.
- Generator: a one-off script in the scratchpad renders batch YAML into one file per question; the committed Markdown files are the source of truth.

## R4 Deduplication

- Exact: normalized text (the importer's `normalizeText`) and normalized title must be unique across the built-in bank, and must not equal any E2E import fixture question.
- Near: Jaccard similarity on content-word sets (stop words removed) of title + text; any pair ≥ 0.6 fails a test; pairs ≥ 0.45 were reviewed by hand during authoring.

## R5 Performance

- ~380 files parse in well under a second; seed tests build the snapshot once per file. Route tests that build the built-in snapshot do so in `beforeAll`. The full suite was 44.5 s at 030 (D-493).
