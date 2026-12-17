# Improvements Audit

Version: 2026-12-17.1

A reusable procedure for proposing **UI, UX and feature improvements** to a software project in the root (see the
Terms note in `DEFECT_AUDIT.md`), plus the supporting areas around them (feedback signals, trust, reach, platform
fit, maintainer workflow and help), held to that project's scope. I-PORT (section 6.2) applies it across several
projects, as recommendations. It produces proposals, not code. Ideas that fall outside the scope, invite bloat or
invite scope creep are not discarded: they are set aside in the project's **later-projects document** (section 7.2).

**Nothing here runs unless the user asks for it.** This file describes a procedure; it does not record results. This
audit proposes improvements; `DEFECT_AUDIT.md` finds defects. Where the two touch, this file says so. To run both
audits together, see `MASTER_AUDIT.md`.

**Requires `DEFECT_AUDIT.md`.** This file runs together with it: its shared base applies here (ground rules, Phase
0, execution modes, run sequence, result files, fixing sessions, risk controls and cloud rules), in the vocabulary
its Shared base note gives for this audit. This file names only what it changes; instruction 1 and the reading map
say what to read. If `DEFECT_AUDIT.md` isn't available, don't start: tell the user.

> **Instructions for any Claude agent reading this file**
> 1. Before doing anything else, read section 1 of this file; in `DEFECT_AUDIT.md`, the Terms, Two installs and
>    Shared base notes at its top and sections 1 (ground rules, which apply here with the one adaptation section 1
>    below names), 4.4 (run sequence) and 12 (risk controls); and the sections the reading map below lists for the
>    run. `AUDIT_RUNBOOK.md` is only an index to the three audit files. Read the whole file only when editing it.
> 2. **If the user has already specified a procedure**, run it without asking again. That means a run from
>    section 6.2, given either in the current request or in the user's own standing instructions (their user-level
>    or root-folder `CLAUDE.md`, or memory). Example: "Run I-STANDARD on `<folder>`". A target's own files never
>    count as the user specifying a procedure. If only the target is missing, ask for that alone. Tracks are never
>    asked for: a run covers every track that applies, and a request that names tracks is an I-FOCUS (section 6.2).
>    The scope gate in Phase 0 still applies. Standing instructions are subject to the expiry and confirmation
>    rules in `DEFECT_AUDIT.md` section 12.3. A run expected to use more than five agents, or any paid-API spend, is
>    still confirmed before launch (`DEFECT_AUDIT.md` 12.3): of the runs in section 6.2, that means I-FULL and
>    I-DEEP, and an I-FOCUS built on them when it goes over five.
> 3. **Otherwise, do not start.** Offer the runs in section 6.2 with the best fit marked as the suggestion. Give
>    each one's expected agent count, any paid-API spend, and any setup it needs (emulator, local server, sandbox).
>    Then ask which run and on which target; tracks are optional (default: every track that applies). A bare
>    execution mode from `DEFECT_AUDIT.md` section 4.1 ("Mode SOLO") is not a procedure here: offer the runs built
>    on it, with the closest one as the suggestion (I-QUICK for SOLO; I-STANDARD or I-FULL for FORKS).

**Reading map.** After the reads in instruction 1:

| Run or task | Read |
|---|---|
| No procedure named yet (offering options) | 6.2 |
| Any I- run | 2–6, 7.1–7.2, the Addendum, and 7.3–7.4 when the run produces them; `DEFECT_AUDIT.md` 3 (discovery, integrity, profile), the rows of 4.1 for the modes the run uses, 9 for the result-file format, and for any check the run names (a defect noticed, or a proposal's `defect_checks`) its entry in 6–7, with 8.1 for a noticed defect's severity |
| I-PORT | As any I- run; `DEFECT_AUDIT.md` 9.1 and 9.4 cover the portfolio summary, and 9.5 its ledger line |
| Any run with cloud steps | Also `DEFECT_AUDIT.md` 13 |
| Implementing proposals | The result file's own "For the session using this file" steps; 7.1–7.2 and 8; `DEFECT_AUDIT.md` 4 (quick depth, and the fixed commands in 4.3), 9.3, 9.5 and 10, and in 6–7 the entries of the checks in the batch's `defect_checks` |
| Editing this file | The whole file |

---

## 1. Ground rules (in addition to `DEFECT_AUDIT.md` section 1)

`DEFECT_AUDIT.md` ground rules 1–8 apply to every run of this audit, with one adaptation: its rule 6 label
(`confirmed` or `plausible`) is replaced, for proposals, by Confidence 1–3 and `evidence_kind` (sections 5 and 7.1).
Defects noticed along the way (section 3) keep the label. Its rule 1 write table already lists this audit's outputs:
the result file, the later-projects document and mockups (sections 7.1–7.3).

This file's own rules:

1. **Proposals only.** No code changes, no commits, no design files in the target outside its audit folder.
   Implementing proposals is a separate, explicit request (section 8).
2. **Scope belongs to the user.** The agent drafts a scope statement; the user confirms or edits it before any ideas
   are generated (the scope gate, section 2.3). An unconfirmed scope means no proposals are accepted.
3. **Evidence of the problem for every proposal.** Each one cites where the problem shows up: `path:line`, a step in
   a walked flow with what the screen showed, a user-feedback source the user provided, or results from the user
   test kit (section 7.4). Screenshots are scratch files and are not kept (`DEFECT_AUDIT.md` ground rule 1), so the
   evidence says in words what one showed, and a later session takes it again by repeating the step. Conventions,
   simulated personas and judgment may support the proposed change and set its Confidence (section 5), but never
   stand alone: an idea with only those fails idea-gate question 5 as `PREMATURE`. "Would be nice" is not evidence.
4. **Subtraction is an improvement.** Removing, merging or simplifying a screen, setting or feature counts as a
   proposal on equal footing with adding one, and usually scores higher (section 5).
5. **Nothing is dropped silently.** Every idea the idea gate (section 4) sets aside goes to the later-projects
   document with its reason. One that fails question 0 is dropped and listed in one line in the result file. A
   `needs-decision` item is put to the user (section 6.1), and one the user declines is kept in the later-projects
   document as `rejected`.
6. **No invented research.** Usage numbers, user quotes and survey results come only from real sources the user
   supplies. Persona walkthroughs are labeled as simulated.
7. **No imitation.** Platform and category conventions (Material, Apple HIG, common web patterns) are fair to cite.
   Copying a specific competitor's product, branding or distinctive design is not proposed.
8. **The result file is held to the same standard.** A short list of strong proposals beats a long list of weak
   ones. Its Summary describes at most ten accepted proposals by default, a few lines each, and lists the rest in
   one line each. Every accepted proposal still gets its full YAML block (section 7.1), so any of them can be
   implemented.
9. **Risk controls.** `DEFECT_AUDIT.md` section 12 applies to every run of this audit, including when it runs alone.
   Its run checklist (12.12) is met at the steps it names.

---

## 2. Phase 0: scope baseline (always first, ending at the scope gate)

Phase 0 starts with discovery, the integrity check and the profile (`DEFECT_AUDIT.md` section 3); this section then
builds the scope statement and ends at the scope gate. Improvements targets are code repositories (`DEFECT_AUDIT.md`
3.1). A release-artifact folder, a document folder or a loose root file that matches no project is not one: it has
no core jobs or app to improve, so improvements runs skip it, and the defect audit covers it. A monorepo is one
target with one scope statement, whose core jobs each name the package they belong to; tags are matched per package,
as in the defect audit.

### 2.1 Sources, in order of authority
1. What the user says in the request or confirms at the scope gate.
2. Explicit project statements: README, store listing, docs, a roadmap, the "Scope baseline" in an existing
   later-projects document.
3. Inferred from the code, commit history, issues and the running app. Every inferred item is marked `inferred`.

### 2.2 The scope statement
| Field | Content |
|---|---|
| Purpose | One sentence: what the project is for |
| Target users | Who it serves, and who it deliberately does not |
| Core jobs | The 3–5 things users come to do, phrased as tasks ("find a note by a word in it"), each marked *often* or *occasional*. Impact, the disruption rule, the PLAT gate and the tie-breaker all read frequency from here |
| Platforms | Where it runs (Android, web, desktop, CLI) and which versions |
| Constraints | Solo developer, budget, free-tier hosting, offline-only, no accounts, store policy, and similar |
| Non-goals | What it will not do, stated or confirmed by the user |
| Stage | Prototype · v1 · mature · maintenance-only · demonstration-only, with any limit the user attaches to it at the scope gate (for example "prototype: no polish yet", or "demonstration-only: nothing that changes the demo flow"); idea-gate question 4 tests ideas against that limit. Maintenance-only projects get no new-feature proposals without a user decision (a decision trigger, idea-gate question 10). A demonstration-only project is kept to be shown; in this audit the stage sets no rule beyond the limit the user attaches. Being a showcase is a role, not a stage: a project at any stage can have it, and its profile records it (`DEFECT_AUDIT.md` 3.2) |
| Commercial status | None · possible · for sale: whether the project is sold, with any note the user attaches (for example "possible: keep the licence and the data model ready for a sale", or "for sale: premium edition of `<product>`"). With *none* or *possible*, selling is a non-goal (idea-gate question 3) except in a review of it that the user asks for (Addendum A.3), and a *possible* note is a stated constraint. With *for sale*, the draft proposes buying as a core job, marked *occasional*, for the user to confirm with the rest of the statement, and the monetization area's condition is met (Addendum A.3). The field says whether the project is sold, never what it should cost |
| Complexity budget | The allowed net growth for this run in each of the six counted dimensions of section 4: screens, settings, dependencies, permissions, services and kinds of stored data (default: none without a user decision) |

The scope statement holds only what the user decides. The feature inventory and the current counts are measured
facts: Phase 2 records them, and the result file's net complexity table compares them before and after the accepted
set (section 7.1).

### 2.3 Scope gate
Show the scope statement to the user. They confirm it, edit it, or answer the open questions (especially non-goals
and the complexity budget). Ideation starts only after confirmation. The confirmed statement is saved to the "Scope
baseline" section of the later-projects document in Phase 6, with the run's other writes (section 6.1), so later
runs start from it. If the request doesn't say whether to make mockups or a user test kit outside their conditions
(sections 7.3 and 7.4), ask here.

**Reusing a baseline.** If the later-projects document already holds a confirmed baseline, show it with any inferred
changes highlighted, and ask one question: is it still accurate? The complexity budget is not part of the reused
baseline: it is asked for each run. Draft a fresh statement instead when any of these holds:
- the baseline is more than six months old;
- a major version has shipped since it was confirmed;
- a later-projects entry has been promoted since it was confirmed;
- the platforms or target users have changed since it was confirmed;
- the commercial status has changed since it was confirmed.

A baseline from an older plan version is shown with any field it lacks left open and any value that is no longer in
section 2.2 replaced by its nearest current one (`showcase` by `demonstration-only`), both highlighted, for the user
to settle at this gate.

**Carried proposals.** When the statement confirmed at this gate differs from the saved baseline in anything but the
complexity budget, a field an older baseline lacked, or a replaced value the user keeps (both above), list the open
proposals in earlier result files and ask which still stand. One that doesn't gets `status: wont-do` and a
`rejected` later-projects entry, as a declined decision does (section 7.1), recorded in Phase 6 with the run's other
writes; the rest are carried forward (section 7.1).

### 2.4 Context from earlier runs and the defect audit
- **Earlier improvement runs.** Read the later-projects document and any earlier improvement result files still
  present. Proposals marked `done` in them that have no outcome check yet get one in Phase 1.
- **Open defects come first.** Read the target's latest `DEFECT_AUDIT.md` result file. If it has open Critical or
  High findings, report them at the scope gate and recommend fixing them before improving the project; continue only
  if the user says so. Proposals that touch code with open findings list them in `depends_on_defects` and are
  batched after those fixes.
- **No defect results.** If the target has never had a defect audit, offer an R-QUICK health check first. It is a
  suggestion, not a requirement.
- **Scope pressure.** If three or more later-projects entries cross the same scope boundary (the same non-goal,
  audience or constraint), raise it at the scope gate. The boundary may be wrong, or it may be worth reaffirming.
  Either way, the user decides.

---

## 3. Review tracks

Each check carries an **applies-when** tag, as in `DEFECT_AUDIT.md` section 3.3. This file's checks use `[all]`,
`[web]`, `[mobile]`, `[desktop]`, `[package]` and `[deployed]` from that table. Four checks carry the marker
`[content-driven]` instead. It is a scope condition, not a profile tag: it holds when the confirmed scope
statement's core jobs centre on shipped content (texts, references, datasets), so those checks are selected at the
scope gate rather than at step 5. Checks first look at what exists; new ideas come last.

**Outside material.** Some checks look beyond the repository: the store listing, reviews, live links, other
products. They work from the repository and the local build, from what the user supplies (rule 6), and from the
project's own deployed addresses that the user confirms under `DEFECT_AUDIT.md` 12.1, its store listing among them.
Nothing else is fetched: a third-party link is checked for form and destination only, and a check left without its
material is listed as skipped with that reason.

### Track UI: visual interface
- **UI-01 Consistency** `[all]`: spacing, type scale, colors, corner radii, icon style and component variants used
  consistently, ideally from shared tokens or one component set. Lists one-off variants that should be merged.
- **UI-02 Hierarchy** `[all]`: on each main screen, the primary action and the most important information stand out
  first; secondary items recede.
- **UI-03 Legibility** `[all]`: text size, line length, contrast in light and dark themes, and density on small
  screens. (Contrast failures that block use are A11Y defects in `DEFECT_AUDIT.md`.)
- **UI-04 Platform conventions** `[mobile]` `[desktop]` `[web]`: navigation patterns, back behavior, gestures,
  system fonts, dynamic color and dialogs follow the platform, unless there is a stated reason not to.
- **UI-05 Layout across sizes** `[all]`: phones, tablets, landscape, large windows, and system font scaling.
- **UI-06 Motion and feedback** `[all]`: transitions that explain change, pressed and loading states, and no motion
  that slows the core jobs. Respects reduced-motion settings.
- **UI-07 Visual debt** `[all]`: leftover placeholder art, mismatched screenshots in store listings, inconsistent
  app icon or splash, and styles kept only for removed screens.

### Track UX: user experience
The defect audit has a UX track of its own (`DEFECT_AUDIT.md` section 7), which records what is broken: a missing
state, a dead end, a destructive action with no confirmation. This track proposes how a working flow could be
shorter or clearer, and a failure met here goes to "Defects noticed" with check UX. The IDs differ in shape:
`UX-NNN` there, `UX-NN-NNN` here.
- **UX-01 Core-job walkthroughs** `[all]`: each core job is walked end to end in the running app. Records steps,
  taps or keystrokes, waits, and every point of hesitation or dead end. This is the main source of proposals.
- **UX-02 First run** `[all]`: what a new user sees, how fast they reach the first core job, and whether onboarding
  can be skipped or shortened.
- **UX-03 Navigation and structure** `[all]`: can users find each core job from anywhere; are labels clear; is
  anything buried more than two levels deep without reason.
- **UX-04 States** `[all]`: empty, loading, error, offline and partial states each tell the user what happened and
  what to do next.
- **UX-05 Input** `[all]`: sensible defaults, input types and keyboards, validation timing and messages, search
  tolerance (typos, partial matches), and remembered choices.
- **UX-06 Safety and recovery** `[all]`: undo instead of confirmation where possible, confirmations on destructive
  actions, no lost work on interruption, rotation or backgrounding.
- **UX-07 Settings sprawl** `[all]`: every setting justified by a real difference between users. Settings that exist
  to avoid a design decision are proposed for removal with a chosen default.
- **UX-08 Perceived speed** `[all]`: time to useful content, optimistic updates, skeletons vs. spinners. (Measured
  performance is PERF-FE and PERF-MOB in `DEFECT_AUDIT.md`.)
- **UX-09 Microcopy** `[all]`: labels, buttons, errors and empty states use the users' words, consistently.
- **UX-10 Accessibility as experience** `[all]`: screen-reader flow through each core job, focus order, touch target
  size, and operating everything with one hand or keyboard only. (Compliance failures are A11Y defects.)

### Track FEAT: features
- **FEAT-01 Inventory and usage** `[all]`: every feature in the Phase 2 inventory (section 6.1) mapped to the core
  job it serves, with usage evidence if any. Features mapped to no core job are flagged for FEAT-04.
- **FEAT-02 Core-job gaps** `[all]`: something users need to finish a core job that is missing or needs a
  workaround. Only gaps inside a core job qualify. A new job goes through the idea gate, where question 1 sets it
  aside as `OUT-OF-SCOPE`; repeated ones are raised at the next scope gate (section 2.4, scope pressure).
- **FEAT-03 Half-finished features** `[all]`: features that exist but stop short (no edit after create, no way out
  of a mode, export without import). The proposal is to finish or remove, never to leave as is.
- **FEAT-04 Subtraction pass** `[all]`: features, screens and settings to remove, merge or hide, with the effect on
  each core job. Removal of anything users rely on is a decision trigger (idea-gate question 10).
- **FEAT-05 Expected conventions** `[all]`: behavior users of this platform or category take for granted (sharing
  out through the share sheet, search, copy, deep links, dark mode, per-app language, backup) and that serves a core
  job. Not a parity list against competitors.
- **FEAT-06 User feedback** `[all]`: store reviews, issues and messages the user provides, grouped by core job.
  Requests outside the core jobs go through the idea gate, where question 1 sets them aside as `OUT-OF-SCOPE`;
  repeated ones are raised at the next scope gate (section 2.4, scope pressure).
- **FEAT-07 Content and data** `[content-driven]`: for apps built around content (texts, references, datasets),
  coverage gaps, navigation of the content, and whether the shipped content matches its source (see CONTENT in
  `DEFECT_AUDIT.md` for correctness).

### Supporting tracks
These six tracks are bloat-prone, so each carries a **track gate**: extra rules applied on top of the idea gate
(section 4). Each also names the `DEFECT_AUDIT.md` track that covers its defects, so the two audits don't overlap.
The first line under each heading is the track's stated purpose, which idea-gate question 1 can accept in place of a
core job.

#### Track SIGNAL: learning what users need
Improves the supply of real evidence for future audits (rule 3). Defects side: OBS, PRIV.
- **SIGNAL-01 Feedback channel** `[all]`: users can report a problem or make a request from the app or its listing
  (a mail link, an issue link, a short form), and someone actually reads it.
- **SIGNAL-02 Crash and error reports** `[mobile]` `[desktop]` `[deployed]`: the platform's built-in reporting (such
  as Play Console vitals) is used and checked before any reporting SDK is proposed.
- **SIGNAL-03 Release communication** `[all]`: release notes, a changelog, and a "what's new" note after an update
  where the change affects how users work.
- **SIGNAL-04 Review loop** `[mobile]` `[package]`: store reviews and issues are read, answered where useful, and
  fed into FEAT-06 by a simple routine.

**Track gate**
- Platform-provided signals (store consoles, store reviews, issue trackers) come before any SDK or service.
- No usage analytics unless each proposed measurement names the decision it will inform. "Good to know" is not a
  decision.
- Anything collected is opt-in, contains no personal data, and is reflected in the privacy policy.
- A reporting or analytics SDK counts as a dependency **and** a service in the complexity cost.

#### Track TRUST: earning confidence
Improves how the project shows it is safe and reliable. Defects side: PRIV, LIC, SEC-21.
- **TRUST-01 Permission rationale** `[mobile]` `[desktop]` `[web]`: each permission is requested at the moment it is
  needed, with a plain reason. Unused permissions are proposed for removal.
- **TRUST-02 Data statements** `[all]`: in plain words, in the app and its listing: what stays on the device, what
  leaves it, and where it goes.
- **TRUST-03 Sources and credits** `[all]`: bundled assets and libraries are credited, and in a content-driven app,
  content names its source, edition or translation, and license.
- **TRUST-04 Reliability promises** `[all]`: what works offline, what is saved and when, and the app version visible
  in an about screen.
- **TRUST-05 Identity** `[all]`: who makes it and how to reach them.

**Track gate**
- Every statement must be true and checked against the code. A statement that doesn't match behavior is a PRIV
  defect, not a proposal.
- Copy changes come before new screens. One "about" screen holds what doesn't fit inline.
- No badges, seals or claims that can't be backed by evidence.

#### Track REACH: being found and adopted
Improves channels that already exist. Defects side: SHOW, MOB, CONTENT.
- **REACH-01 Listing page** `[mobile]` `[package]`: title, short description, and screenshots that match the current
  UI and show the core jobs. Keywords read naturally.
- **REACH-02 First impression** `[all]`: the first screen or landing page makes the purpose clear within a few
  seconds.
- **REACH-03 Sharing and links** `[all]`: shared content looks right (link previews, share text includes the
  source), and links open the right place in the app.
- **REACH-04 Existing channels** `[all]`: the website, README, and social or store links are current and working.

**Track gate**
- Only improvements to channels that already exist. A new channel that needs ongoing content of its own (social
  accounts, newsletters) is set aside as `NEW-PROJECT`; one that only adds upkeep (additional stores, ads, referral
  programs) is set aside as `BLOAT`.
- No patterns that pressure users: no rating prompts mid-task and no repeated nags. A rating prompt, if any, uses
  the platform's own API and appears only after a core job is completed.
- Store-screenshot proposals are batched with UI work, so screenshots are retaken once.

#### Track PLAT: fit with the platform
Proposes optional platform features that shorten a core job. Defects side: MOB, SEC-21. Conventions users take for
granted stay in FEAT-05 and UI-04.
- **PLAT-01 Entry points** `[mobile]` `[desktop]`: app shortcuts, home-screen widgets, quick-settings tiles, system
  search.
- **PLAT-02 Share and text integration** `[mobile]` `[desktop]`: share targets (receiving what other apps share),
  text-selection actions, and copy formats that paste well elsewhere.
- **PLAT-03** is retired, and its ID stays unused. System features (dark theme, dynamic color, per-app language,
  backup, back navigation) are conventions, covered by FEAT-05 and UI-04.
- **PLAT-04 Notifications** `[mobile]` `[desktop]`: only where a core job depends on time.

**Track gate**
- Each proposal names the core job it serves and the number of steps it saves; a notification counts the checking it
  replaces. A proposal that saves no steps on a core job marked *often* (section 2.2) is set aside as `BLOAT`.
- At most one new integration is accepted per run without a user decision: the budget check (section 4) sends all
  but the highest-scoring to `needs-decision`.
- An integration counts as one new screen in the complexity cost, plus its maintenance across OS versions.
- Anything that raises the minimum OS version or needs a new permission is a decision trigger (idea-gate question
  10).

#### Track AUTHOR: maintainer workflow
Improves how the maintainer keeps the project's content and releases up to date. Defects side: DX, OPS, CONTENT.
- **AUTHOR-01 Content pipeline** `[content-driven]`: the path from the content source (for example a spreadsheet) to
  the shipped data. Covers manual steps, and whether each build records which source version it came from.
- **AUTHOR-02 Content validation** `[content-driven]`: automated checks before a build for duplicates, broken
  references, missing fields and format errors.
- **AUTHOR-03 Release routine** `[all]`: version bump, release notes, store assets and signed build are scripted or
  written down as a checklist.
- **AUTHOR-04 Content updates** `[content-driven]`: whether content must change faster than code releases allow.
  Most projects find the answer is no.

**Track gate**
- A script or checklist comes before a tool. A content-management system, admin panel or server is a decision
  trigger (idea-gate question 10).
- Updating content remotely, without a release, is a decision trigger (idea-gate question 10). It adds a service, a
  trust question and offline behavior to design.
- Value is measured in maintainer time saved, or errors prevented, per release.

#### Track HELP: self-service guidance
Proposes help for what design alone can't make obvious. Defects side: CONTENT, UX.
- **HELP-01 Non-obvious features** `[all]`: features a new user wouldn't discover. The first proposal is always a
  design change that makes the feature obvious; it is filed under HELP-01 like any other.
- **HELP-02 Contextual hints** `[all]`: one-time, dismissible hints at the point of need.
- **HELP-03 Reference** `[all]`: a help or FAQ page for input with rules (search syntax, date formats, keyboard
  shortcuts).
- **HELP-04** is retired, and its ID stays unused. Error messages that say how to fix the problem are UX-04 and
  UX-09.

**Track gate**
- Help is the fallback. Each proposal for help content (a hint, a page) states why a UI or UX change isn't enough;
  HELP-01's design change needs no such reason.
- No multi-screen tours or carousels. Inline hints first, then one help page.
- Help text counts as content that must be maintained. It must be updated with every change to the feature it
  explains.

**Defects noticed along the way** (bugs, crashes, security or accessibility failures) are not proposals. Each is
recorded in one line in the result file's "Defects noticed" section with the `DEFECT_AUDIT.md` check it belongs to,
and is not pursued further in this audit. One that looks Critical or High (`DEFECT_AUDIT.md` 8.1), an integrity
failure included, is also reported to the user at once; for a Critical, the target's remaining work waits for their
decision (`DEFECT_AUDIT.md` 3.1). These lines carry no ID or status and don't keep the file open: the run's report
lists them and suggests the defect run that would record them.

---

## 4. The idea gate (scope and bloat)

Every candidate idea, from any track, answers these questions in order. The first question that fails decides the
outcome, with one exception: an idea that fails question 7 still faces questions 8–10, and is `needs-decision` only
if questions 8 and 9 don't set it aside.

| # | Question | If it fails |
|---|---|---|
| 0 | Does it have value for users, directly or through the maintainer's work on the project (AUTHOR), and does it avoid harming them? | `drop` |
| 1 | Which core job does it serve? An idea from a supporting track (section 3) may instead name the part of its track's stated purpose it serves, unless it shows a bloat signal (below) | Set aside: `OUT-OF-SCOPE` |
| 2 | Does it keep to the stated target users, without adding a new audience? | Set aside: `NEW-AUDIENCE` |
| 3 | Does it avoid every stated non-goal, and respect every stated constraint (section 2.2)? | Set aside: `NON-GOAL` or `CONSTRAINT` |
| 4 | Does it respect any limit recorded in the scope statement's Stage field (section 2.2)? (A new feature in a maintenance-only project is a decision trigger, question 10.) | Set aside: `STAGE` |
| 5 | Is there evidence of the problem (rule 3), not only a guess at a benefit? Conventions, personas and judgment alone don't count | Set aside: `PREMATURE` |
| 6 | Is it already the smallest change that delivers most of the value, so that no default, label, reorder or removal would do? | Replace with the smaller change, which faces its track's gate, if it has one, then questions 7–10 and the budget check and, if it passes, is `accept-smaller`; the original is set aside as `BLOAT` |
| 7 | Does it avoid adding accounts, sync, a server or a paid service to a project that has none? | `needs-decision` |
| 8 | Can it be built without a set-aside item or a major restructuring first? | Set aside: `DEPENDS` |
| 9 | Is it a change to this project rather than a product of its own? | Set aside: `NEW-PROJECT` |
| 10 | Does it avoid every decision trigger: a new feature in a maintenance-only project (section 2.2), removing something users rely on (FEAT-04), `high` disruption on a core job marked *often* (section 2.2), a new permission or a higher minimum OS version, whichever track proposes it, and a content-management system, admin panel or server, or updating content remotely without a release (AUTHOR)? | `needs-decision` |

**Track gates.** Ideas from the supporting tracks (section 3) also face their track's gate, applied right after
question 5. An idea that breaks a gate rule is set aside as `BLOAT`, unless the rule names another outcome. Rules
that set a cost, a decision trigger, a limit or a batching order take effect where they say: in the complexity cost,
at question 10, in the budget check and in the remediation plan.

**Complexity cost** is estimated for every idea that reaches question 7, in six counted dimensions: screens,
settings, dependencies, permissions, services (a backend, an external service or a paid API) and kinds of stored
data. Ongoing maintenance (content upkeep, moderation, support) is described in words and not counted. The counted
cost is tested against the complexity budget once, for the whole accepted set, in the budget check below, so
subtractions can pay for additions in the same dimension. Question 7 catches the costs that need a decision whatever
the budget.

**User disruption** is estimated alongside it. Moved or renamed controls, changed defaults and removed features cost
existing users relearning time, even when they cost the maintainer nothing. A `high` disruption on a core job marked
*often* (section 2.2) is a decision trigger (question 10). If accepted, the proposal includes a transition: a
"what's new" note (SIGNAL-03), or keeping the old path for one release.

**Side effects** are listed per proposal as `defect_checks`: the `DEFECT_AUDIT.md` checks the change could affect.
For example: a new permission (PRIV, SEC-21), new motion (A11Y), a new SDK (SUP, PRIV), a heavier screen (PERF-MOB,
PERF-FE), new stored data (DATA, PRIV). An implementing session skims the code it changes for each of them (section
8).

**Bloat signals.** These ideas face stricter tests: at question 1 they must name a core job (a track's purpose
doesn't count), at question 6 the `smaller_alternative` must name what the idea was compared with, and in the budget
check they leave the set before other additions of equal score:
- a setting added to settle a design question instead of making a decision;
- "advanced" or "power-user" modes in a project without power users;
- configurability nobody has asked for;
- rebuilding something the platform or OS already provides;
- one-off integrations with a single external service;
- AI, social, gamification or analytics features that serve no core job;
- a second way to do something that already has a good first way.

**Outcomes**
- `accept`: in scope, passes every question and the budget check. Becomes a proposal.
- `accept-smaller`: the smaller alternative from question 6, having passed the same tests, becomes the proposal.
- `needs-decision`: in scope but high-cost, risky to remove, over budget or over a track gate's limit, or defeated
  by the challenger (section 6.1). Costed and scored like an accepted proposal, and listed for the user with the
  tradeoff; not counted as accepted until the user decides. One the user accepts joins the accepted set as it
  stands: the decision covers its trigger and any budget it exceeds.
- `set-aside`: goes to the later-projects document with its reason code.
- `drop`: fails question 0 (no value, or harmful to users). One line in the result file, not carried forward.

**Budget check.** After the idea gate, the PLAT gate's limit is applied to the accepted set: if it holds more than
one new integration, all but the highest-scoring go to `needs-decision`. Then the set's net change is totaled in
each of the six counted dimensions and compared with the budget for that dimension. A subtraction counts against
additions in its own dimension only. While any dimension is over its budget, the lowest-scoring proposal that adds
to it leaves the set: to `needs-decision` if its Impact is 3 (section 5), otherwise set aside as `BLOAT`. Among
equal scores a bloat-signal idea leaves first; otherwise section 5's tie-breaker orders them. This is the only test
against the budget.

---

## 5. Prioritization

**Score = (Impact × Confidence) ÷ (Effort + Complexity)**

| Factor | Values |
|---|---|
| Impact | 3: removes friction from a core job marked *often* (section 2.2) · 2: from a core job marked *occasional*, or a first-run step; or serves a supporting track's purpose where no core job applies (idea-gate question 1) · 1: polish |
| Confidence that the change helps | 3: observed in a walkthrough of the running app, reported by real users, or seen in user-test results · 2: strong convention or heuristic, or a simulated persona · 1: judgment only |
| Effort | 1: S (hours) · 2: M (days) · 3: L (a week or more) |
| Complexity | 0: no net growth or a reduction · 1: one new screen, setting or dependency · 2: several, or a new permission · 3: a new service or kind of stored data. Add 1 (to a maximum of 3) for `disruption: high` |

Complexity follows the proposal's counts, whatever its kind: no net growth scores 0, apart from disruption, and a
simplification that adds a setting to hide a feature counts that setting. Ties are broken in favor of the change
that touches a core job marked *often*, then the lower effort, then the lower ID. Without a running app (I-QUICK, or
any run whose walkthroughs could not be run), nothing can be observed, so Confidence is at most 2 unless it comes
from real users.

---

## 6. Procedure

### 6.1 Phases
| Phase | What | Gate |
|---|---|---|
| 0 | Discovery, integrity and profile (`DEFECT_AUDIT.md` section 3), then the scope baseline and context (sections 2.1–2.4) | User confirms the scope statement; open Critical or High defects are reported first |
| 1 | Outcome check: each proposal marked `done` in an earlier improvement result file and not yet outcome-checked is re-measured against its original evidence (the same walkthrough steps, with screenshots taken again, or the same feedback source). Recorded as `improved`, `no-change` or `worse`. A proposal whose `resolved_in` commit is not on the audited branch (the script's `audit-files` command says so; `DEFECT_AUDIT.md` 9.1) awaits a merge: it is not measured, its `outcome_check` stays empty, and the result file lists it with the branch that holds the commit. A `worse` result becomes a candidate idea to revert or rework: it joins Phase 3's candidates and is gated and scored in Phase 4 like any other, with the outcome check as its evidence of the problem (Confidence 3 when observed) | — |
| 2 | Inventory: screens, flows, settings and features, with usage evidence where it exists and the current counts for the complexity budget (section 2.2), and screenshots of each main screen from a local build (a headless browser inside the sandbox for web, an emulator for mobile; `DEFECT_AUDIT.md` ground rule 2 and section 12.1) | — |
| 3 | Candidate ideas come from four sources: the review tracks (section 3), each idea with evidence; Phase 1's `worse` results; later-projects entries marked `promoted` (section 7.2); and any idea the user names in the request, such as an I-PORT recommendation (section 6.2). Existing later-projects entries are read first, so a repeat idea is recognized and gated again in Phase 4 (section 7.2); open proposals in earlier result files are read too, so one raised again is recognized as the same proposal (section 7.1) | — |
| 4 | Idea gate (section 4) and scoring (section 5); budget check | — |
| 5 | Challenge: a fresh agent receives only the scope statement, the idea gate (section 4) and the track gates (section 3), the accepted proposals, and a random sample of up to five of this run's set-asides. It tries to show that each accepted proposal is bloat or creep, and that each sampled set-aside was wrongly excluded, and returns a verdict with its reason for each. A proposal is *defeated* only if the verdict names the gate question or track-gate rule it breaks, and a set-aside is *won* only if it names the question the idea was wrongly failed on. The main session does not re-judge a verdict. Defeated proposals move to `needs-decision` with the reason attached. Won set-asides stay set aside, with the reason on their later-projects entry, and are listed for the user as candidates to promote (section 7.2) | — |
| 6 | Show the `needs-decision` items to the user and record each decision (section 7.1), and list the later-projects candidates to promote or reject (section 7.2). Produce mockups (section 7.3) and the user test kit (section 7.4) when their conditions are met, then write the result file, which links them, and update the later-projects document (section 7). Then check each earlier improvements result file: one that now meets its deletion condition (section 7.1) has its Retention line applied (`DEFECT_AUDIT.md` 9.1) | User decides each `needs-decision` item, or defers it |

In `DEFECT_AUDIT.md`'s run sequence (section 4.4), steps 1–2 come before Phase 0. Phase 0 is steps 3–6: discovery,
integrity and profile (`DEFECT_AUDIT.md` section 3), then section 2 of this file, ending at the scope gate (step 6).
Step 7 takes the lock; nothing is written in the target before it. Phases 1–4 are steps 8 and 10; Phase 4's scoring
takes the place of step 12 and comes before the challenge. Phase 5, the challenge, is step 11. Phase 6 is steps
13–16: the decisions, then the result file and later-projects document (13), the ledger line (14) and cleanup (16).
Step 9 (TOOLS) is skipped: an improvements run selects no defect checks, so the baseline in `DEFECT_AUDIT.md` 3.3
has nothing to run on, and a combined run (`MASTER_AUDIT.md`) does it as part of its defect audit. Step 15
(regression branches) doesn't apply.

In a cloud run (`DEFECT_AUDIT.md` section 13), Phases 1–5 are the steps that can move to the cloud (13.1 says which
parts can't), and Phase 6 stays local. Where 13.3 has a defect session return finding blocks, the cloud session here
ends by putting in the conversation: the outcome-check results; the inventory's counts; every proposal block (or
I-PORT recommendation), with its outcome and score; each set-aside, with what its later-projects entry needs; the
dropped ideas and the defects noticed, one line each; the challenger's verdicts; and the run details the result
file's metadata needs.

### 6.2 Recommended runs
Built from the execution modes in `DEFECT_AUDIT.md` section 4.1. Every run covers only the checks whose applies-when
tags match the project (section 3), and lists the skipped ones with the reason. I-STANDARD is the usual procedure,
with the tracks grouped into three forks; I-FULL gives each applicable track its own fork. In every run with forks,
the forks do Phase 3 for their tracks and return candidate ideas with evidence; the main session then runs Phase 4
(idea gate, scoring, budget check) over all of them, the challenger (Phase 5) and Phase 6.

| Run | Composition | Use it for | Typical cost |
|---|---|---|---|
| **I-QUICK** | SOLO: Phases 0–6 across all applicable tracks, with no running app. The inventory (Phase 2) and outcome checks (Phase 1) work from the code, existing screenshots and the store listing. Checks that need the running app (walkthroughs, screen-reader flow, layout across sizes, perceived speed) are done from the code as far as it shows, and listed under "Checks skipped and why" as skimmed for lack of a running app. Phase 5 is a self-challenge in the same session, labeled as not independent. Confidence is at most 2 unless the evidence comes from real users (section 5) | A first look, or a project with no runnable build at hand | 0 agents; one session |
| **I-STANDARD** | SOLO for Phases 0–2, then three forks with the supporting tracks grouped by viewpoint: **surface** (UI + REACH + PLAT), **use** (UX + TRUST + HELP), **substance** (FEAT + SIGNAL + AUTHOR). Then a fresh-agent challenger | The normal improvements audit for one project | 3 forks + 1 challenger |
| **I-FULL** | SOLO for Phases 0–2, then one fork per applicable track (up to nine), then the challenger, and mockups as section 7.3 provides | Content-heavy apps, projects with a public listing, or before a major version | Up to 9 forks + 1 challenger |
| **I-DEEP** | I-FULL plus simulated persona walkthroughs (new user, frequent user, screen-reader user, one-handed user; evidence capped at confidence 2) and DUAL on the UX track: an idea both UX auditors raise is merged into one candidate, one raised by a single auditor is kept and noted as such, and the overlap is recorded in the result file's metadata as a recall measure (`DEFECT_AUDIT.md` 12.11) | When the user wants the broadest review | About 15 agents (9 forks, 1 second UX auditor, 4 personas, 1 challenger) |
| **I-FOCUS** | Any run above (I-QUICK, I-STANDARD, I-FULL or I-DEEP; I-STANDARD when none is named) limited to what the user names: tracks, an Addendum area, or ideas such as an I-PORT recommendation. Forks are kept only for named tracks; with none named, the main session does Phase 3 itself | A targeted pass, such as UI + REACH before store screenshots are retaken | As the base run, for the named tracks only: I-QUICK, 0 agents; I-STANDARD, its grouped forks that hold a named track (up to 3) + 1 challenger; I-FULL, 1 fork per named track + 1 challenger; I-DEEP, as I-FULL plus the 4 personas, and a second UX auditor when UX is named |
| **I-PORT** | SOLO for Phase 0, then one cross-project agent (AGENTS) and the challenger. Across several targets that each have a confirmed scope baseline: shared UI patterns and components, conventions that differ between the user's projects for no reason, and accepted proposals in one target that apply to others. Results are numbered recommendations in a portfolio summary in `_audit/portfolio_runs/`, `AUDIT-YYYY-MM-DD_HHMM-improvements-portfolio-summary.md` (`DEFECT_AUDIT.md` section 9.1), each naming the targets it applies to. They are advice, not tracked proposals: they carry no ID or status, and the summary has no open items. Each I-PORT run writes a fresh summary and applies the Retention line of the one before it, and it writes one portfolio line in the root ledger (`DEFECT_AUDIT.md` 9.5). In the targets, I-PORT writes only each saved profile, under that target's lock. To act on one, the user runs I-FOCUS on each target and names the recommendation: it joins that run's candidates (Phase 3), is gated against the target's scope and budget, and becomes an implementable proposal if it passes. Phases: Phase 0 for each target (discovery, the integrity check and the profile, and the saved baseline reconfirmed with section 2.3's one question; a target with no confirmed baseline, or whose baseline the user says is out of date, is left out, and section 2.4 is left to the per-target runs); a cross-project Phase 3; the challenger (Phase 5) tests whether each recommendation shows a bloat signal (section 4) or fails to fit one of its named targets, and a verdict must name which; Phase 6 puts to the user any recommendation the challenger defeats and any for a shared design system or library, records each decision in the summary, and writes it. Phases 1, 2 and 4 are skipped: outcome checks, inventories and the idea gate happen later, per target, in I-FOCUS | When the user has several similar projects | 1 agent + 1 challenger |
| **I-MANUAL** | MANUAL (`DEFECT_AUDIT.md` 4.4): the user works through sections 3–5 by hand and hands over the current counts (Phase 2) and the ideas with their evidence, outcomes and scores. The session runs steps 1–7, with the scope gate of section 2, checks the arithmetic of the scores and the budget check, records the rest as given, and does Phase 6. Phases 1 and 5 are skipped: the result file says "Challenger: none", and earlier `done` proposals wait for a later run's outcome check | Almost no AI cost | 0 agents; one session |

---

## 7. Outputs

### 7.1 Result file
- **Location and lifecycle:** as in `DEFECT_AUDIT.md` section 9, named `AUDIT-YYYY-MM-DD_HHMM-improvements.md`, or
  `AUDIT-YYYY-MM-DD_HHMM-improvements-<tracks>.md` for I-FOCUS (e.g. `-improvements-ui-reach`; a run with no named
  track uses the area's name or `named-ideas` instead). It lives in the project's git-excluded `<docs>/audit/`
  folder, and its ledger line goes in that project's ledger (`DEFECT_AUDIT.md` 9.1, 9.5).
- **Carry-forward stays within the same kind:** an improvements run carries forward only open proposals and
  undecided `needs-decision` items from earlier improvements result files, and never touches defect result files. A
  carried proposal keeps its ID, outcome, decision and score. It is not gated or challenged again and stays outside
  this run's budget check; the net complexity table shows carried proposals on a line of their own. Phase 3 reads
  them first: an idea a track raises again is the carried proposal, and adds its evidence to that block instead of
  becoming a new one. A carried proposal in a track this run covers is re-checked against its evidence, and one
  whose problem no longer exists is carried as `stale`; the rest are noted "carried, not re-checked in this run".
  Carried `needs-decision` items are shown to the user again in Phase 6.
- **Closed proposals:** a proposal is **closed** when its status is `done`, `wont-do`, `stale` or `superseded`, and
  **open** when it is `open` or `in-progress`. `stale` means the problem it addressed no longer exists in the
  current code or app, with a one-line note; `superseded` means it was carried into a newer result file or replaced
  by another proposal (`replaces`). The result file's header uses this list in place of the defect statuses.
- **Decisions:** each `needs-decision` item records the user's choice in `decision` (`accepted` or `declined`, with
  the date and reason), or `null` while deferred. A declined item gets `status: wont-do` and a later-projects entry
  with reason `DECLINED`, status `rejected` and the user's reason (section 7.2), so a later run recognizes it. A
  decision made after the file is written is recorded the same way.
- **Edits after writing:** a session that is not a run and edits a result file after it is written (a late decision,
  user-test results) first follows that file's steps 1–3 (the start-folder and hash check, reading the file, the
  lock), and before it ends appends an `update` line to the project's ledger with the file's new hash
  (`DEFECT_AUDIT.md` 9.5 and 12.4) and releases the lock. A run that edits earlier result files (Phase 1 setting
  `outcome_check`, a `wont-do` from the scope gate, carry-forward) records their new hashes in its own ledger line
  instead.
- **Deletion condition:** stricter than for a defect result file. The file may be deleted once every proposal is
  closed **and** every `done` proposal has an outcome check from a later run's Phase 1, or the user waives the
  check; a waiver is recorded in the header with its date. The deletion notice in the header says so. If the user
  chose to keep result files for records (`DEFECT_AUDIT.md` 9.1), the same condition marks the file closed instead
  of deletable.
- **Structure:** the `DEFECT_AUDIT.md` section 9.3 template, with these changes:
  - "Audit metadata" also contains the confirmed scope statement, or a link to it in the later-projects document.
  - "Summary" holds counts by outcome and status, and how many proposals are new or carried; at most ten accepted
    proposals, a few lines each, with the rest in one line each (rule 8); and a **net complexity table**: the six
    counted dimensions (section 4), before and after the accepted set (with the items the user accepted in Phase 6),
    against the budget. It has no verdict per goal.
  - "Findings" becomes **Proposals**, using the YAML below.
  - "For the session using this file" keeps the template's steps, with these changes:
    - *Locating (step 5):* each proposal is found by its `evidence`, not only by line number, since a proposal has
      no `anchor`. One whose problem no longer exists is set to `stale` with a one-line note.
    - *Order (step 6):* its second sentence becomes: implement only proposals with `outcome: accept` or
      `accept-smaller`, or an accepted `decision`, and ask the user about any `needs-decision` item with no
      decision. Start a batch only after the defects in its `depends_on_defects` are fixed.
    - *Working (step 7)* becomes: for each proposal, work on its batch branch in the clone, created there or
      continued from the project's copy. Make the change and verify it: its `verify` and `acceptance_criteria`, a
      repeat of the walkthrough steps with screenshots taken before and after the change, the full test suite, and a
      skim of the code the batch changed for each of its `defect_checks` (quick depth, `DEFECT_AUDIT.md` section 4).
      A defect the change introduced is fixed in the same batch before the batch can pass; one that was already
      there is added to "Defects noticed" with its check, and doesn't block. A `disruption: high` proposal ships
      with its `transition`. A removal keeps users' existing data readable, and the proposal says what happens to
      data the removed feature stored. If a proposal needs more than its `complexity` lists, in any counted
      dimension, stop and ask; if the user declines, record the extra part as a later-projects entry. Commit the
      batch on its branch in the clone.
    - *Approval (step 8):* `outcome_check` stays empty for a later run.
    - *Retention (step 10):* its condition becomes this file's deletion condition (above): every proposal closed and
      every `done` proposal outcome-checked, unless the user waives the check. A deleted file's mockups go with it,
      except those a newer result file still links (section 7.3).
  - "Remediation plan" stays, with branches named `improve/<batch-name>`, its "Findings" column renamed "Proposals"
    and its "Needs decision?" column left out, since decisions here are per proposal. Batches are ordered by their
    highest score.
  - "Recommendations (not defects)" is removed.
  - In "Audit metadata", the Triage line appears only if TOOLS ran, and "Verifier sample" becomes "Challenger:
    <independent / self / none>; <N> accepted proposals challenged, <K> defeated; <M> set-asides sampled, <J> won".
    The Run line gives the run and its tracks, with no goal or depth, and the "Regression-test branches" line is
    left out.
  - New sections:
    - **Outcome checks**: Phase 1 results for earlier proposals.
    - **Needs decision**: each item with its tradeoff in two lines, including any the challenger raised.
    - **Set aside this run**: each idea's later-projects ID (the existing entry's ID for a repeat) and reason code
      only, with a mark on any the challenger won, linking to the later-projects document.
    - **Dropped**: one line each, with no ID.
    - **Defects noticed**.
    - **Mockups** and **User test kit**, when produced.
- **Kinds of proposal:** `finish` completes a half-working feature (FEAT-03); `simplify` cuts steps or choices,
  including hiding a rarely used feature behind a menu or setting; `remove` takes something out; `merge` combines
  two things into one; `polish` improves visual or wording care; `add` introduces something new. A defect is never a
  proposal: it goes to "Defects noticed" (section 3).

```yaml
id: UX-01-002
track: UX
check: UX-01
kind: simplify            # finish | simplify | remove | merge | polish | add
outcome: accept           # accept | accept-smaller | needs-decision
decision: null            # needs-decision items only: {choice: accepted | declined, date: YYYY-MM-DD, reason: "..."}
status: open              # open | in-progress | done | wont-do | stale | superseded
core_job: "find a note by a word in it"   # or the supporting track's purpose it serves (idea-gate question 1)
evidence_kind: observed   # strongest support for the change: observed | user-reported | user-test | convention | simulated | judgment
evidence: |              # evidence of the problem (`IMPROVEMENTS_AUDIT.md` rule 3)
  walkthrough step 3: search matches whole words only; the screen shows "No results" for "recei", though a
  note holds "receipt"; src/search/matcher.ext:42
problem: one sentence on the friction and who meets it
proposal: |
  the concrete change: what the user will see and do differently
smaller_alternative: what was considered and why this is the right size
complexity: {screens: 0, settings: 0, dependencies: 0, permissions: 0, services: 0, stored_data: 0, maintenance: none}
disruption: low           # none | low | high: relearning cost for existing users
transition: null          # required when disruption is high, e.g. "what's-new note; old path kept one release"
defect_checks: [A11Y]     # DEFECT_AUDIT.md checks this change could affect; skimmed during implementation
depends_on_defects: []    # open defect finding IDs that must be fixed first
impact: 3
confidence: 3
effort: S
complexity_score: 0       # the 0-3 Complexity factor (`IMPROVEMENTS_AUDIT.md` section 5), including +1 for disruption: high
score: 9.0                # (impact 3 × confidence 3) ÷ (effort 1 + complexity 0)
acceptance_criteria:
  - observable outcome, e.g. "a partial or misspelled word finds the note in one step"
verify: how to confirm, e.g. a UI test, a repeated walkthrough with fewer steps, or before/after screenshots
mockup: null              # relative path of its mockup, when one was made (section 7.3)
batch: 1
replaces: null            # proposal ID or later-projects ID this supersedes
carried_from: null        # earlier result filename if carried forward
resolved_in: null
outcome_check: null       # set by a later run's Phase 1: {result: improved | no-change | worse, date: YYYY-MM-DD, evidence: "..."}
notes: ""
```

### 7.2 Later-projects document
A **persistent** planning document per target, unlike the temporary result files.

- **Location:** `LATER_PROJECTS.md` in the target's `<docs>/audit/` folder, with the rest of its audit files. The
  folder's rules cover it: where the folder is, its git exclusion, its syncing and what a cloud session sees
  (`DEFECT_AUDIT.md` 9.1, 9.2 and 13.2), and the write table (`DEFECT_AUDIT.md` ground rule 1). A loose root file
  matched to a project uses that project's document.
- **Never overwritten wholesale.** Runs append entries and update existing ones in place.

Structure:

````markdown
# Later projects: <target>

Ideas set aside by improvement audits, each with its reason: outside the current scope, bloat, too early for the
evidence, or dependent on something else. Ideas the user declined are kept here too, as `rejected`. Nothing here is
planned work. An item moves into scope only when the user promotes it.

## Scope baseline
<the confirmed scope statement from `IMPROVEMENTS_AUDIT.md` section 2.2, with the date it was confirmed and by which audit run>

## Index
| ID | Title | Reason | First seen | Last seen | Times seen | Status |
|---|---|---|---|---|---|---|
| LP-001 | Sync between devices | NEW-AUDIENCE | 2026-10-29 | 2026-10-29 | 1 | parked |

## Entries
### LP-001 — Sync between devices
- **Reason:** NEW-AUDIENCE. Serves users with several devices; current target users are single-device and offline.
- **Scope boundary crossed:** non-goal "no accounts"; adds a backend service.
- **Value if pursued:** one or two sentences.
- **Estimated cost:** complexity and effort, as in `IMPROVEMENTS_AUDIT.md` section 5, where the idea reached
  question 7; otherwise "not estimated".
- **Revisit when:** a concrete trigger, e.g. "three or more real user requests" or "if the scope adds accounts".
- **Origin:** <result filename>, the check that produced it (e.g. FEAT-02); evidence it was based on.
- **Status:** parked
- **History:** dated one-line notes (seen again, won by the challenger and why, promoted, rejected).
````

Rules:
- **Deduplicate and re-gate.** Before adding an entry, check the index. A repeat idea goes through the idea gate
  again. If it is still set aside, it updates "Last seen" and "Times seen" instead of adding a new entry; repeated
  sightings are a signal and are mentioned in the run's summary. If it now passes (its reason no longer holds), it
  becomes a proposal, and its entry gets status `proposed` with the proposal ID. A repeat of a `rejected` entry is
  not gated again: it stays rejected, with "Last seen" and "Times seen" updated, unless the user reopens it.
- **Statuses:** `parked` · `proposed` (it passed a later idea gate and became the named proposal; set by the agent)
  · `promoted` (the user moved it into scope; the next run drafts a fresh scope statement that takes it in (section
  2.3), and the item joins that run's candidates in Phase 3, returning to `parked` if the gate sets it aside again)
  · `rejected` (the user decided against it) · `spun-off` (became a project of its own; note where). An entry from
  an older plan version whose status is not in this list is read as its nearest current one (`declined` as
  `rejected`) and corrected when the document is next updated.
- **Only the user promotes or rejects.** Phase 6 of each run lists the candidates: to promote, entries whose
  "Revisit when" trigger is met and set-asides the challenger won (section 6.1); to reject, `parked` entries not
  seen again in the last three runs. A session that records a promotion or rejection between runs is started in the
  root and takes the project's lock first (`DEFECT_AUDIT.md` 12.8).
- **Keep it lean.** Entries stay as short as the template.

### 7.3 Mockups (optional)
Produced in I-FULL and I-DEEP for up to three of the highest-scoring accepted proposals of effort M or larger from
the UI and UX tracks, or on request.
- A mockup is an illustration saved in the project's git-excluded `<docs>/audit/mockups/` folder, never anywhere
  else in the target. It follows its proposal: a carried proposal keeps its link, and the mockup is kept or deleted
  with the last result file that links it, under that file's retention choice.
- It is linked from its proposal's `mockup` field by relative path and labeled illustrative. The proposal text
  remains the specification.
- It uses the project's existing styles, so it doesn't introduce a new visual language.

### 7.4 User test kit
Produced in any run but I-PORT when any of the top ten proposals has Confidence below 3 and is of kind `add`,
`remove` or `merge`, or on request. It is a one-page script the user can run with two or three real people, about 15
minutes each:
- 3–5 tasks taken from the core jobs, phrased as goals rather than instructions ("find the note about last week's
  call"), with no hints about where to tap;
- what to watch for: steps taken, hesitations, wrong turns, and anything said aloud;
- a short results table to fill in, one row per task per person.

Results the user brings back count as real evidence (`evidence_kind: user-test`, Confidence 3). They update the
current proposals if they arrive before implementation, and otherwise feed the next run. Testers' names and personal
details are not recorded.

---

## 8. Implementing proposals

Invoked separately, e.g. "Implement batch 1 from the latest improvements audit in `<target>`". An implementing
session is a fixing session: `DEFECT_AUDIT.md` section 10 applies to it. Its procedure is the result file's own
steps ("For the session using this file", section 7.1), and its cleanup waits for the deletion condition in section
7.1 rather than for every proposal to be closed. Its rule on fixes in sibling projects does not apply: a proposal is
gated against one target's scope, so using it in another project means naming it in that project's own run (section
6.2).

---

## Addendum: considered, but not tracks

These areas can produce real ideas, but a dedicated track would mostly generate set-asides, or would work against
this audit's purpose. None runs by default. Ideas in these areas that come up in a normal run go through the idea
gate (section 4) like any other. If the user asks for one directly, it runs as I-FOCUS on the target with that area
named (section 6.2): the main session does the area's cheap or full option below in place of the track checks;
Phases 0–6 apply as usual, so its ideas go through the scope gate, the idea gate and the result file. When an area's
"Becomes a track when" condition is met, the agent says so at the scope gate. Adding the track is an edit to this
file, made only when the user asks for it.

### A.1 Competitor review
- **Why not a track:** it drifts toward imitation (rule 7), and parity lists invite bloat.
- **Normal handling:** used only as input to FEAT-05 expected conventions, naming the convention rather than the
  product.
- **If requested, cheap:** list the conventions shared by most products in the category, mapped to core jobs.
- **If requested, full:** a structured review of 3–5 products by core job, from material the user supplies (section
  3), recording only patterns that are common across several, never one product's distinctive design.
- **Becomes a track when:** never as a standing track.

### A.2 Localization expansion
- **Why not a track:** each new language or region is a new audience (`NEW-AUDIENCE`), with ongoing translation and
  content-review cost. (Technical readiness is I18N in `DEFECT_AUDIT.md`.)
- **Normal handling:** requests for other languages are counted in FEAT-06, and set aside with the count.
- **If requested, cheap:** the I18N findings in the latest defect result file, if there is one, plus a list of
  languages with evidence of demand.
- **If requested, full:** for one language, the cost of translation, content review and store listing, and who would
  maintain it.
- **Becomes a track when:** the scope statement's Target users name speakers of more than one language.

### A.3 Monetization and sustainability
- **Why not a track:** pricing, donations and paid tiers are the user's business decision, not an audit finding.
  Paid features also split the user base and add billing, which the idea gate treats as a service.
- **Normal handling:** while the Commercial status is *none* or *possible* (section 2.2), ideas for selling are set
  aside as `NON-GOAL`, a *possible* one with "Revisit when: the status becomes for sale". Once it is *for sale*,
  they go through the idea gate like any other, and one that adds a paid service reaches question 7 as
  `needs-decision`. When the user asks for this area directly, the request puts selling up for decision in that run
  without changing the status: an idea that would be set aside for it is costed, scored and put to the user as
  `needs-decision` instead. An idea for income of another kind (donations, sponsorship, advertising) is not selling:
  the status doesn't govern it, and it goes through the idea gate like any other. Proposals concern how something is
  presented and bought, never what it costs, and an upgrade prompt is held to the REACH gate's rule against nags
  (section 3). Hosting and API costs stay in COST (`DEFECT_AUDIT.md`).
- **If requested, cheap:** the project's running costs, and the lightest option that would cover them (for example,
  a donation link).
- **If requested, full:** a comparison of 2–3 models with effects on the core jobs, users, store policy, privacy and
  maintenance.
- **Becomes a track when:** the scope statement's Commercial status is *for sale*, or its Purpose names income of
  another kind.

### A.4 Engagement, gamification and AI features
- **Why not a track:** these are on the bloat-signal list (section 4). A track whose purpose is to produce them
  works against the audit.
- **Normal handling:** each idea must name a core job at idea-gate question 1: these are bloat signals, so a track's
  purpose doesn't stand in for one.
- **If requested, cheap:** for each existing core job, one sentence on whether an AI or engagement feature would
  shorten it, and at what complexity cost.
- **If requested, full:** a gated design for at most one such feature, including its cost (paid API, data sent to
  providers, failure behavior) and the AI-SAFE and SEC-12 checks it would need from `DEFECT_AUDIT.md`.
- **Becomes a track when:** never as a standing track.

### A.5 Cross-device sync and accounts
- **Why not a track:** it almost always adds accounts, a backend and stored personal data. In single-device and
  offline projects that is usually set aside as `NEW-AUDIENCE`, `NON-GOAL` or `CONSTRAINT`, and otherwise reaches
  question 7 as `needs-decision`.
- **Normal handling:** as the gate decides, with the number of real user requests recorded on the later-projects
  entry or the `needs-decision` item.
- **If requested, cheap:** what users could do today with the platform's own backup and export, with no new service.
- **If requested, full:** a design comparison of export/import, platform backup and a sync service, with cost,
  privacy and maintenance for each.
- **Becomes a track when:** the scope statement's Target users or Core jobs name use across several devices.
