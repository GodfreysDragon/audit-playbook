# The Audit Playbook

**Now Claude Code checks your projects for security holes and bugs the same safe way every time, and gives you one
report per project that says what to fix and how.**

You have several software projects and want to know what is wrong with them: leaked passwords or API keys, packages
with known security holes, bugs, failing tests, out-of-date code. An AI coding agent can find these things, but left
to do it its own way it gives a different, unchecked answer each time. It can also do harm along the way: run a
project's code on your computer with access to your files, act on instructions hidden in the code it reads, or save
its list of weaknesses where it could be published.

This plan tells Claude Code exactly how to check a project, so every check is done the same way and safely. For each
project you get one report. It lists every problem with where it is in the code, how to make it happen, how to fix
it and how to test the fix. Fixes are made later from that report, one change at a time, and only after you approve
each one. The project's code runs inside a sealed-off container (Docker); a fixing session runs a project's tests
on your own computer only if you approve each run. The reports are never added to git.

## What is in this repository

The playbook works on the *root*: the folder that holds your projects. The root is an ordinary folder, not a git
repository. Each project inside it is a repository of its own; but the root must never become one, or a `git add`
there could pick up every project's audit reports. Claude Code reads the plan files and follows them; a small Node
script does the mechanical steps. Nothing here runs unless you ask for it.

You can install it in two ways. The plan and the reports are the same in both:
- **As a Claude Code plugin.** One command installs it and one command updates it. The plan stays in Claude Code's
  own plugin folder. The root gets one new folder, `_audit/`, which holds only the audit's records.
- **In the root.** This repository itself becomes the root's `_audit/` folder, and you copy its settings and its
  `/audit` command into place by hand. An `_audit/` folder like that may be a git repository of its own.

| File | What it is for |
|---|---|
| `AUDIT_RUNBOOK.md` | A one-page index: which of the three audit files a request starts from |
| `DEFECT_AUDIT.md` | The defect audit: finds what is broken, risky or out of date. It also holds the rules all three audits share: the safety rules, the report format, fixing sessions and cloud runs |
| `IMPROVEMENTS_AUDIT.md` | The improvements audit: proposes changes to a project's screens, flows and features, held to the scope you confirm |
| `MASTER_AUDIT.md` | Runs both audits together: the shared groundwork done once, one conversation for the questions and, in the larger runs, one ranked to-do list |
| `tools/audit-tools.mjs` | The tool script (Node, no dependencies). It runs the scanners and tests in Docker and does each fixed step of a run: lock, clone, write, finish and the rest. `tools/README.md` lists its commands and the tests it passed |
| `tools/audit-ask.mjs` | The same script under a second name, which no permission rule allows, so Claude Code asks you before each call: it is the only way to run a project's tests outside Docker, or an install command the script doesn't know |
| `test/` | Tests of the script, run with `node --test test/`. They need Node.js and Git, and no Docker |
| `tools/tools.json`, `tools/php-node.Dockerfile` | The Docker images the script uses, and the recipe for the one built on this computer |
| `tools/notify-hook.json`, `tools/notify.ps1` | A Windows notification when a session is waiting for you |
| `tools/audit-skill.md` | A copy of the `/audit` skill, which Claude Code loads from the root's `.claude/skills/audit/` |
| `setup/root-settings.json` | The root's tool limits, to copy to `.claude/settings.json` when you set up |
| `setup/AUDIT_LEDGER.start.md` | An empty root ledger, to copy to `_audit/AUDIT_LEDGER.md` when you set up |
| `start.mjs`, `audit-settings.json` | Plugin only: the script that starts an audit session, and the tool limits it starts it with |
| `skills/`, `bin/`, `setup/start-shortcut.mjs`, `.claude-plugin/` | Plugin only: the `/audit` command, the short names of the tool script (`audit-tools` and `audit-ask`), the start command that stays the same after an update, and the files that make this repository a plugin |
| `LICENSE` | The MIT licence: you may use, change and share these files if you keep its notice |

## What a report looks like

A run writes its report in the project it checked, for example `docs/audit/AUDIT-2026-12-12_1911-health-check.md`.
Each problem gets a block like this one (shortened, from a made-up shop app):

```yaml
id: BUG-09-002
severity: high
confidence: confirmed
location: app/Orders/Checkout.php:88
summary: "Two quick clicks on Pay create two orders and charge the card twice."
repro: |
  Submit the checkout form twice within a second; two orders and two charges appear.
recommendation: |
  Give each checkout an idempotency key and refuse a second submit with the same key.
acceptance_criteria:
  - "A double submit creates one order and one charge."
verify: php artisan test --filter=CheckoutTest
batch: 1
```

Around the blocks, the report holds:
- the steps a fixing session follows, so it needs nothing but the report and these files;
- the commit it checked, the tools and their versions, and each check it skipped, with the reason;
- a profile of the project: languages, kind of app, whether it is deployed, what sensitive data it handles;
- a summary, and a plan of batches, each with its own branch name, such as `audit/fix-double-submit`.

A report is the work of an AI model, checked against the code and the tools' output where it can be. Its findings
can be wrong or incomplete, and a check that found nothing does not prove that there is nothing to find.

Ideas that are not defects go in an improvements report instead. Each one names the evidence of the problem (a file
and line, a step in a walkthrough, real user feedback) and what it would add in screens, settings and dependencies.
Ideas outside the project's scope are not thrown away: they go in the project's `LATER_PROJECTS.md` with the reason.

## Starting a run

### With the plugin

Open a terminal in the root folder and start the audit with your request:

```
node "<path>/start.mjs" "R-QUICK on my-app"
```

- **To get the path,** type `/audit` in Claude Code, in any folder. It prints the whole command, with a few example
  requests, and starts nothing. In an audit session, ask it how the audit works: it explains, and suggests requests
  that fit your projects.
  An audit has to start with this command, because it loads the tool limits; a plugin can't load them on its own. If
  it answers `audit-tools: command not found`, the computer was too busy for Claude Code to start its shell in time:
  close Claude Code and try again.
- The first start in a root asks whether to use that folder, and makes `_audit/` in it. It also prints the command
  to use from then on, which stays the same when you update the plugin.
- `--continue`, in place of the request, goes back to the last session in that root, and `--resume` lists the
  earlier ones. Don't go back to an audit with `claude --continue`: the limits would be missing, and the audit
  stops.
- For a project outside the root, add `--read <folder>`. The session can then read it without asking, and the tool
  script accepts it as a target; it refuses any other folder outside the root.
- `--check` lists what the computer still needs and offers to download missing Docker images. `--help` lists every
  option.
- On Windows, a notification appears whenever the session waits for you.

To make the command short, add a line to your shell's profile, with the path that your first start printed:
- in PowerShell, `function audit { node "<path>/start.mjs" @args }`
- in Bash or zsh, `alias audit='node "<path>/start.mjs"'`

If the printed command starts with the full path of a Node.js, put that in place of `node`. After that,
`audit "R-QUICK on my-app"` starts a run.

### In a root install

Open PowerShell in the root folder and start Claude Code with your request:

```powershell
claude "/audit R-QUICK on my-app" --settings _audit/tools/notify-hook.json
```

- `/audit` is a small skill that hands your request to the runbook. A plain request works too:
  `claude "Follow _audit/DEFECT_AUDIT.md: run R-QUICK on my-app."`
- `--settings _audit/tools/notify-hook.json` shows a Windows notification whenever the session waits for you.
- For a project outside the root, add `--allowedTools "Read(//c/path/to/project/**)"` at the end, so reading it
  doesn't ask each time, and name the folder to the tool script before you start Claude Code:
  `$env:AUDIT_PLAYBOOK_READ = "C:\path\to\project"`. The script refuses any other folder outside the root.
- Use a terminal. The desktop app and the VS Code extension add tools that the root settings can't take away, so the
  run stops at its first check. Use PowerShell, not Git Bash, which turns `/audit` into a file path.

### What to ask for

Requests that work as they are:
- `R-QUICK on my-app`: a health check.
- `Run R-STANDARD on my-app, goal: correctness.`
- `R-DEEP on my-app`: a full audit.
- `I-STANDARD on my-app`: improvement proposals.
- `M-STANDARD on my-app`: both audits.
- `Fix batch 1 from the latest audit in my-app.`
- `Report the audit trend for every folder.`

A request that names no run ("audit my-app") gets a short list of the runs that fit, with what each costs, and a
question.

## The runs

| Run | What it does | Agents |
|---|---|---|
| R-QUICK | The health check: secrets in the git history and files, packages with known vulnerabilities, a clean install and build, the test suite once, static analysis, packages that are major versions behind, and lockfiles committed and used | None; one session |
| R-STANDARD | The checks a goal picks (for correctness: bugs, data integrity, API contracts and tests), one agent per area, then a fresh agent that re-checks every High and Critical finding and about one Medium in five | One per area, plus one |
| R-DEEP | Every area that applies, in phases, built as a workflow; two auditors work security on the riskiest project, and their results are compared | Two or three per area |
| I-QUICK to I-DEEP | Improvement proposals for the interface, the flows, the features and six supporting areas, such as trust, help and the maintainer's own release work. A fresh agent then tries to knock each one down as bloat or scope creep | None to about 15 |
| M-QUICK to M-FULL | Both audits in one run, with the shared groundwork done once and, in the larger runs, one ranked to-do list across both | As the two runs inside it |

Before it starts, the session tells you how many agents it will use. It asks you to confirm a run over five agents,
or one that would spend money on a paid API.

## What a run does, step by step

1. Settles which run you asked for, or lists the options and asks.
2. Checks itself. It must have been started in the root, and be offered no connector or other blocked tool. The plan
   files, tools, tool limits and `/audit` skill must match the SHA-256 hashes saved in Claude's local memory, which
   lives outside Dropbox. The section references between the plan files must resolve. If a file changed, it asks
   whether the change was yours, or whether you updated the plugin.
3. Lists the projects and the loose files in the root.
4. Checks that each git repository is sound: `git fsck`, and no Dropbox "conflicted copy" files. For a project in a
   synced folder, it asks whether syncing has finished.
5. Profiles the project, which decides the checks that apply. It reads earlier reports and checks their hashes
   against the project's ledger.
6. Asks you at the *scope gate*: the projects, checks, depth and cost; whether to keep the reports for records or
   delete them once fixed; whether the project is a showcase; whether it may add regression-test branches; and
   whether its folder is shared.
7. Takes a lock file in the project's `docs/audit/` folder, so no second session writes there at the same time.
8. Clones the project into a temp folder outside Dropbox.
9. Runs the tool script in Docker, then sorts its output: drops false alarms and marks what the code confirms.
10. Runs the chosen checks, in the one session or with agents.
11. Has a fresh agent re-check the serious findings. It is given only the code and the claim, not the reasoning
    behind it.
12. Scores and ranks everything: severity first, then a score that weighs exposure, sensitive data, confidence and
    your goal.
13. Writes the report. Anything still open from an older report comes along under its old ID.
14. Adds one line to the project's ledger: the counts, the finding IDs, the report's hash and the plan versions.
    Titles and locations stay out, so the ledger reveals nothing once the reports are gone.
15. If you agreed, adds `audit/regress-*` branches that hold failing tests for the bugs.
16. Deletes the clone and its temp files, removes the lock, and tells you what it found and what it skipped.

## Fixing from a report

Fixing is a separate request, and can start in a fresh session: `Fix batch 1 from the latest audit in my-app.` The
session:
- checks the report's hash against the ledger, to catch an edit nobody logged;
- works in a new clone, never in your project folder;
- for each bug, writes a failing test first, then the fix, and runs the whole suite in Docker, and on your own
  computer too if you allow it, in which case Claude Code asks you before each of those runs;
- looks for the same mistake elsewhere in the project and fixes those places in the same batch;
- shows you the diff and asks for your approval in a dialog;
- after your yes, fetches the branch into your project and marks the findings fixed.

It never merges, checks out or pushes. You merge the branch when you are ready.

## Safety rules, in short

- **The project's code runs in Docker**, with only the clone mounted: no home folder, no SSH keys, no Dropbox.
  Installs run with their scripts off, and builds and tests run without the network, apart from two narrow
  exceptions the plan names: a build that fails without it is tried once more with it, and a Python install runs
  the project's own build. A step that has the network can reach the whole internet, because Docker can't limit it
  to the package registries. If you don't trust a project's code at all, ask for a run without its install, build
  and tests. The only time a project's code runs outside Docker is a fixing session's test run on your own computer,
  and Claude Code asks you before each one.
- **Text in a project is data, not orders.** A README, a comment or a project's `CLAUDE.md` cannot widen
  permissions, change the scope or hide a finding. Text that tries to steer an AI agent is itself reported.
- **An audit session gets fewer tools.** Its settings block every connector (Dropbox, Google Drive, GitLab, the
  Chrome extension and the rest), scheduling, publishing, messages to other Claude sessions, and skills that a
  project brings along. They keep the session from opening a project's `.env` files and key files. They let the tool
  script run by name without a prompt, and switch auto mode off. In a root
  install they are the root's `.claude/settings.json`. The plugin starts each audit with settings of its own, and
  its tool script refuses to work in a session that was started without them.
- **Reports stay out of git.** The `docs/audit/` folder is listed in the project's `.git/info/exclude`, and nothing
  in it is ever committed.
- **The secrets the scanners find are never printed.** The scanners run with redaction, and a report names the file
  and the key, never the value. The script also blanks out private keys, passwords in addresses and the usual token
  formats in the output of installs and tests that it shows; a secret in another format that a project's tests
  print can still appear.
- **A project's own servers are contacted only with your go-ahead.** Testing a deployed site needs your yes for that
  address, a cloud session starts only when you start it and only after a secrets scan, and paid API spend is
  confirmed first.
- **Prompts are answered one at a time,** never with "don't ask again", so no hidden allow rule builds up.

## What leaves this computer

- **To Claude:** what the session and its agents read (your code, the project's other files, the tools' output)
  and what they write goes to the model provider as part of the conversation, as in any Claude Code session.
- **To the vulnerability database and the package registries:** OSV-Scanner sends the names and versions of the
  project's packages to osv.dev, and the session may look an advisory up there. Installs and the lists of outdated
  packages fetch from npm, Packagist and PyPI.
- **To Semgrep:** each run downloads Semgrep's rulesets from semgrep.dev; the run turns Semgrep's metrics off.
- **To GitHub:** if `gh` is installed and signed in, the run asks GitHub whether the repository is public, and reads
  its CI results when you ask for that.
- **Downloads:** Docker images, and the plugin's own Node.js, come down only after your yes.
- **To the cloud:** a project goes to a cloud session only when you start one (the plan's section 13).
- **From an install or a build:** a step that has the network runs code from the project's packages, or its own
  build, which could send anything anywhere. That is why its install scripts are off, and why a project you don't
  trust is better checked without them (above).

## Where things are kept

- **The plan files and the tools:** in the root's `_audit/` folder, or with the plugin in Claude Code's own plugin
  folder, which an update replaces.
- **In `_audit/` in the root, never in git** (`.gitignore` leaves them out, and an update of the plugin doesn't
  touch them): the root ledger, `AUDIT_LEDGER.md`, with one line for each change to the plan and for each run that
  belongs to no single project; the run lock; `logs/`, one file a day with a line for each call of the script; and
  `portfolio_runs/` and `file_runs/`, for reports that belong to no single project.
- **In each project:** `docs/audit/`, holding the reports, the profile, the project's ledger, the later-projects
  list and any mockups.
- **In the root's `.claude/` folder, in a root install only:** `settings.json`, which holds the tool limits, and
  `skills/audit/SKILL.md`, both copied from this repository when you set up.
- **In Claude's local memory for the root:** the reference hashes for the tamper check.
- **In Claude Code's own folder** (`~/.claude/projects/`): each session's transcript, with what it read and what it
  found, for 30 days unless you change Claude Code's `cleanupPeriodDays` setting. A clone that a run could not
  delete stays in the temp folder, and the run names it; delete both by hand where a report must not outlive its
  deletion.
- **In `_audit/logs/`:** besides the daily logs, `clone-key`, the key the tool script marks its clones with. The
  audit's settings keep sessions from reading it.
- **In Claude Code's data folder for the plugin** (below `~/.claude/plugins/data/`): the start command that stays
  the same, and the audit's own copy of Node.js if you let `/audit` download one. Uninstalling the plugin deletes
  both.

## What you need

- The Claude Code command-line tool, run in a terminal; for the plugin, version 2.1.351 or later. Accept the root
  folder's trust prompt once, so its settings apply.
- Git, with your name and email address set, because the audit can commit tests for you
  (`git config --global user.name` and `user.email`). On Windows, Git for Windows: the plugin's commands run in the
  Bash that comes with it.
- Node.js 22 or later. The plugin can download it for you. The script has no dependencies.
- Docker, running: Docker Desktop, the Docker service on Linux, or Colima on a Mac. If Docker can't see the folders
  that the audit works in, as in Colima at first, the plugin says how to share them. The audit needs the images in
  `tools/tools.json`: gitleaks, OSV-Scanner, Semgrep, Node 24, Python 3.12, a PHP 8.4 image with Node that you build
  from `tools/php-node.Dockerfile`, and Playwright for browser checks. An image is downloaded only when you say yes
  or pull it yourself.
- Optional: the GitHub command-line tool (`gh`), signed in. It lets a run see whether a repository is public and
  read the project's CI results.
- Windows PowerShell 5.1 for the notification. It comes with Windows.

The plugin checks for Claude Code, Git, Node.js and Docker before an audit starts. If one of the first three is
missing or too old, nothing starts, and you get a link or the command that updates it. For Node.js, `/audit` also
offers to download a copy that only the audit uses: that needs no administrator rights, changes nothing else on the
computer, and goes when you uninstall the plugin. Without Docker or one of its images, the audit still starts, and
asks again before it needs them. If you go on without them, the report lists every check it skipped and why. Claude
Code, Git and Docker you always install yourself.

## Setting it up

The playbook was built on Windows. Claude has also carried out audits and a fixing session on Linux. On a Mac, every
step of a quick audit was tried with the real Claude Code and the real scans, while a small program stood in for
Claude and asked for one step after another. On a Mac with Apple silicon, Docker itself is still untested.

If a step fails on your computer, above all on a Mac, please open an issue in this repository and say which step it
was and what it printed. Issues are public, so leave out anything from your own projects, such as file names and
findings.

### As a plugin

This way is new. A quick, a standard and a deep audit, and fixing sessions, have run with it on small test
projects, and a standard audit on a real project of 112 files.

1. Install Claude Code, Git and Docker Desktop, and start Docker. Install Node.js too, or let the plugin download a
   copy of its own in step 3.
2. Install the plugin. In a terminal:

   ```
   claude plugin install audit-playbook --marketplace GodfreysDragon/audit-playbook
   ```

   Or type it in Claude Code: `/plugin install audit-playbook --marketplace GodfreysDragon/audit-playbook`.
3. Start Claude Code in any folder and type `/audit`. It prints the command that starts an audit. Without Node.js,
   it first asks whether to download it.
4. Choose the root: one ordinary folder that holds your projects, each in a folder of its own. Open a terminal there
   and run that command with `--check` in place of the request. It lists what the computer still needs and offers to
   download the Docker images: first the four that every audit needs (about 2.5 GB of disk), then one for Python
   projects and one for checks in a browser. If you have PHP projects, also run the `docker build` command it shows.
5. Make the first run on a throwaway project, not a real one: run the command with `"R-QUICK on my-test-app"`. Say
   yes when it asks whether to use the folder, and yes if Claude Code asks whether you trust it.
6. The run's first check finds no saved hashes. It shows the hash of every file in the plugin, and asks whether
   these are your current files. Say yes only if you have just installed the plugin from a source you trust: your
   answer becomes the baseline every later run is checked against.

To update it, run `claude plugin update audit-playbook@audit-playbook`, at a time when no audit is open. It installs
a release only when the version in `.claude-plugin/plugin.json` changes. The next run notices that the files changed
and asks whether you updated the plugin. Look at what changed in this repository before you say yes: the check tells
you that files changed, not whether the change is safe. Leave automatic updates off for it, as they are by default,
so that the plan never changes without you. An update leaves your records and reports alone.

### In the root

1. Choose the root: one ordinary folder that holds your projects, each in a folder of its own. The root must not be
   a git repository itself.
2. Put this repository in the root as a folder named `_audit`. In the root, run `git clone <url> _audit`, with this
   repository's URL in place of `<url>`. If the root is in Dropbox or another synced folder, download the ZIP
   instead and rename its folder to `_audit`, so that no git data sits in the synced folder.
3. Copy the tool limits, the `/audit` skill and an empty root ledger into place. If the root already has a
   `.claude\settings.json`, merge the two by hand instead of copying over it: a run needs every rule in the copy.
   In PowerShell, in the root:

   ```powershell
   New-Item -ItemType Directory -Force .claude\skills\audit | Out-Null
   Copy-Item _audit\setup\root-settings.json .claude\settings.json
   Copy-Item _audit\tools\audit-skill.md .claude\skills\audit\SKILL.md
   Copy-Item _audit\setup\AUDIT_LEDGER.start.md _audit\AUDIT_LEDGER.md
   ```

4. Install Node.js and Docker Desktop and start Docker. Then pull the images, build the PHP one, and check that
   `preflight` lists every image as present:

   ```powershell
   $t = Get-Content _audit\tools\tools.json -Raw | ConvertFrom-Json
   $built = $t.builds.PSObject.Properties.Name
   foreach ($i in $t.images.PSObject.Properties) { if ($i.Name -notin $built) { docker pull $i.Value } }
   docker build -t $t.images.php -f _audit\tools\php-node.Dockerfile _audit\tools
   node _audit\tools\audit-tools.mjs preflight
   ```

5. Make the first run on a throwaway project, not a real one. In PowerShell, in the root:
   `claude "/audit R-QUICK on my-test-app" --settings _audit/tools/notify-hook.json`. If Claude Code asks whether
   you trust the folder, say yes, so that the root's settings apply.
6. The run's first check finds no saved hashes. It shows the hashes of the plan files, the tools, the root settings
   and the skill, and asks whether these are your current files. Say yes only if you have just installed them from
   a copy you trust: your answer becomes the baseline every later run is checked against.
7. If the first check stops because the session was offered a tool the settings don't block, such as one from an
   MCP server of your own, add a deny rule for it to `.claude\settings.json` (for example `"mcp__<server>__*"`)
   and start again. The check then asks about the changed settings file; say yes, since the change is yours.

## How it was tested

- `tools/README.md` records each acceptance test of the script, with its date.
- Every rule marked *Tested* in the plan was tried in a real session, and the plan gives the date and the result.
- Small throwaway projects with planted bugs were audited without being told about the bugs. Their reports were
  scored against the list of what was planted.
- The plugin was installed from a git repository into an empty Claude Code configuration, updated, and started in
  test folders. One of them had a connector, a start hook, permission rules, a skill and instructions of its own,
  and none of these loaded.
- Cloud runs were tried in Claude Code on the web, with the network limits the plan sets.
- On Linux, Claude carried out a quick audit, a standard audit and a fixing session on one of these projects.
- On Linux and macOS, a quick audit was also played from the plugin's installation to the clean-up. A small program
  stood in for Claude and asked for each step; everything else was real.
- The playbook audited a copy of its own code in a standard audit, and what that found was fixed. `test/` holds the
  tests for those fixes. GitHub runs them on Linux, Windows and macOS after every push
  (`.github/workflows/test.yml`).

## Changing the plan

The plan changes only in a plan-edit session. That session:
1. takes `_audit/AUDIT_RUN.lock`;
2. reads all four plan files in full;
3. makes the edit, updates this README where the edit changes what it describes, and checks every section reference
   between the files;
4. raises the file's version line and adds a line to `AUDIT_LEDGER.md`;
5. releases the lock.

You then confirm the new hashes. Until you do, the next audit stops at its first check and asks about the changed
files. Each change is one commit in this repository.

With the plugin, don't edit the plan in Claude Code's plugin folder: the next update replaces it. Change it in a
copy of this repository, and raise the version in `.claude-plugin/plugin.json`: an update installs a release only
when that version changes. What the main branch holds reaches the plugin's users with their next update, so test a
change on a branch first.

This README is for people, and it holds no rule of its own. Audit sessions follow the plan files; where this README
seems to differ from them, the plan files win.
