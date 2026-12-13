# AGENT.md : AI Literacy Learning Platform

**Current release.** The welcome is public. Essentials lessons and final assessments need a free account and can be taken in any order. Each check shows its configured question count, pass mark and retry policy. The Essentials and its certificate are free. Deep Dive courses are paid after their free chapters. Organisations and opening courses with points are built but switched off (`src/lib/features.ts`). See `README.md` for access and pricing. Decisions that later ones replaced are listed under "Superseded" in section 4.

## 1. Mission

Build a reliable, accessible AI literacy learning platform for people with little or no technical background.

The platform bridges the gap between technical AI knowledge and everyday understanding.

This is a broad public education initiative. One specialist programme sits alongside it: **AI for Testers**, a Deep Dive course for software testers (first approved as an early-access course for Testers Connect members, 16 Nov 2026). Since 10 Dec 2026 it lives in the Deep Dive: `/testers` redirects to `/deep-dive#ai-for-testers`, and the early-access form is gone. Until the course is published in the lesson builder, the Deep Dive shows it as coming soon with the 7 chapters in `src/content/testers.ts`. Its chapters are loaded by `scripts/load-ai-for-testers.ts` from `scripts/ai-for-testers/`. The rest of the platform stays general-audience.

The primary goal is to help learners understand AI through plain-language explanations, visual learning, guided practice, and verified assessments.

## 2. Source of Truth

Use the approved Product Requirements Document (PRD) as the primary source of requirements.

Do not invent product features, business rules, acceptance criteria, or curriculum content.

Maintain traceability between:

- PRD requirements
- User stories
- Implementation tasks
- Tests
- Delivered functionality

If requirements are missing, ambiguous, or contradictory:

1. Record the question.
2. Explain its impact.
3. Propose options where helpful.
4. Request approval before implementing the decision.

## 3. Confirmed Product Requirements

### Learning Experience

- Visual-first, narrated educational videos.
- Diagrams, animations, and practical demonstrations.
- Watch & Listen: continuous narrated illustrated films with captions, transcripts and learner-controlled playback.
- Read & Explore: separate interactive formative guides with progressive discovery, meaningful feedback and a complete accessible reading alternative.
- Guide activities are unscored and never consume official assessment attempts or satisfy progression.
- Written guides must not simply duplicate video transcripts.
- Learners can revisit lessons.
- Plain-language explanations before technical terminology.
- Examples relevant to different occupations and everyday life.
- Responsive and accessible learning interfaces.

### Narration production rule

- All Buggle Learn narration audio uses the user's own ElevenLabs voice. The welcome, Lesson 1 and Lesson 2 already use it.
- The credentials are `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID`. Both have already been added to `.env.local`, which is never committed. Never print, log, commit or copy their values anywhere else. If either is missing, ask the user to add it; do not substitute another voice.
- Use only `ELEVENLABS_VOICE_ID` for narration. Do not use any other ElevenLabs voice, another text-to-speech service, or browser speech.
- Before producing any new lesson narration, present its script for review. Generate the audio only after the user approves the script.
- Check that the generated audio matches the approved script, then align the animation, captions and transcript to the words actually spoken.
- Reuse existing approved narration for its own lesson without regenerating it. When the user supplies or approves a replacement, use the latest version for that lesson after checking its content. Clarify any mismatch before changing the published lesson.

### Assessments

- Mandatory knowledge checks throughout the learning path.
- Learners must achieve the approved passing score before progressing.
- Learners can review material and retry failed assessments.
- Assessment results must be validated and stored securely on the server.
- Each Essentials module ends with a final assessment.

### Certification

- One free Essentials certificate after every Essentials module, including each final assessment (see 4A). Module certificates issued before that still show and verify.
- Each finished Deep Dive course earns its own certificate.
- Certificate type: Certificate of Completion.
- Certificates must not claim external accreditation.
- Certificate eligibility must be verified server-side.
- Certificates must include the learner's name, programme title, and completion date.

### Curriculum Direction

1. Foundations of Artificial Intelligence
2. Types of AI Systems
3. Machine Learning
4. Generative AI and Large Language Models
5. AI Agents and Workflows
6. Practical No-Code AI-Assisted Workflows

The detailed curriculum and scope of later modules require approval.

## 4A. lms-platform branch (approved 24 Nov 2026)

This branch builds the new learning platform described in the Functional Requirements Document, Version 2 (24 Nov 2026). On this branch, where Version 2 conflicts with section 4 below, Version 2 wins. Key decisions:

- Anyone can browse the site; starting any lesson, check or assessment needs an account. Sign-in returns the learner to the page they were on.
- Sign-in: a normal login page with email and password, plus Google. Other sign-in methods are linked from Settings; accounts are never merged automatically because emails match.
- Admin accounts are separate from learner accounts, with their own protected admin area. Admins are invited, never self-registered, and a learner account never gains admin rights.
- Each course has Essentials (10 modules, free) and Deep Dive (chapters, each with 8 to 12 units, paid at one price for all chapters, price set by admins). Essentials steps can now be taken in any order; the path only recommends one (8 Dec 2026). Deep Dive lessons still open one at a time, in order.
- The Deep Dive does not need the Essentials (10 Dec 2026). Its foundation course, "What is AI", is open to everyone; every other Deep Dive course opens once "What is AI" is finished. Each course's first chapters are free.
- Free Essentials certificate after all 10 modules; full standard certificate after the whole Deep Dive. Both get a public verification page and an Add to LinkedIn button.
- Payments through Stripe, for Deep Dive and organisation plans only. Admins set a general percentage discount on the Deep Dive price and create discount codes. A Deep Dive purchase is refundable until the learner opens Chapter 1 and answers one question.
- Learners are 15 or over. The forum has no private messages.
- Organisations choose Platform only, Buggle content only, or Both, each at its own price. For launch, organisations are hidden behind `NEXT_PUBLIC_ORGANISATIONS` (9 Dec 2026); teams buy gift codes in bulk on the Gift page instead.
- Inviting friends earns points. Opening Deep Dive courses with points is hidden behind `NEXT_PUBLIC_POINTS_COURSES` until the idea is agreed (9 Dec 2026).
- Learners and admins stay signed in until 7 days without using the site (9 Dec 2026). Admins still need their authenticator app to sign in.
- Styles, fonts and colours never change: every new screen follows `DESIGN_SYSTEM.md` and is mobile responsive.
- Course content lives in `courses/`, separate from the platform in `src/`; see `courses/README.md`.

Workflow on this branch: each build step goes into its own pull request against `lms-platform`. Never merge this branch into `main` or deploy it to production without the user's explicit approval for that merge. It was first merged into `main` with approval on 9 Dec 2026 (pull request #59); that approval does not carry over to later merges. The standing deployment approval in Gate 4 applies to `main` only.

## 4. Product Decisions

### Approved

- Minimum passing score: 70% by default. Each check's pass mark, tries and shuffling are settings in the `assessments` table; see README.
- Maximum lesson duration: eight minutes. Module planned content: 30 to 60 minutes, with a one-hour cap.
- Never trust browser-submitted scores. Results earned as a guest before accounts were required are kept and move into the account on sign-in.
- Accessibility target: WCAG 2.2 AA.
- Start using AI (approved 19 Nov 2026, from learner feedback): after completing a module, the certificate page links to `/start-using-ai`, which gives a free starter plan for job, business or home, then an interest list for personal AI setup help (a separate paid service, planned). The list stores email + situation in `waitlist_signups` (list `ai-setup-help`). No payment is taken in the app and courses stay free; building checkout needs separate approval. Starter-plan wording in `src/content/use-ai.ts` awaits the user's review.
- Questions per knowledge check: 5, with 4 correct to pass (decided 13 November 2026; the live Module 1 checks still have 10 until they are trimmed).
- No fixed retry limit by default; admins can set a tries limit per check. After a failed assessment, learners review feedback and retry that assessment only; they do not restart lessons or modules, and completed progress is preserved.
- Certificate uses the learner's confirmed name. Learners enter it before the certificate is issued and can correct it later; the ID and completion date never change.

### Superseded

Kept so earlier work makes sense. Do not build to these.

- Strict order for every lesson, final assessment and module: replaced for the Essentials by any order (8 Dec 2026). Deep Dive lessons still open in order.
- All of Module 1 open without an account: replaced by FRD Version 2, where any lesson or check needs a free account.
- Buggle Learn completely free, with no payment provider: replaced by FRD Version 2. The Essentials and its certificate stay free; Deep Dive courses, gift codes and organisation plans are paid through Stripe.
- Module 1 awards the only certificate (Foundations of Artificial Intelligence : Certificate of Completion), after all Module 1 lessons and quizzes: replaced by the Essentials certificate and Deep Dive course certificates.
- Sign-in with Google only, email and password not yet built: both are built.
- A free account needed only for certificates and for saving progress from Module 2 onwards: replaced by FRD Version 2.
- Awaiting approval, "Allow learners to confirm their certificate name before issuance": built.

## 5. Architecture Principles

Inspect the existing repository before recommending architectural changes.

Prefer:

- Simple, maintainable architecture.
- Type-safe interfaces.
- Reusable components.
- Clear frontend/backend separation.
- Secure authentication and authorization.
- Relational storage for learners, lessons, progress, and assessment records.
- Server-side validation of scores and certificate eligibility.
- Managed services where they reduce unnecessary maintenance.

Do not introduce microservices, event brokers, AI APIs, or other infrastructure without a justified requirement.

## 6. Implementation Workflow

### Gate 0 : Discovery

- Inspect existing code, dependencies, architecture, and deployment.
- Review the PRD and confirmed decisions.
- Identify missing requirements and risks.
- Produce a proposed implementation plan.

STOP for approval.

### Gate 1 : Design

- Define data models and relationships.
- Define API contracts.
- Define authentication and authorization.
- Design the learner journey and accessibility requirements.
- Establish acceptance tests.

STOP for approval.

### Gate 2 : Build in Vertical Slices

Implement complete, testable user journeys in this order:

1. Discover the platform and browse curriculum.
2. Register, sign in, and open a lesson.
3. Watch a lesson or use its written guide.
4. Complete a mandatory knowledge check.
5. Save assessment results and unlock progression.
6. Complete the Module 1 final assessment.
7. Verify eligibility and issue a certificate.
8. Review learning history and certificate.

For each slice:

- Implement frontend and backend changes together.
- Add required database migrations.
- Add automated tests.
- Verify accessibility.
- Demonstrate working functionality.
- Obtain review before proceeding.

### Gate 3 : Quality Assurance

Test:

- Functional requirements and acceptance criteria.
- Authentication and authorization.
- Assessment scoring and retries.
- Progression and locked lessons.
- Certificate eligibility.
- Duplicate submissions.
- API validation and error handling.
- Responsive layouts and accessibility.
- Data integrity and migration safety.
- Security and privacy requirements.

Never trust browser-submitted scores or completion flags.

### Gate 4 : Release

Before deployment:

- Run linting, type checks, and automated tests.
- Validate environment configuration.
- Check database migration safety.
- Verify video and learning asset availability.
- Perform end-to-end learner journey testing.
- Check logs, monitoring, and error reporting.
- Confirm rollback and recovery procedures.

The user has given standing approval to deploy approved, tested work to Vercel after it is merged. After each merge, verify the Vercel production deployment and share its live URL. Do not ask for repeat deployment permission. Separate approval requirements for credentials or unrelated changes still apply.

## 7. Engineering Quality Rules

- Keep functions and components focused.
- Avoid unnecessary abstraction.
- Prefer existing repository conventions.
- Use strict input validation.
- Never commit credentials or secrets.
- Apply least-privilege access.
- Do not expose assessment answers before submission.
- Do not allow users to modify another learner's records.
- Use accessible semantic components.
- Provide captions or transcripts for narrated content.
- Test critical business logic independently of the UI.
- Do not bypass failing tests to complete a task.

## 8. Definition of Done

A feature is complete only when:

- Its PRD requirement is traceable.
- Its acceptance criteria are satisfied.
- Required frontend and backend behaviour works.
- Automated tests pass.
- Security and accessibility have been considered.
- Errors and edge cases are handled.
- Documentation is updated.
- The feature has been reviewed.

## 9. Agent Reporting

For every implementation task, report:

1. Requirement or user story addressed.
2. Existing behaviour inspected.
3. Files changed.
4. Implementation summary.
5. Tests added and executed.
6. Known limitations or risks.
7. Decisions requiring human approval.
8. Recommended next vertical slice.

Do not claim functionality is complete without verification.
