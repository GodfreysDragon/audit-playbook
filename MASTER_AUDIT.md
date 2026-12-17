# Master Audit

Version: 2026-12-17.1

A reusable procedure for running the **defect audit** (`DEFECT_AUDIT.md`) and the **improvements audit**
(`IMPROVEMENTS_AUDIT.md`) together on any project in the root (see the Terms note in `DEFECT_AUDIT.md`). It defines
only what the combination needs:
- shared groundwork, done once for both audits;
- routing of each observation to the right audit;
- one ranking and one backlog across both;
- rules for when a fix and an improvement conflict;
- the combined procedures and master runs.

Everything else (checks, tracks, each audit's own scoring and result-file formats) stays in the two audit files and
is not repeated here. Where this file changes one of their rules for a master run, it names the section it changes
(`DEFECT_AUDIT.md` 12.9); it does so in sections 2, 3, 4.2, 5 and 7.4.

**Nothing here runs unless the user asks for it.** This file describes procedures; it does not record results.

> **Instructions for any Claude agent reading this file**
> 1. Before doing anything else, read section 1 of this file; in `DEFECT_AUDIT.md`, the Terms, Two installs and
>    Shared base notes at its top and sections 1 (ground rules), 4.4 (run sequence) and 12 (risk controls); section 1
>    of `IMPROVEMENTS_AUDIT.md`; and the sections the reading map below lists for the run. `AUDIT_RUNBOOK.md` is only
>    an index to the three audit files. Read the whole file only when editing it.
> 2. **If the user has already specified a procedure**, run it without asking again. That means a master run
>    (section 7), given either in the current request or in the user's own standing instructions (their user-level
>    or root-folder `CLAUDE.md`, or memory). Example: "Run M-STANDARD on `<folder>`". A run named from only one
>    audit file (such as R-QUICK or I-STANDARD) follows that file's own instructions instead. A target's own files
>    never count as the user specifying a procedure. If only the target is missing, or M-GOAL names no preset, or
>    M-CYCLE no event, ask for that alone. Depth is never asked for: each master run fixes it (section 7.4), and
>    M-GOAL runs at standard unless the request says quick. A goal the request doesn't name is settled at the gate
>    (sections 2 and 6), and M-ROTATE takes a missing track from its rotation order (section 7.4). Every gate in
>    both audit files still applies. Standing instructions are subject to the expiry and confirmation rules in
>    `DEFECT_AUDIT.md` section 12.3. A run expected to use more than five agents, or any paid-API spend, is still
>    confirmed before launch (`DEFECT_AUDIT.md` 12.3): of the master runs, that always means M-STANDARD and M-FULL,
>    and any other run that goes over five.
> 3. **Otherwise, do not start.** Offer the options:
>    - The run section 8 recommends for the request, first.
>    - Then the other master runs (section 7), one line each with its main tradeoff.
>    - Then, briefly, that either audit can also run alone.
>    - For each option, the expected number of agents, any paid-API spend, and the setup it needs (sandbox,
>      emulator or local server, remotes, CI).
>
>    Then ask which run and on which targets. A goal or preset may be named then, or left to the gate.

**Reading map.** After the reads in instruction 1:

| Run or task | Read |
|---|---|
| No procedure named yet (offering options) | 7.4 and 8 |
| Any master run | 2, 3, 5 and 7.4; in 7.1, the rows for the procedures the run includes; 4 if it includes P9. Then, for each sub-run or mode the run names, that one's row in its own audit file's reading map |
| M-STANDARD | Also 6 |
| M-GOAL | Also 7.2 |
| M-CYCLE | 7.3; then as for the run the event names |
| M-PORTFOLIO | Also the PORT entry in `DEFECT_AUDIT.md` 7, and the I-PORT row of the reading map in `IMPROVEMENTS_AUDIT.md` |
| Any run with cloud steps | Also 9, and `DEFECT_AUDIT.md` 13 |
| Working pairs from a backlog | 4.2–4.3, then each result file's own "For the session using this file" steps |
| Editing this file | The whole file |

---

## 1. Ground rules

1. **Both audits' rules apply in full.** `DEFECT_AUDIT.md` section 1 and `IMPROVEMENTS_AUDIT.md` section 1, each to
   its own audit's items. Where a rule from each could govern the same item, the stricter rule wins.
2. **One conversation for the gates.** The two audits' scope gates are held as one conversation, at run-sequence
   step 6; section 2 says what it settles. Later gates (threat-model review, approval for active testing,
   `needs-decision` items) stay where each audit file puts them.
3. **Fixes never wait on improvements.** A defect fix may be delayed only by the user, never by an improvement in
   progress.
4. **One cost statement.** The cost given before launch (ground rule 5 of the defect audit) covers both audits:
   agent count and any paid-API spend.
5. **Each audit keeps its own check.** Where a sub-run has a verifier or a challenger, it is a separate fresh agent,
   and a master run never merges the two to save cost. A sub-run without agents has neither: the defect audit then
   has no verifier (`DEFECT_AUDIT.md` 4.4), and the improvements audit challenges itself, labeled as not independent
   (`IMPROVEMENTS_AUDIT.md` 6.2).
6. **Risk controls.** `DEFECT_AUDIT.md` section 12 applies to every run, and its run checklist (12.12) is met at the
   steps it names.

---

## 2. Shared groundwork

Done once per target, in every master run that runs both audits. Its outputs are saved in the session scratchpad and
handed to the agents that do the checks and generate the ideas, so none of them repeats this groundwork. The
verifier and the challenger get only what their own files give them (`DEFECT_AUDIT.md` section 5;
`IMPROVEMENTS_AUDIT.md` 6.1 Phase 5). A session that runs one audit alone (an M-ROTATE session, M-CYCLE's
before-release event, or an M-SIGNAL session with no improvement signal; section 7) follows that audit's own
sequence instead, and this section adds nothing to it. The same holds for a target the improvements audit doesn't
cover (a release-artifact or document folder, or a loose file that matches no project; `IMPROVEMENTS_AUDIT.md`
section 2): it gets the defect audit alone.

**Phase 0**, before the gate:

| Part | Source | Output |
|---|---|---|
| Discovery and loose-file matching | `DEFECT_AUDIT.md` 3.1 | Target list |
| Repository integrity check | `DEFECT_AUDIT.md` 3.1 | Pass, or a Critical finding that blocks that target |
| Profile | `DEFECT_AUDIT.md` 3.2, 3.3 and 8.4 | Profile, applicable checks and risk tier; its Showcase row adds to the default selection (section 6) |
| Context | `IMPROVEMENTS_AUDIT.md` 2.4, `DEFECT_AUDIT.md` 3.2 "Prior audit files" | Earlier result files, later-projects document, ledger history |
| Scope statement draft | `IMPROVEMENTS_AUDIT.md` 2.1–2.3 | Draft scope statement, or the saved baseline to reconfirm, with the `Stage` and Commercial status that set the default selection (section 6) |

**Gate** (run-sequence step 6, `DEFECT_AUDIT.md` 4.4): the scope gate of both audits, held as one conversation. It
settles everything the two files put at their scope gates (`DEFECT_AUDIT.md` 4.4 step 6; `IMPROVEMENTS_AUDIT.md` 2.3
and 2.4), and two things this file adds:
- a preset (section 7.2) as an alternative to a goal (`DEFECT_AUDIT.md` section 2); in M-STANDARD, when the request
  names neither, the stage's default (section 6) is shown as the suggestion;
- whether the improvements audit goes on if the health check finds a High defect.

The health check that `IMPROVEMENTS_AUDIT.md` 2.4 offers for a target with no defect results is not offered here: it
is already part of the run.

**After the gate**, before the two audits branch, each part done the way the run's sub-runs define it:

| Part | Source | Output |
|---|---|---|
| Health check | `DEFECT_AUDIT.md` section 2 (the list) and 8.5 Phase 1 | Critical and High defects known before improvement ideas are gated |
| Recon map | `DEFECT_AUDIT.md` section 5 | The map that section describes. Built only where the defect sub-run uses one (R-STANDARD and R-DEEP, not R-QUICK) |
| Inventory and screenshots | `IMPROVEMENTS_AUDIT.md` 6.1 Phase 2 | Screens, flows, settings, features, screenshots: from a local build under the sandbox rule, or from the code, existing screenshots and the store listing where the improvements sub-run has no running app (I-QUICK) |

The health check is the first part of the run's defect audit, done once, and not a run of its own: it has no gate,
result file or ledger line of its own, and its findings go in the defect result file. It is TOOLS (step 9) and the
health-check items TOOLS doesn't cover (step 10). In M-QUICK that is all of R-QUICK's checks; in the other runs the
defect sub-run goes on from it and repeats neither.

Any Critical finding from the integrity check or the health check is reported immediately, and that target's
remaining work waits for the user's decision (`DEFECT_AUDIT.md` 3.1 and 8.5). A High finding from the health check
is reported when it is found; the improvements audit then goes on for that target or is not started, as the user
said at the gate, and the run's report (step 16) says which.

The health check and the inventory's screenshots run code, so they need the sandbox (`DEFECT_AUDIT.md` ground rule
2). Without one, the health check runs only checks that don't execute code, the inventory works from the code and
existing screenshots, and each result file lists what was skipped under "Checks skipped and why".

**In the run sequence** (`DEFECT_AUDIT.md` 4.4), steps 1–2 come before Phase 0, and Phase 0 is steps 3–6, ending at
the gate. Step 7 takes one lock per target for the whole master run; nothing is written in a target before it. Steps
8–10 hold the groundwork after the gate, then P3's walkthrough where the run includes it, and then the two audits'
looking work, side by side in a run with agents: the defect audit's remaining checks (step 10), and the improvements
audit's Phases 1–3 (`IMPROVEMENTS_AUDIT.md` 6.1). When both are done, each hands over what section 3 routes to the
other. The defect audit then finishes first: verification (step 11), then classification, scoring and final IDs
(step 12). Where the run includes P8, its UX pre-check comes next, so that any friction it finds joins the
candidates. The improvements audit follows with Phase 4 (the idea gate and scoring), so that its proposals can name
final finding IDs, and Phase 5 (the challenge); P8's defect pre-check comes after the challenge, on the proposals
still accepted. Step 13 writes both result files and the later-projects document, then the backlog where the run
includes P9 (section 4.2). Step 14 appends the ledger lines (section 7.4). Steps 15 and 16 are as in the defect
audit.

---

## 3. Routing

Every observation, from either audit's agents, is recorded once, in one file.

| The observation is… | Goes to | Example |
|---|---|---|
| Broken, insecure, non-compliant, inaccurate, or contradicting a claim | Defect file | A crash on rotation; a privacy statement that is false |
| A cost to future work or a structural suggestion: a debt or recommendation item (`DEFECT_AUDIT.md` 8.2) | Defect file, under "Recommendations" | A dependency two major versions behind; an unused feature (SIZE-06) |
| Working as built, but harder, slower or more confusing than needed, or missing within a core job | Improvements file, as a candidate | Search finds only whole words |
| A defect whose best fix is a design change | Defect file; the design change is a separate candidate in the improvements audit, linked as a two-for-one change (below) | A confusing flow that causes users to lose data |
| Unclear | Defect file | When in doubt, the more conservative audit takes it |

**Handing over.** The two audits look side by side (the defect audit's checks, and the improvements audit's Phases
1–3), and each hands the other what this table routes there before the other judges anything. A defect the
improvements audit notices becomes a finding in the defect audit before its verification (step 11), with a check,
evidence and ID like any other; it gets no "Defects noticed" line, which changes `IMPROVEMENTS_AUDIT.md` section 3
for a master run. A friction point the defect audit notices joins the improvements audit's candidates before the
idea gate, as a fifth source beside the four in `IMPROVEMENTS_AUDIT.md` 6.1 Phase 3.

**Two-for-one changes.** A proposal that would also close a finding or a recommendation item in the defect file gets
an extra field in its block (`IMPROVEMENTS_AUDIT.md` 7.1), `closes_defects: [<IDs>]`, and each item it closes names
the proposal in its `related`. The most common case is removing an unused or buggy feature under FEAT-04. An unused
feature is recorded once: as the SIZE-06 item when the run covers SIZE, with its removal as the FEAT-04 proposal
that closes it, and otherwise as the FEAT-04 proposal alone. Section 4.1 says how such a proposal is ranked. It
still goes through the idea gate. Removing a feature that SIZE-06 raised is always `needs-decision`, as that check
requires; any other removal is one if users rely on the feature (FEAT-04). The main session looks for these
deliberately once both audits have handed over: whenever a defect or a SIZE-06 item sits in a feature that FEAT-01
maps to no core job, it adds the removal to the candidates, alongside any fix. Once a two-for-one proposal's batch
is approved and fetched, the same session sets each item it closes to `fixed` in the defect result file, with
`resolved_in` naming the batch's commit and `notes` naming the proposal, following that file's own steps for a
status change and its ledger line (`DEFECT_AUDIT.md` 9.3).

---

## 4. Combined ranking and backlog

This section applies to the master runs that include P9: M-STANDARD, M-FULL, and M-GOAL at standard depth (section
7.4).

### 4.1 Tiers
The two audits score on different scales, so items are ranked by tier first.

| Tier | Contains |
|---|---|
| **1** | Critical and High defects |
| **2** | Medium defects; accepted proposals scoring 3 or more, or with Impact 3 and Confidence 2 or more; accepted proposals that came from an outcome check that returned `worse` |
| **3** | Everything else: Low defects, debt and recommendation items, remaining accepted proposals |

A proposal with `closes_defects` (section 3) takes the tier of the highest-severity item it closes, when that is
higher than its own.

Within a tier, each audit's items keep that audit's own order. Defects follow `DEFECT_AUDIT.md` 8.2: severity first,
then score, with debt and recommendation items after every defect finding, in their own order. Proposals follow
`IMPROVEMENTS_AUDIT.md` section 5: score, then its tie-breaker. The two lists then alternate, one defect item and
one proposal at a time, starting with a defect; when one list ends, the rest of the other follows. `needs-decision`
items are listed separately until the user decides.

### 4.2 Backlog file
A master run that includes P9 writes one combined backlog file, after its two result files (step 13); a run that
ends with only one result file writes none:
- **Name and location:** `AUDIT-YYYY-MM-DD_HHMM-master-backlog.md`, in the target's `<docs>/audit/` folder, beside
  its two result files; the folder is git-excluded (`DEFECT_AUDIT.md` 9.2).
- **Contents:** the tiered list, linking to IDs in the two result files without repeating them, plus the paired
  batches (section 4.3). It is an index: it holds no finding, proposal or session step of its own, and a session
  acts only through the two result files it names.
- **Records:** each of its two result files gains one line in "Audit metadata" (`DEFECT_AUDIT.md` 9.3): "Master
  backlog: <filename>; delete it with the last of its two result files (`MASTER_AUDIT.md` 4.2)". The `master` ledger
  line holds the backlog's filename and hash (section 7.4), and a session that works pairs from it first checks that
  hash, as it does a result file's (`DEFECT_AUDIT.md` 12.4).
- **Lifecycle:** it follows its result files' retention (`DEFECT_AUDIT.md` 9.1). The session or run that applies the
  Retention line of the second of its two result files deletes the backlog with it, so it goes once both are
  deleted; where the files are kept for records, the backlog is kept with them.

### 4.3 Paired batches
An improvement batch whose proposals name findings in `depends_on_defects` touches the same code as the fix batch
that holds those findings (`IMPROVEMENTS_AUDIT.md` 2.4). The backlog lists the two as a pair, so the area is worked
in one session: the fix first, then the improvement on top of it, with one walkthrough and one set of screenshots at
the end. The rules:
- A pair joins batches from the two result files' remediation plans as those plans stand. Nothing new enters through
  pairing, and each batch keeps its own branch (`audit/fix-…`, `improve/…`), its own file's steps and its own
  verification.
- The fix batch is worked, approved and fetched first, on its own, so a fix never waits on its improvement (ground
  rule 3). The improvement batch then branches from the fix's branch in the clone.
- One session may work both batches: it follows the defect result file's steps for the fix batch, then the
  improvements result file's steps for the improvement batch, under one lock (`DEFECT_AUDIT.md` section 10;
  `IMPROVEMENTS_AUDIT.md` section 8).

---

## 5. Conflicts between the audits

- **An improvement that would introduce a defect:** looked for twice. In a run with P8, its defect pre-check looks
  at the accepted `disruption: high` proposals, and one it shows would break something moves to `needs-decision`
  with the reason, as a proposal the challenger defeats does (`IMPROVEMENTS_AUDIT.md` 6.1). At implementation, each
  proposal's `defect_checks` are skimmed, and a defect the change introduces is fixed in the same batch before the
  batch can pass (`IMPROVEMENTS_AUDIT.md` 7.1).
- **A fix that would make a core job harder** (more steps, new friction, a removed shortcut): found by whoever
  writes the fix's recommendation, and its batch is `needs-decision` at any severity, under the defect audit's batch
  rule (`DEFECT_AUDIT.md` 9.4), in every master run. In a run with P8, its UX pre-check looks again at the
  recommended fixes for High and Critical findings. For a Critical or High finding the recommendation is to ship the
  fix, and the friction is handed to the improvements audit as a candidate (section 3).
- **Disagreement over classification:** the defect audit wins (section 3).
- **A defect in a later-projects item:** the item exists in the code after all. The defect is routed as usual
  (section 3), and the entry's History notes that the feature was found built, with the finding's ID
  (`IMPROVEMENTS_AUDIT.md` 7.2).

---

## 6. Stage defaults

When the request names no goal or preset, the `Stage` in the scope statement picks the selection the agent suggests
at the gate, from the table below. The user confirms it, or names a goal (`DEFECT_AUDIT.md` section 2) or a preset
(section 7.2) instead; where a row says "the goal the user names" and the request named none, the gate asks for it.
The default applies to M-STANDARD; the other runs fix their own coverage (section 7.4). A side that a row limits to
named tracks or checks is run the way a preset's column is (section 7.4).

| Stage | Defect side, after the groundwork's health check | Improvements side |
|---|---|---|
| Prototype | SEC-01 in full | FEAT, UX |
| v1 | The goal the user names, plus REL-GATE | UI, UX-04, UX-09, TRUST |
| Mature | The goal the user names | Every applicable track |
| Maintenance-only | As the Maintenance mode preset (section 7.2) | As that preset |
| Demonstration-only | As the Showcase polish preset (section 7.2) | As that preset |

Two things add to a row's suggestion, at any stage. Where the scope statement's Commercial status is *for sale*
(`IMPROVEMENTS_AUDIT.md` 2.2), the suggestion adds PRIV and LIC to the row's defect side and TRUST to its
improvements side. Where the target's profile marks it as a showcase (`DEFECT_AUDIT.md` 3.2), it adds SHOW and DEMO
to the defect side and REACH to the improvements side.

---

## 7. Procedures and master runs

### 7.1 Procedures (building blocks)
The procedures are the parts that the master runs in section 7.4 combine. None is a run on its own: the user names a
master run (instruction 2). P1 is listed only as the baseline the others are compared with.

| ID | Procedure | Merits | Drawbacks |
|---|---|---|---|
| **P1** | **Sequential**: a full defect audit, then a fixing session for its Critical and High findings, then the improvements audit. Not a master run: three separate requests, each under its own file | Simple; improvements never land on broken code | Slowest; groundwork done twice; improvements can stall behind fixes |
| **P2** | **Shared groundwork, then the two audits** (section 2), side by side where the run has agents | Groundwork done once; each audit keeps its own check (ground rule 5) | One combined gate conversation; the improvements audit's idea gate must wait for the defect audit's final IDs |
| **P3** | **One walkthrough, two outputs**: one agent walks each core job in the running app once, before the forks start, and records what it sees, routed per section 3. Both audits' forks start from that record and don't repeat the walk; a fork goes back to the running app only for what its own check needs beyond it | One walk serves the improvements audit's UX-01 and, where the run selected them, the defect audit's BUG-12 and the walked parts of its UX and A11Y tracks | Split attention; limited to what's observable in the running app; code-level checks stay separate |
| **P4** | **Goal presets** that draw tracks and checks from both audits (section 7.2) | Matches real occasions; focused spending | Anything outside the preset is unaudited; each result file must say so under "Out of scope / not checked" |
| **P5** | **Release-cycle events** (section 7.3) | Predictable, cheap per event; outcome checks land when there is real data | Depends on the user starting each event; dormant projects drift |
| **P6** | **Stage defaults** (section 6) | Coverage fits what the project needs now | Only as good as the stage label |
| **P7** | **Feedback-led triage**: start from real signals (reviews, crash reports, issues, user-test results), route each per section 3, and run only the checks they point to | Cheapest; highest confidence; every item tied to a real user | Misses what users can't see (security, privacy, debt); always paired with the TOOLS script |
| **P8** | **Cross-checks**, each by a fresh agent: a UX pre-check on the recommended fixes for High and Critical findings ("does this make a core job harder?"), and a defect pre-check on accepted `disruption: high` proposals ("what would this break?") | Closes the conflict gap (section 5); catches fixes that hurt the experience | Up to two extra agents per run: one for each pre-check that has something to look at |
| **P9** | **Combined backlog and paired batches** (section 4) | One ranked list; each paired area worked in one session, with one walkthrough and one set of screenshots | A third file to keep in step with the other two; pairs are held to the rules in 4.3 |
| **P10** | **Portfolio allocation**: rank all targets in the defect audit's target order (`DEFECT_AUDIT.md` 8.4), show the ranking at the gate, and let the user give each target a run within one ceiling (`DEFECT_AUDIT.md` 12.3) | Treats the portfolio as a whole; the newest project doesn't always win | Needs a profile for every target before anything is run; suggested only once two or more projects have had a first audit (section 8) |
| **P11** | **Rotation**: one track per session, alternating between the audits in a fixed order (section 7.4) | Low, steady cost; full coverage over time; each pass small enough to fix at once | The overall view builds slowly; depends on the ledger |

### 7.2 Goal presets (P4)
| Preset | Defect side | Improvements side |
|---|---|---|
| **Store launch** | REL-GATE, MOB, SEC-21, PRIV, LIC, BUG-16 | REACH, TRUST, UI-07, SIGNAL |
| **Content update** | CONTENT, DATA | AUTHOR, FEAT-07, TRUST-03 |
| **Showcase polish** | SHOW, DEMO, DOCS, DX | UI, REACH, HELP |
| **Maintenance mode** | SEC-02, DEP-LIFE, SIZE, SUP | FEAT-04, UX-07 |
| **After a release** | BUG-15, on the released changes | SIGNAL-04; Phase 1 does the outcome checks, as in every improvements run |

Each side's result file lists the tracks that side did not cover under "Out of scope / not checked".

### 7.3 Release-cycle events (P5)
Each event is a run the user starts by naming it, such as "M-CYCLE, before release, on `<folder>`". Nothing detects
a release or schedules an event.

| Event | Runs |
|---|---|
| Before each release | A defect-only run: mode SOLO on the health-check list and REL-GATE (`DEFECT_AUDIT.md` sections 2 and 7), or the Store launch preset for a first release |
| A few weeks after each release | The After a release preset |
| Each major version | M-FULL |

Between releases, pushes are covered by the user's own standing setup: CI running the TOOLS checks (R-ONGOING,
`DEFECT_AUDIT.md` 4.2). It is not an event, and the audit doesn't set it up.

### 7.4 Master runs
| Run | Composition | Use it for | Typical agents |
|---|---|---|---|
| **M-QUICK** | P2 in one session: shared groundwork, then R-QUICK (its checks are the groundwork's health check) and I-QUICK, with defect results feeding the idea gate | A first look; projects with no runnable build; low budget | 0 (one session) |
| **M-STANDARD** | P2 + P6: shared groundwork, then R-STANDARD and I-STANDARD in parallel, on the goal the user names or the stage's default (section 6). P3 covers the running-app walkthrough for both. P8 cross-checks High+ fixes and `disruption: high` proposals. P9 writes the combined backlog | The normal combined audit of one project | R-STANDARD's forks and verifier (1 fork per selected track + 1; `DEFECT_AUDIT.md` 4.2), I-STANDARD's 3 forks and challenger (`IMPROVEMENTS_AUDIT.md` 6.2), 1 for P3 and up to 2 for P8 |
| **M-FULL** | P2: shared groundwork, then R-DEEP and I-FULL, with P8 and P9, on one target; over several it runs as M-PORTFOLIO (below) | Major versions; a full audit before a first public release, when the user asks for one | R-DEEP's agents (2–3 per track, plus its DUAL agents; `DEFECT_AUDIT.md` 4.2), I-FULL's forks and challenger (up to 9 + 1; `IMPROVEMENTS_AUDIT.md` 6.2), and up to 2 for P8 |
| **M-GOAL** | P2 + P4: shared groundwork, then the two columns of a preset (section 7.2), run as set out below | A specific occasion (section 7.2) | At standard depth, 1 fork per named defect track + 1 verifier, I-FOCUS's forks (up to 3) + 1 challenger, 1 for P3 and up to 2 for P8. At quick depth, 0 |
| **M-CYCLE** | P5: the events of section 7.3, each started by the user and run as the run it names | The ongoing rhythm between full audits | Per event |
| **M-SIGNAL** | P7: the signals are sorted per section 3 first. If none points to an improvement, the session runs the defect audit alone, in mode SOLO on the health-check list and the checks the signals point to, and follows that audit's own sequence. Otherwise the shared groundwork applies (its health check includes the TOOLS script): a signal that points to a defect runs the checks it points to, as named checks in mode SOLO (`DEFECT_AUDIT.md` section 4), and one that points to an improvement is a named idea in an I-FOCUS (`IMPROVEMENTS_AUDIT.md` 6.2) | When real feedback has accumulated; very low budget | 0–1: I-FOCUS's challenger, when a signal reaches the improvements audit |
| **M-ROTATE** | P11: each session is one single-audit run on one track, taken in the rotation order below and logged in the ledger. A defect track runs in mode SESSIONS (`DEFECT_AUDIT.md` 4.1); an improvements track runs as I-FOCUS on that track (`IMPROVEMENTS_AUDIT.md` 6.2) | Steady, small-scale coverage | 0 for a defect track; 2 for an improvements track (I-FOCUS's fork and challenger) |
| **M-PORTFOLIO** | P10 across every target: Phase 0 for each, then at the gate the user gives each target one run from this table (M-QUICK, M-STANDARD, M-FULL or M-GOAL). Those runs follow, then the PORT pass across them (`DEFECT_AUDIT.md` 7) and I-PORT (`IMPROVEMENTS_AUDIT.md` 6.2) for cross-project items | The projects as a set, once two or more have had a first audit (section 8) | The agents of the runs chosen for the targets, plus the PORT pass's agent and verifier and I-PORT's agent and challenger |

**Running a preset (M-GOAL).** The preset's defect column is run as R-STANDARD on the tracks and checks it names
(`DEFECT_AUDIT.md` 4.2), and its improvements column as an I-FOCUS on the tracks it names, built on I-STANDARD
(`IMPROVEMENTS_AUDIT.md` 6.2). Where the improvements column names a single check, its track is limited to that
check; this narrows I-FOCUS, which otherwise takes whole tracks. P3, P8 and P9 apply as in M-STANDARD. At quick
depth, when the request asks for it, the defect column runs in mode SOLO (`DEFECT_AUDIT.md` 4.1) and the I-FOCUS is
built on I-QUICK, with no P3, P8 or P9, as in M-QUICK. A stage row that limits a side to named tracks or checks
(section 6) is run the same way.

**M-FULL over several targets.** A full audit over two or more targets includes the PORT pass (`DEFECT_AUDIT.md`
3.3), which makes the run a portfolio run. So a request for M-FULL on several targets is run as M-PORTFOLIO with
M-FULL for each target, and I-PORT runs beside the PORT pass; the agent says so at the gate. M-FULL on one target
has no cross-project pass.

**Rotation order (M-ROTATE).** Sessions alternate between the two audits. Defect tracks are taken in that audit's
track order (`DEFECT_AUDIT.md` 8.3), and improvements tracks in the order of `IMPROVEMENTS_AUDIT.md` section 3: UI,
UX, FEAT, then the six supporting tracks. A track with no check that applies to the target is passed over. The next
track is the one after the track of that audit's last M-ROTATE session in the project's ledger (each session's
`master` line gives its track); after the last track the order starts again. A request that names no track gets this
one: the agent names it at the gate, and the user confirms it or picks another.

**Ledger:** each sub-audit writes its own ledger line, and a master run adds one more of type `master` beside them,
in the same ledger: the project's, one per target. M-PORTFOLIO adds another in the root ledger for its cross-project
passes, beside the portfolio line that each pass writes there. `DEFECT_AUDIT.md` 9.5 lists what each line holds.

---

## 8. Recommended run

**M-STANDARD, on the goal the user names or the stage's default (P6).** It is the run the agent suggests when it
offers the options (instruction 3), with two exceptions taken from the request:
- **A project new to the audit, or with no runnable build:** suggest M-QUICK. It produces the profile, the scope
  baseline and the later-projects document cheaply, and those make every later run faster. Then run M-STANDARD.
- **An occasion a preset covers** (section 7.2): suggest M-GOAL with that preset (P4).

Afterwards:
- **Releases:** M-CYCLE's events (section 7.3), each started by the user. For a project with no releases to hang
  events on, M-ROTATE takes their place.
- **Batches:** paired under the rules in section 4.3. P8 cross-checks only High+ fixes and `disruption: high`
  proposals, which keeps the extra cost to one or two agents.
- **The projects as a set:** suggest M-PORTFOLIO only for a request about the projects as a set, and only once at
  least two of them have a saved profile and a confirmed scope baseline (`DEFECT_AUDIT.md` 3.2;
  `IMPROVEMENTS_AUDIT.md` 2.3). Before that, suggest a first audit of each, as above. A request that names
  M-PORTFOLIO is run as asked (instruction 2).

**Prerequisites**
- The TOOLS script, built and accepted as `DEFECT_AUDIT.md` 4.3 describes, since every run with a defect audit
  builds on it. It needs Docker started.
- A sandbox for the steps that run code: a local container or WSL, **or** a Claude Code on the web session
  (`DEFECT_AUDIT.md` section 13).
- For mobile targets, an emulator or simulator for the walkthroughs, as `DEFECT_AUDIT.md` ground rule 2 defines it.
  This stays local.

With neither sandbox, no run executes target code. Each falls back as `DEFECT_AUDIT.md` ground rule 2 and 4.3 say:
only the steps that don't execute target code run, with the scanners installed on the host, and each result file
lists the rest under "Checks skipped and why". M-QUICK loses least, since its improvements audit needs no running
app.

---

## 9. Running in Claude Code on the web

Cloud steps for all three audits are described in `DEFECT_AUDIT.md` section 13 (13.1–13.4 were 9.1–9.4 here, and
13.5 was 9.6, until 2026-11-01). Its table of where each step runs (13.1) applies to master runs as it stands: Phase
0, the gate and every write stay local, and the steps that execute project code go to the cloud (run-sequence steps
8–12; `DEFECT_AUDIT.md` 4.4). This section adds only how well each master run fits, and what else it keeps local.

| Run | Fit | Beyond the split in `DEFECT_AUDIT.md` 13.1 |
|---|---|---|
| **M-QUICK** | Good | Nothing more stays local |
| **M-STANDARD** | Good for web targets; partial for mobile | Mobile walkthroughs stay local |
| **M-FULL** | Good for web targets; partial for mobile | As M-STANDARD; WORKFLOW runs in the cloud (`DEFECT_AUDIT.md` 13.4) |
| **M-GOAL** | Depends on the preset | Store launch needs local mobile testing; Content update keeps the source-match check local when the source is a loose root file; Maintenance mode keeps nothing more local |
| **M-CYCLE** | As the event's run | Each event splits as the run it names. A scheduled routine runs only the TOOLS pre-check of the user's standing setup (`DEFECT_AUDIT.md` 13.3), never an event |
| **M-SIGNAL** | Good | Nothing more stays local; the feedback the user provides goes in the task text |
| **M-ROTATE** | Good | Per track, using the table in `DEFECT_AUDIT.md` 13.1 |
| **M-PORTFOLIO** | Partial | The PORT pass and I-PORT run locally (`DEFECT_AUDIT.md` 13.1), and the portfolio summaries are written locally, like every other write; each target's run splits as its own row says |

---

## 10. Risk controls

The risk controls apply to every run of all three audits, so they live in `DEFECT_AUDIT.md` section 12, part of that
file's shared base, with the same subsection numbers (`DEFECT_AUDIT.md` 12.1–12.12 were 10.1–10.12 here until
2026-11-01).
