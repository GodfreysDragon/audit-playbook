# audit-tools

The audit's script (`DEFECT_AUDIT.md` section 4.3). It does two things: the **TOOLS run**, the quick-tier mechanical
checks on one throwaway clone, and the **fixed commands** that carry out the mechanical steps of a run and of a
fixing session. Every call also adds a line to the **run log**.

## Fixed commands
Called from the root as `node _audit/tools/audit-tools.mjs <command> …` (or `audit-tools.cmd …`), with every name
and path written out. The root settings allow such a call without a prompt once the root is marked as trusted; a
call inside a loop, with a variable or with a nested command still asks (`DEFECT_AUDIT.md` 12.1). In a plugin
install the same commands are called as `audit-tools <command> …`, in the Bash tool (In a plugin install, below).

**The asking entry.** `audit-ask.mjs`, beside the script, only imports it; the script reads the name it was started
under. No rule allows that name, so Claude Code asks the user before each call (`audit-ask` in a plugin install).
Through it, and only through it, run `test-clone --host` without `--check`, and a TOOLS run or `test-clone` whose
`--install` the script does not know (below). Every other command, and a call that needs no asking, it refuses with
exit 2; the plain entry refuses those two with exit 2 and names the asking one. This holds outside a session too,
as when the script is run by hand.

**Known installs.** An `--install` runs unasked when it is made of these parts, joined by `&&`, in plain words with
no quotes, variables, pipes, redirections or `;`: `npm ci`, `npm install` or `npm i` with npm's harmless options
and package names, each with an optional version or range (no URL, path, git address or alias); `composer install`,
or `composer require` with `--dev` and `vendor/package[:version]` names; `python -m venv <folder>` (or `python3`);
and `pip install` (also as `<folder>/bin/pip`, or `python -m pip`) with package names, each with an optional `==`
or `~=` version, `-r <file>` inside the clone, `-e .` or `.`. The script adds `--ignore-scripts` to npm's and
`--no-interaction --no-scripts --no-plugins` to Composer's where they are missing. pip has no such option: a
package that comes as source runs its build.

| Command | What it does | Writes |
|---|---|---|
| `help` (or `--help`, `-h`) | Prints the command list at the top of the script, with each command's options, read from the script itself | Nothing, not even a run-log line |
| `preflight` | Says whether Docker is running, not running or not found, and whether each image in `tools.json` is present. For a missing one it says what it is for, about how much disk it takes and the command that gets it. It also says whether Docker can see the temp folders that the audit works in, and how to share one that it can't (What Docker can see, below), and lists each left-over container and temp folder (below). On Linux, when the engine is not running and `dockerd` is on the path, as in a Claude Code cloud VM, it names the command that starts it (`DEFECT_AUDIT.md` 13.2) | Nothing |
| `session` | In a plugin install: prints `SESSION OK`, the root, the records folder, the plan folder, the plan files' versions, the plan folder as the tamper check writes it with the field number its `cut` takes (`DEFECT_AUDIT.md` 12.4), and a folder to use where the session's instructions name no scratchpad, when the audit's launcher started the session and its working folder is the root; otherwise says what is wrong and how to start, and exits 1. In a root install it names the settings file that holds the tool limits | Nothing |
| `discover` | Lists the root's immediate folders, with the `.git` and manifests each holds, its links, with the real path each leads to, and its loose files. Says whether the root, and the folder each link leads to, lies in a synced folder: below a folder that Dropbox (its `info.json`), OneDrive (its environment variables) or iCloud Drive registers on this machine, links followed, or on a path that holds a folder named for such a service (`…Dropbox…`, `My Drive`, `Google Drive`, `OneDrive…`, `iCloud Drive`). A Google Drive mirror folder with a name of its own, or another sync service, is not seen, and the output says so | Nothing |
| `integrity <target>` | Part 1 of the section 3.1 check first: says whether the target's real path lies in a synced folder, found as `discover` finds it, and what follows: the user is asked whether the sync app shows it as up to date, or "not a synced folder" is recorded and nothing is asked. A target reached through a link is shown with its real path. Then `git fsck --full`, `git --no-optional-locks status`, every ref resolves, and no "conflicted copy" file anywhere in the folder, `.git` included. A last line, "part 2, settings:", names each setting in the repository's own `.git/config` (or a work tree's) that names a program git would start (Programs named by a project, below): no failure, but the session tells the user | Nothing |
| `facts <target>` | Commit, branches, remotes (a credential in an address is hidden), tags, stashes, unpushed and uncommitted work, documentation folders, whether Git has a name and email address for commits there (not which; if not, with the commands that set them), and whether the repository is public: for a GitHub remote, asked of GitHub with `gh` in a command that only reads | Nothing |
| `audit-files <target> --docs <folder>` | The size and SHA-256 of each file in `<docs>/audit/`, and the time. For a git target, it also says of each `fixed` or `done` entry in the result files whether its `resolved_in` commit is on the checked-out branch, which branches hold it if not, or that the repository lacks it (`git merge-base --is-ancestor`, `git branch --contains`) | Nothing |
| `lock <target> --docs <folder> --run "<name>" --session "<id>"` | Adds the `<docs>/audit/` entry to `.git/info/exclude` if the folder isn't ignored, confirms nothing in it is tracked, then creates `AUDIT_RUN.lock`. `--session` starts with the session's own ID, of 8 characters or more, with any describing words after it | The exclude entry and the lock |
| `clone <target> --to <dir>` | `git clone --local --no-hardlinks` into `<dir>`, which must not exist, must be outside the root and any synced folder, links followed (a system temp folder that lies inside the root, as when the root is a home folder, is allowed), and must hold no folder named `agents`, `commands`, `skills` or `hooks` in its path, in any letter case (for a path in the system temp folder, the part below that folder is looked at): Claude Code asks the user before every file write below a folder with one of those names; a non-git target is copied, each link as it is, not the file it leads to. The clone holds an empty `.audit-scratch/` folder, ignored by git there through the clone's own `.git/info/exclude`, for a fixing session's scratch files; a target whose own `.audit-scratch` is a link or a file gets no clone. The clone is marked as the script's own (Marks, below). Its own git settings get the name and email address that Git uses in the target, which may be the target's own or come from a user setting for that folder: Git would use neither in the clone, so a commit would reach the target under another name | The clone |
| `finish <target> --docs <folder> --session "<id>" [--remove <path>]…` | Deletes each `<path>` that is a clone, a copy or tool output this script made, with a valid mark (Marks, below), outside the root and every synced folder, or a file or folder inside the scratchpad of the session that asks: a folder named `scratchpad` below the system temp folder, held by a folder named with the ID that `--session` starts with. An app still served from a clone at that path, or up to two folders below it, is stopped first. Then removes each left-over container (below), with the temp folder it worked in where the script that started it has ended, and each left-over temp folder, and the lock if the ID that `--session` starts with is the same, whole, as the one in it | Deletes those, the left-over containers and temp folders, and the lock |
| `note "<text>" [--target <target>]` | Adds a line to the run log for what the script can't see: a prompt the user refused, a file tool that timed out, a step retried or skipped, a run stopped early. Up to 1,000 characters; a longer note is cut, and the script says so | The log line |
| `write <target> --docs <folder> --session "<id>"` with `--as <name> --from <file> [--replaces <sha256>]`, or `--delete <name> --replaces <sha256>`, or `--ledger-line "<line>"` | Under the session's lock: copies `<file>`, a draft that must lie in a session's scratchpad (links followed), to `<name>` in the audit folder (`AUDIT-<date>_<time>-….md`, `PROFILE.md`, `LATER_PROJECTS.md`, `mockups/<file>`; for `_audit`, `portfolio_runs/AUDIT-….md` or `file_runs/AUDIT-….md`); or deletes a result file or a mockup; or appends one line to `AUDIT_LEDGER.md` there, which must start `- YYYY-MM-DD HH:MM · ` with a time within a day of now that is not still to come, and starts a project's ledger if it has none. It ends by printing the time, which the next ledger line starts with. A file in place is replaced or deleted only when `--replaces` gives its present SHA-256, or 8 or more of its first characters; a draft that is empty, over 8 MB, or not text where text is expected is refused | That file, or that ledger line |
| `git <clone or target> <git command> [arguments]` | Starts git directly, with no shell. In a clone the script made: `status`, `log`, `diff`, `show`, `branch`, `rev-parse`, `rev-list`, `ls-files`, `ls-tree`, `cat-file`, `merge-base`, `for-each-ref`, `describe`, `check-ignore`, `name-rev`, `shortlog`, `stash`, `remote`, `grep`, `tag`, `count-objects`, `fsck`, `switch`, `checkout`, `add`, `commit`, `merge`, `rebase`, `restore`, `reset`, `rm`, `mv`, `cherry-pick`, `revert` and `fetch`. On a target: the first twenty-one, with `--no-optional-locks`, `branch` only to list, `stash` only to list or show. `tag` only lists, in a clone as well: with no argument, or with `-l`, `--list`, `-n`, `--contains`, `--no-contains`, `--merged`, `--no-merged` or `--points-at`, and beside them only `-i`, `--sort`, `--format`, `--column`, `--omit-empty` and `--color`. Every call sets `core.hooksPath` to a folder that does not exist, `core.fsmonitor` off, the editor to `true`, the pager to `cat`, signing off and every transport but local files off, switches off each program the repository's own settings name (Programs named by a project, below), adds `--no-ext-diff --no-textconv` to `diff`, `log`, `show` and `stash show` and `--no-textconv` to `grep`, and drops the `GIT_…` variables it was started with. It refuses: `--exec`, `--output`, `--ext-diff`, `--textconv`, `--no-index`, `--upload-pack`, `--receive-pack`, `--template`, `--pathspec-from-file`, `--recurse-submodules`, `--gpg-sign` and `--strategy` in any spelling git accepts, `--file` for `commit`, `merge` and `grep`, `--open-files-in-pager`, `-O` and `-f` for `grep`, `rebase -x` and `-i`, `-s` for `merge` and `rebase`, `-S` where it signs, an argument that is an absolute path or holds `..` as a folder (the text after `-m` and a `grep` pattern excepted, though a pattern that arrives as a drive path is refused: Git Bash turns one that starts with `/` into a path, so it is written `[/]api`), `fetch` from anything but `origin`, and `remote` beyond `-v` and `get-url`. In a clone it first reads `.git/config` and runs nothing if that holds anything but the `core` keys a clone starts with, `remote "origin"` pointing at the target it was cloned from, `branch` tracking and `user.name` and `user.email` | In a clone, what the git command writes there. On a target, nothing |
| `scratch-run <scratchpad folder> --run "<command>" [--image <key>] [--read <file>]…` | Runs the command with `sh -c` in a container that has no network and one folder it can write: the folder named, mounted as `/work`, which must be a session's scratchpad (a folder named `scratchpad` below the system temp folder, outside any synced folder) or a folder inside one, links followed before the check. `--image` is `node` (the default), `python` or `php`, the keys in `tools.json`; the image is never pulled. Each `--read` file is mounted read-only as `/in/<its name>`, and must lie in `_audit/`, in the plan folder of a plugin install, or in a project's audit folder (a folder named `audit` that holds `AUDIT_LEDGER.md` or `AUDIT_RUN.lock`), or be a workflow's or background task's output as Claude Code keeps it: a file named `<id>.output` in a folder named `tasks`, below Claude Code's own folder in the system temp folder (Temp folders, below); or lie elsewhere in the same scratchpad as the folder named, such as an agent's hand-over file in `results/`. The command has the time limit of a step without the network (`tools.json`, 30 minutes). Prints the last 200 lines of its output and its exit status, and, when the command failed because `git` was not found (the images hold none), a line naming this script's `git` command; the run log's line holds the session's ID and the first 100 characters of the command | What the command writes, in that folder |
| `test-clone <clone> [--install "<command>"] [--test "<command>" [--test-image <image>]] [--minutes <n>] [--host [--check]]` | For a fixing session: part 4 of the TOOLS run (install, build, tests) on a copy of the clone as it stands, uncommitted changes included, without the freshness lists, and with the copy's line endings as the run gives them (below). The options are the TOOLS run's, and `--test-image` also takes a key in `tools.json`; an image that is not on this machine is refused, exit 2, before anything starts. `--minutes <n>` (1 to 600) is the most the whole call may take: each step gets what is left of it, up to its own limit, and one that would get under 15 seconds is not run; a step stopped there is not run a second time, is reported as "stopped (it reached the --minutes <n> limit)", and its suite's later steps are skipped. Prints each step's result, and the last 200 lines of the output of the tests and of any step that failed. The clone must be one `clone` made. `--host` runs the same steps on this computer instead of in containers, for a fixing session the user has allowed it (`DEFECT_AUDIT.md` section 10), and only through the asking entry (above): in the work copy, through the host's own shell, with only the variables a toolchain needs (`PATH`, the system and user folders, `TEMP` and the like) and none of the session's own. The steps have the network and run as the user. On Windows a step written for a POSIX shell (a setup recipe, Python's install and tests) is skipped with that reason. A step past its limit is stopped with every process it started; once a step has ended, a process it started attached ends with it, and one it started detached is named only by the temporary folder it holds. The copy keeps the checkout's line endings, which is what the project meets on this computer. `--test-image` is refused with `--host`, and the TOOLS run has no such option. `--host --check` runs none of the steps, and nothing of the project's: it names each program they would start (the first word of each command, past any `NAME=value`, and Node for npm, PHP for Composer), where the PATH the steps get finds it, and the first line of its own `--version` holding a version, beside the version the project asks for in `package.json` (`engines.node`, `engines.npm`), `composer.json` (`require.php`) or `pyproject.toml` (`requires-python`) in the step's folder, judged met or not met where the requirement is in a common form (comparisons, `^`, `~`, `~=`, wildcards, and alternatives with `\|\|`), and named as not judged otherwise. A first word that is a path is named and neither looked for nor run, and the steps Windows would skip are named. It exits 1 when a program is missing or its `--version` fails, a version is not met, or no test step would run, and 0 otherwise; `--check` without `--host` is refused, exit 2 | Nothing: its work copy and output go with its temporary folder |
| `merge-check <clone> --branch <branch>` | For a fixing session: a trial merge (`git merge-tree`, git 2.38 or later) of the batch branch with every other branch named `audit/fix-…` or `improve/…` in the clone, its own or the target's as cloned, that the batch branch is not already built on. Names the files in conflict | Nothing: no file changes and no branch moves |
| `record <target> --docs <folder> --file <name> --session "<id>" --what "<text>" [--ids "<ID>,…" --status <status> [--commit <sha>] [--note "<text>"]] [--depends "<batch>=<batch>,…"] [--close yes]` | For a fixing session, under its lock: in the result file `<name>`, sets `status` in the YAML block of each ID, `resolved_in` to `--commit`, and adds `--note` to `notes`, whether one quoted line or a block; with `--depends`, adds the batches after the `=` to the "Depends on" cell of the batch before it, in the remediation plan's table; with `--close yes`, marks the header of a kept file "Closed, kept for records" with the date, once every entry is closed; then appends the `update` line to `AUDIT_LEDGER.md` beside it, with what `--what` says, the IDs closed, the file's SHA-256 (or "deleted" when the file is gone and the ledger names it) and each plan file's version and hash. With none of `--ids`, `--depends` and `--close` it only appends the line. Every check comes before the first write | Those lines, that cell and the header of the result file, and the ledger line |
| `relock <clone> [--recipe <name>] [--packages "<name>,…"] [--file <path>] [--extra <name>]` | For a fixing session whose batch changes what the project depends on: runs a `relocks` recipe from `tools.json` on a copy of the clone, with the network on and install scripts off, and copies back only the files the recipe names, where they changed. Prints the last 200 lines of the recipe's output and each file it wrote | Those lock files in the clone; its copy goes with its temporary folder |
| `serve <clone> [--start "<command>" --port <n> --image <image>] [--setup "<command>"] [--install "<command>"] [--env NAME=value,…]` | For a check that needs the running app: installs and builds a copy of the clone as the TOOLS run does, runs the setup command with no network, then starts the app in one container and a headless browser in another, on a Docker network made with `--internal`. `--image` is an image's full name, or its key in `tools.json` (`node`, `php`, `python`), which is how a recipe names it | The served copy and the browser's packages, both in the system temp directory; two containers and a network |
| `serve-run <clone> --in <app or browser> --run "<command>" [--detach yes]` | Runs the command in that container (`docker exec`), and prints the last 200 lines of its output and its exit status | What the command writes: in the browser's container, into the clone's `.audit-scratch/` folder |
| `serve-stop <clone>` | Removes the two containers, the network and the served copy | Deletes those |

`<target>` is a folder name under the root, or a path under the root or under a folder named in
`AUDIT_PLAYBOOK_READ` (Targets, below). `_audit` in its place makes `lock`, `audit-files`, `write`
and `finish` act on `_audit/` itself; `--docs` is then left out, and `audit-files` also lists the result files in
`portfolio_runs/` and `file_runs/`.

| Exit | Meaning |
|---|---|
| 0 | The step passed |
| 1 | It found a problem: a failed integrity check, a tracked file in the audit folder, a folder it refused or failed to delete, a step of `test-clone` that failed or could not run (with `--host --check`, a program missing or below the version the project asks for, or no test step that would run), a conflict in `merge-check`, or in `record` an ID the file doesn't hold, a commit the target doesn't hold or a missing ledger, an app that `serve` could not bring up, a command that failed in `serve-run` or `scratch-run`, a recipe that failed in `relock`, a git command that failed (`git`), or a file in place that is not the one `--replaces` names (`write`) |
| 2 | Bad input |
| 3 | A lock is in the way: one already exists (`lock`), it belongs to another session (`finish`, `record`, `write`), or the session holds none (`record`, `write`) |

**Deleting.** `finish`, and a TOOLS run when it clears its work copy, remove a folder entry by entry where the
system's own delete gives up. On Windows it gives up at a directory link made inside a Linux container, and every
Python virtual environment holds one. A link is removed as a link and never followed. A folder that still can't be
deleted is named: `finish` then exits 1, and a TOOLS run says so and logs it without failing.

**Temp folders.** The system temp folder is the one Node.js names. Claude Code keeps its sessions' scratchpads in
another place on macOS, so the script also takes `/tmp`, on macOS and Linux, and the folder `CLAUDE_CODE_TMPDIR`
names, where that is set. Claude Code's own folder there is `claude` on Windows and `claude-<user ID>` elsewhere.

**What Docker can see.** Docker gives a container an empty folder, and no error, in place of one it can't reach: the
virtual machine of Colima holds only the folders shared with it, and the Docker of Ubuntu's snap store sees only the
home folder. A scan of an empty folder would come back clean. So a TOOLS run, `test-clone` and `serve` first look at
the clone and at the script's temp folder through a container. Where one can't be seen, they run no step that needs
Docker, and give that as the reason. `preflight` looks at the temp folders before there is a clone, and
`scratch-run` and `relock` look when a command has failed. The script then says how to share the folder; for Colima
it prints the command. On a Mac it gives Docker each folder by its real path, because `/tmp` and `/var` are links
there.

**Files that a container leaves on Linux.** There, what a container writes into a folder of the computer belongs to
root, and the person who runs the audit could neither change nor delete it. The script hands such files to them,
through a container that does nothing else.

**Programs named by a project.** Windows looks for a program in the working folder before it looks on the path, so a
`git.exe` in a projects folder would run in place of Git when the script is called by hand. The script turns that
lookup off, which Node.js heeds from version 22 on; in a Claude Code session it is off already. A repository's own
git settings can name a program too, and git starts some of them by itself: a filter's `clean` command runs when
`git status` meets a tracked file whose time changed, which a copy or a sync brings about. So before every git call
on a folder the script reads that folder's own settings (`git config --list --show-scope`, the local and work-tree
ones) and switches off, for that call, each one that names a program: a filter's `clean`, `smudge` and `process`
(with `required` set false, so a filter switched off is no error), `diff.external` and a diff driver's `command`
and `textconv`, a merge driver, `gpg.*.program`, `gpg.ssh.defaultKeyCommand`, a credential helper, `pager.*`,
`core.sshCommand`, `core.gitProxy`, `core.askPass`, `core.alternateRefsCommand` and a trailer's `command`; and
`protocol.*.allow` becomes `never`. The options every call starts with already cover `core.fsmonitor`,
`core.hooksPath`, `core.pager` and the editors. Git LFS's own three filter lines are left as they are,
so LFS files don't all show as changed. Each value goes in as `GIT_CONFIG_KEY_<n>`, which git reads after the
repository's files. *Tested* on 2026-12-17 on Windows with git 2.55: a filter whose `clean` command wrote a file
ran under a plain `git status` after a tracked file's time was changed, and ran under none of `integrity`, `facts`,
`clone` and the `git` command's `status` and `diff` (`test/git-settings.test.mjs`).

**Marks.** `clone` writes a mark into each clone (`.git/audit-tools-clone`) and copy (`.audit-tools-copy`), and a
TOOLS run into its output folder (`.audit-tools-out`): the folder's real path, the time and an HMAC-SHA256 of both,
keyed with `_audit/logs/clone-key`, a random key that the first `clone` makes. The audit's settings keep the file
tools from reading the key. `test-clone`, `relock`, `merge-check`, `serve`, `git`'s clone commands and `finish` take
a folder as the script's own only by a mark whose hash matches for that folder's path, so a mark that a project
brings along, or one copied from another clone, counts for nothing, and neither does a clone that was moved. A mark
from before this change (two lines, no hash) is refused with the advice to delete that folder by hand. A mark is
written only where no link stands in its place.

**Targets.** A target is a folder under the root, or under a folder named in `AUDIT_PLAYBOOK_READ` (separated by `;`
on Windows and `:` elsewhere), which the plugin's launcher sets from `--read` and which a root install sets by hand
before Claude Code starts. The test is on the path as written, so a link inside the root to a project elsewhere
still counts. `_audit`, the plan folder and the root itself are never targets. In a Claude Code session, a TOOLS run
takes only a marked clone, and `--out` only a folder outside the root and every synced folder that is new, empty, or
marked as an earlier run's output.

**A fixing session's commands.** `record` accepts the statuses of both kinds of result file (`open`, `in-progress`,
`fixed`, `wont-fix`, `stale`, `superseded`, `done`, `wont-do`), needs `--commit` with `fixed` or `done`, and takes
it only when the target holds that commit, which is so once the batch branch is fetched. Where an entry has no
`resolved_in` line, or its `notes` are neither one quoted line nor a block (`>-`, `|`), it sets the status, leaves
that part for a hand edit and says so. `--note` is one line, not blank, of up to 1,000 characters, as a run-log note
is. In a folded block (`>`, `>-`) the note goes in below the block's last line, at its indentation and wrapped at 116
characters, so it reads on from that line after a space, as it does in a quoted line; in a literal block (`|`, `|-`)
it is one line of its own. `--depends` is for a batch rebuilt on another's
branch: `--depends "2=1"` makes batch 2's cell name batch 1, keeping what the cell already names. It goes with
`--ids` in the same call or stands alone, and is refused when the file has no batch of either name, or not exactly
one table whose first column is "Batch" and whose last is "Depends on" (a table in a fenced block is not counted).
`--close yes` is for the call that closes a kept file's last entry, or a later call with no ID: it reads the
statuses after the call's own changes and puts two lines at the top of the header. It is refused while an entry is
open, for a file whose header does not say "Retention: keep", for a header already marked, and for an improvement
file in which a `done` proposal has an empty `outcome_check`; a waiver of that check is recorded by hand.

**Lock files.** `relock` picks the one `relocks` recipe whose `when` files the clone holds, or the one `--recipe`
names where several fit. The recipe's command runs in its image on a copy of the clone, without `.git`, the
scratch folder and any install folder, under the limit for a step that has the network, and is run once more
after a failed name lookup, a timed-out connection or a passed limit. Only the recipe's `writes` files, and its
`file` or the one `--file` names, are copied back, and only where their contents changed: anything else the
command touched goes with the copy. `--packages` and `--extra` are passed to the command as environment variables
and accept only names and version specifiers. A recipe that fails leaves the clone as it was.

`test-clone` exits 0 only when at least one
test step ran and every step passed. A session's own scratch files belong in the clone's `.audit-scratch/` folder:
`finish` removes it with the clone, and refuses any other folder the script did not make.

**Serving the app.** `serve` takes how to start the app from the first `serves` recipe in `tools.json` whose `when`
files the clone holds, or from `--start`, `--port` and `--image`. The app's container mounts only the served copy,
and the browser's only the clone's `.audit-scratch/` folder and its driver packages, read-only. The network has no
way out, so neither container reaches anything but the other; the browser reaches the app at
`http://audit-app:<port>/` (not `app`, a name browsers force onto HTTPS). The driver packages (`browser.packages`)
are installed once, with the network on and their install scripts off, into a folder in the system temp directory
that later calls reuse. A marker there records how many files they are and their size: a call that finds the folder
no longer matches that record, or holds none, removes it and installs them again, and says so. `serve` waits up to a
minute for the app to answer and otherwise shows the end of its output and removes what it started. One clone is
served once at a time; `finish` stops a served clone before it removes it. `serve-run` gives up waiting at the limit
for a step without the network, and says that the command may still be running.

## Run log
Every call appends one line to that day's file, `_audit/logs/YYYY-MM-DD.log`: the time, the command, the target, the
exit code, the duration and the outcome, in the script's own words. A TOOLS run adds a line for each tool and one
for the total. Bad input is logged too. `note` adds a line in the session's words. The log holds no finding titles,
locations or descriptions and no secret values. A log that can't be written never fails a command. In a plugin
install the log is in the root's `_audit/` too, and a call made outside an audit session leaves no line, since there
is no root to keep it in.

## TOOLS run
1. Start Docker Desktop (`preflight` checks it and the images).
2. Clone the target outside any synced folder: `node audit-tools.mjs clone <target> --to <scratch>/<name>`.
3. `node audit-tools.mjs <scratch>/<name> --out <scratch>/tools/<name>` (or `audit-tools.cmd …`).
   - `--test "<command>" [--test-image <image>]` when the test command isn't in `package.json`, `composer.json` or
     a Python manifest. For example, a Node project with no test script:
     `--test 'node --test "test/*.test.mjs"' --test-image node:24-slim`. Without `--test-image` the command runs
     in the Node image. `--install "<command>"` gives such a project's install command, which runs first with the
     network on. Without it nothing is installed, since `--test` replaces each manifest's install too; the output
     then says `install: not run (--test was given without --install ...)`.
   - `--no-tests` leaves out the install, the build and the tests.
   - `--ca-file <file>`, in a cloud VM whose proxy re-signs HTTPS traffic (`DEFECT_AUDIT.md` 13.2): the PEM file
     of the proxy's certificate authority. Each step that has the network gets a copy of it, read-only, at
     `/audit-ca/ca.crt`, with `SSL_CERT_FILE`, `NODE_EXTRA_CA_CERTS`, `REQUESTS_CA_BUNDLE`, `CURL_CA_BUNDLE`,
     `PIP_CERT`, `COMPOSER_CAFILE` and `GIT_SSL_CAINFO` pointing at it; `run.json` names the file. The file replaces
     the images' own trust store, so it holds every authority the steps need. Not for this machine.

| Exit | Meaning |
|---|---|
| 0 | Every tool ran, whatever it found |
| 1 | A tool failed or was unavailable; `run.json` lists which and why |
| 2 | Bad input, including a path inside a synced folder (Dropbox, Google Drive, OneDrive or iCloud) |

## What the TOOLS run does
| Step | Where | Check |
|---|---|---|
| `git fsck --full` | Host, read-only | Repository integrity |
| gitleaks `git` and `dir`, `--redact`, its own default rules (`GITLEAKS_CONFIG_TOML`), `--ignore-gitleaks-allow`, and an empty file mounted over the project's `.gitleaksignore` | Container, no network | SEC-01, history and working tree |
| OSV-Scanner `scan source -r`, with an empty `--config` in place of the project's `osv-scanner.toml` | Container (needs its vulnerability database) | SEC-02 |
| A clean install for each manifest, then its build | Containers, on a copy of the clone | BUG-01 |
| Each registry's list of the dependencies that are behind, read after the installs | Containers, on the same copy | DEBT-06 |
| The project's own tests | Containers, on the same copy, no network | BUG-02 |
| Semgrep, rulesets for the languages present, `--metrics=off --disable-nosem` | Container (needs its rulesets) | SEC-03 |

**Install, freshness, build and tests.** All on one copy of the clone, each step in its ecosystem's image and in its
manifest's folder; a Node package whose folder also holds a `composer.json` uses the PHP image, which holds Node
too, since such a front end's build often calls PHP. A manifest counts at the top of the clone or up to three
folders below it, as in a monorepo, but not under `node_modules`, `vendor`, `dist`, `build`, `target`, a virtual
environment, or a fixtures, test-data, stubs or examples folder. A suite below the top is named with its folder, as
in `node (web)`. In this order:
1. **Installs, with the network on and install scripts off,** so that nothing of the project's runs while the
   network can be reached:
   - `package.json`: `npm ci --ignore-scripts` where there is a `package-lock.json` or `npm-shrinkwrap.json`,
     otherwise `npm install --ignore-scripts`; where the folder has only a yarn, pnpm or bun lock file, the step's
     record, the console line and `run.json` say `lockfile_not_used`, since npm takes the newest versions allowed;
   - `composer.json`: `composer install --no-scripts --no-plugins`;
   - `pyproject.toml`, `setup.py` or `pytest.ini`, or a `requirements.txt` with test files (`test_*.py`, `*_test.py`,
     `conftest.py`) in its folder or below it: a virtual environment with `pytest`, then `requirements.txt` and
     `pip install -e .` where those files exist. This is the one install that runs the project's own code, since
     `pip` calls its build.
2. **Freshness lists, with the network on,** by commands that run none of the project's code: `npm outdated` where
   there is a `package-lock.json`, `composer outdated --direct --locked` (plugins and scripts off) where there is
   a `composer.lock`, and `pip list --outdated` in a Python project's virtual environment, kept to the packages its
   `requirements.txt` or `pyproject.toml` names. `raw/outdated.json` lists every dependency that is behind; only
   those a major version behind become a finding, one low DEBT-06 finding for each manifest.
3. **Builds, with no network:** `npm run build` where `package.json` has a `build` script; `composer dump-autoload`,
   which runs the plugins and scripts the install left off. A build that fails without the network is run once
   more with it. If it then passes, a low BUG-01 finding says the build needs the network, and
   `raw/install-build.json` keeps the end of the failed attempt's output, which shows what it could not reach.
4. **Tests, with no network:** `npm test`, `composer test` or `pytest`, for each manifest that names a test
   command; npm's placeholder (`echo "Error: no test specified" && exit 1`) names none. A pytest run that collects
   no test (exit code 5) is recorded as skipped for that reason, not as a failure. A suite first gets each **setup
   recipe** in `tools.json` whose marker files and folders the clone holds. Two are listed today: one copies the
   example environment file and generates an application key; the other takes a PHP project's `Browser` suite out of
   the work copy's `phpunit.xml`, since the images hold no browser. `run.json` names each recipe that ran, so triage
   can list the tests one took out as skipped.

A failed install, or a build that fails with the network as well, is a BUG-01 finding, and a failed install skips
that suite's later steps. A failed test command is a BUG-02 finding; a test that needs the network fails here.
`--test` replaces all of this with the one command given, run with no network, after `--install` if that is given.
A test that needs packages therefore fails under `--test` alone; `test-clone` and the run both say so in a line of
their output.

**Line endings in the copy.** Git for Windows sets `core.autocrlf`, so a clone made on Windows holds its text files
with Windows line endings (CRLF), which a Linux checkout, CI's among them, never has, and a test that compares a
fixture byte for byte fails in the container alone. So in the copy, each tracked file that the repository stores
with LF and that git checked out with CRLF, or with both, as an uncommitted edit can leave it, has its CRLFs made
LF, unless an attribute asks for CRLF (`eol=crlf`); `git ls-files --eol` on the clone says which. Binary files and
files stored with CRLF are left alone, and the clone itself is not changed. `run.json` gives the number as
`files_given_lf`, and the run's last line, its run-log line and `test-clone`'s output name it. `serve`'s copy is
made the same way; `test-clone --host` keeps the checkout as it is.

**Browser tests are not run,** since the images hold no browser. The run lists the ones it can see, for triage to
put under "Checks skipped and why": a suite a setup recipe took out (the recipe says what in `leaves_out`), and any
script in `package.json` or `composer.json`, other than `test` and `build`, whose name has `e2e`, `browser`,
`playwright`, `cypress` or `dusk` as a part or whose command calls one of those tools. The run calls only the
`test` script, so such a script was never run. The list is in `run.json`, under the `tests` tool as
`browser_tests_not_run`; the run's last line and its line in the run log name them too.

**A network step that fails or stalls.** A step that has the network (OSV-Scanner, Semgrep, an install, a
freshness list, a build on its second attempt) is run once more in three cases, and no more than once:
- it fails with a name-lookup error, after 15 seconds;
- it fails and its output shows a connection that timed out, after 15 seconds;
- it passes the time limit: one attempt may take the minutes set in `tools.json` under
  `limits.network_step_minutes` (15). Past that its container is stopped and removed. Before the second attempt
  at an install, the folder the first was filling is removed from the work copy (`.audit-venv`, `node_modules` or
  `vendor`), unless the project tracks files there: a half-made one makes the second attempt fail at once.

`run.json` marks the step with the reason, its line in the run log gives the reason too, and for an install or a
build `raw/install-build.json` keeps the end of the first attempt's output. A step that passes the limit twice was
not run: its tool is listed in `run.json` as unavailable with that reason, the exit code is 1, a suite whose install
it was has its later steps skipped, and no finding is made, since a slow registry says nothing about the project.
Steps with no network (builds on their first attempt, and setup recipes with the tests) have a limit of their own,
`limits.offline_step_minutes` (30), and one attempt: past it the container is stopped and removed and the step is
reported as not run in the same way, since a test that hangs would hang again.

**A container whose script ended first.** The script stops a step's container at the limit, but if the script itself
ends first (the session or agent that called it was stopped), nothing would. So every container of a timed step (the
tool run's installs, builds and tests, `test-clone`, `scratch-run`, `relock`, `serve`'s setup and its browser
packages) also carries its own limit, two minutes longer than the step's: a command run with `sh -c` runs under
`timeout -s KILL` inside the container, where the image has the program (each image in `tools.json` does), and the
container is labelled `audit-tools.until` with the time it is due to end. Its name, `audit-tools-<process ID>-<n>`,
holds the ID of the script that started it. A **left-over container** is one whose script has ended, or that is past
the time it was due to end: `preflight` lists it and `finish` removes it, with the temp folder it worked in
(`audit-tools-…` or `audit-relock-…` in the system temp folder) when its script has ended, since a script still
running uses that folder. The temp folders are named `audit-tools-<process ID>-XXXXXX` and `audit-relock-<process
ID>-XXXXXX`, so a **left-over temp folder** is found too: one whose script has ended and that no container mounts,
as when the container has already ended at its own limit and been removed. `preflight` lists it and `finish` removes
it; a folder named the older way, with no process ID, is left alone. The scanners (OSV-Scanner, Semgrep) run their
own program rather than `sh -c`, so they carry only the label. `serve`'s app and browser containers are not timed:
`serve-stop`, and `finish` for a clone it removes, stop them.

So that a slow install shows where its time went, `pip` runs without `-q` and an install's output is kept whether
or not it failed. `pip` is also told to try a silent connection twice more, not five times (`PIP_RETRIES=2`).

## Output, in `--out`
- `raw/<tool>.json` has each tool's output, already reduced:
  - gitleaks keeps the file, line, rule, commit and fingerprint, never the value, the line or the commit message;
  - Semgrep keeps the file, line, rule, severity and message, never the source lines; when it fails, its reason in
    `run.json` is the first line of its error output or, where it printed nothing, a line saying so and naming
    `semgrep.dev`, the host its rule sets come from;
  - OSV-Scanner keeps the lockfile, package, version and advisory IDs, and each advisory's summary and fixed
    versions, so triage has no need to fetch them;
  - `install-build.json` and `tests.json` keep each step's command and exit status, and the last 60 lines of its
    output where it is an install or a test or it failed, and of its first attempt's output where it was run
    twice;
  - `outdated.json` keeps each dependency that is behind: its folder, ecosystem, current and latest versions, and
    whether the gap is a major, minor or patch release. A registry's answer that holds an error, or is not of the
    expected shape, counts as a list not read, with the reason, rather than as an empty one.
- The end of a step's output, in `raw/` and on the console, has private key blocks, a name and password in an
  address, and the tokens of AWS, GitHub, Slack, Stripe, Google, OpenAI, Anthropic and npm, JSON web tokens and
  `Bearer`/`Basic` values replaced by a short note. This works on the shape of a token alone: gitleaks' findings are
  redacted before the script sees them, so a secret of another shape that an install or a test prints still shows.
- `findings.yaml` has one block per finding in the section 9.3 schema, with IDs of the form `<check>-T<n>`. Each
  is `confidence: plausible` and `status: open`, with a provisional severity.
- `run.json` records the commit, each tool's version, image digest, exit status and duration, each install,
  freshness, build and test step with its image and command, each suite's runtime version, the browser tests it
  did not run, the time limit and the steps that were run twice or passed it, the number of files given LF in the
  copy (`files_given_lf`, left out when none), and what didn't run. It also lists `suppression_files`: the
  project's `.gitleaksignore`, `.gitleaks.toml`, `osv-scanner.toml` and `.semgrepignore`, each with its tool and
  whether it was applied (only `.semgrepignore` is, since this Semgrep has no option to leave it out); and
  `not_covered`: the file extensions, with counts, of tracked source files in a language that no Semgrep ruleset of
  the run reads.
  Between two runs on the same commit, `run.json` differs in its durations, and `raw/install-build.json` and
  `raw/tests.json` differ where the output they keep prints timings; nothing else does, unless the vulnerability
  database or a registry has published something in between.

## Images and setup recipes
`tools.json` lists both. Images are never pulled or built automatically (`--pull never`); pulling or updating one is
a download the user approves, and so is building the one made on this machine. Under `uses`, `tools.json` says what
each image is for and about how many GB of disk it takes. The four marked `every audit` hold the scanners, and Node,
which also runs the scripts a session writes to sort its findings (`scratch-run`). Versions at the first acceptance
test: gitleaks v8.30.1, Semgrep 1.182.1, OSV-Scanner `ghcr.io/google/osv-scanner:latest` (pulled 2026-10-31, 480
MB), `node:24-slim`.

**The PHP image** is built here from `php-node.Dockerfile`, beside this file, and named in `tools.json` under
`images.php`, with the Dockerfile under `builds`. It is the official `php:8.4-cli` image with the extensions that
locked packages commonly require (`sockets`, `pcntl`, `zip`, `intl`, `bcmath`, `pdo_mysql`; SQLite is already
there), PHP's command-line memory limit lifted, and Composer and Node copied from `composer:2` and `node:24-slim`.
Those three base images must be present first. It is built by hand, and `preflight` prints the command when the
image is missing:

    docker build -t audit-tools/php-node:8.4-24 -f "<root>/_audit/tools/php-node.Dockerfile" "<root>/_audit/tools"

Rebuild it after changing the Dockerfile or updating a base image. PHP tests run on its PHP version (8.4.27 on
2026-11-15), which `run.json` records. It holds no browser: a setup recipe takes a PHP project's browser suite
out before the tests run, and browser tests it does not catch fail, which triage recognises as a limit of the
image.

A setup recipe names a suite, the marker files and folders that select it (a name ending in a slash is a folder
holding at least one tracked file) and one command, which changes only the work copy. It is data: a project that
needs a different setup gets a new recipe line, not a change to the script or to the plan files.

## Notification when a session waits
Two files beside the script, used only when a session is started with them (`DEFECT_AUDIT.md` section 12.1):

    claude "<prompt>" --settings _audit/tools/notify-hook.json

For a target outside the root, the read rule goes at the end of the same command (`--allowedTools "Read(…)"`,
`DEFECT_AUDIT.md` section 12.1). The prompt comes first: `--allowedTools` takes every value after it.

- `notify-hook.json` is a settings file holding one Notification hook and nothing else. Claude Code runs the hook
  when a session started with it stops for the user: at a permission prompt, at a question dialog, and after about
  a minute of waiting for the next message. The hook's command is
  `powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$CLAUDE_PROJECT_DIR/_audit/tools/notify.ps1"`, with a
  20-second limit. Claude Code sets `CLAUDE_PROJECT_DIR` to the root, and `-ExecutionPolicy Bypass` covers that one
  PowerShell process: the machine's policy is not changed.
- `notify.ps1` reads the hook's JSON from standard input and shows a Windows notification titled "Claude Code
  session waiting", whose text names the folder the session was started in and says which of the three it is. It
  writes nothing to disk and always exits 0. If the notification can't be shown, it plays a beep. It shows nothing
  for a sign-in notice. It needs Windows PowerShell 5.1, which Windows includes.

Neither file is a command of the script, and no rule in the root settings mentions them. In a plugin install
`notify-hook.json` is not used: Claude Code takes one `--settings` file, so the hook is in the plugin's
`audit-settings.json`, which runs `notify.ps1` on Windows and nothing elsewhere.

## The /audit skill's copy
`audit-skill.md` is a copy, byte for byte, of the root's `.claude/skills/audit/SKILL.md`: the skill that starts a
session with `/audit <request>`, which Claude Code reads only from there (`DEFECT_AUDIT.md` section 12.1). The copy
keeps it with the plan files and in their repository. The tamper check hashes both, and the two hashes match
(`DEFECT_AUDIT.md` section 12.4); an edit to the skill is a plan-file edit and changes both (`DEFECT_AUDIT.md`
section 12.9). Neither is a command of the script, and the script reads neither. A plugin install uses its own skill
instead (below).

## In a plugin install
These files make the repository a plugin for Claude Code (`DEFECT_AUDIT.md`, Two installs, and section 12.1). A root
install holds them too and uses none of them.

| File | What it does |
|---|---|
| `start.mjs` | The launcher, for Node.js 22 or later, which it hands on to the session. It finds Claude Code, Git and, on Windows, Git Bash, and stops when one is missing or when Claude Code is older than `plugin.json` asks for. When Docker is missing or stopped it says so and goes on. When images that every audit needs are missing, it lists them, asks whether to download them and does so only on a yes; on a no, it goes on without them. `--check` lists all that is missing, asks the same question, then asks about each image that only some projects need, and starts no session; the PHP image is built by hand, with the command it prints. Where Docker can't see the folder that the audit works in, it says how to share it. It makes the root's `_audit/` folder with an empty ledger, once the user agrees, and starts Claude Code with the tool limits, and with rules that let the session read the plan folder, read and write the folder that `session` names for a session without a scratchpad, and run the script by its full path too. On Linux and macOS it also names the tools of `DEFECT_AUDIT.md` 12.1, which brings back Grep and Glob. It refuses to start in a git repository, in a root install, in a records folder or in the plan folder, from an older version of the plugin, and where there is no terminal. `--help` lists its options, and `--dry-run` prints the command it would start |
| `setup/start-shortcut.mjs` | The start command that stays the same. The launcher copies it to the plugin's data folder (`~/.claude/plugins/data/<plugin>-<marketplace>/start.mjs`), which an update leaves alone, while the plugin's own folder gets another name. It finds that folder among the copies Claude Code has installed (`cache/<marketplace>/<plugin>/<version>/`, the one without an `.orphaned_at` file) and runs the launcher there. It is not kept in the root, and takes nothing from it: the root may be a synced folder, and what runs on the computer before the tamper check should not come from a place others can write to |
| `audit-settings.json` | The settings file the launcher passes: the tool limits, the read limits on env files, key files and the clone marks' key, `CLAUDE_CODE_DISABLE_ADVISOR_TOOL`, the permission mode, the rules that let the script, `shasum -a 256` (the tamper check on a Mac without `sha256sum`) and the OSV lookups run unasked, the start hook that marks the session (below) and puts `bin/` on the Bash tool's path, and the notification hook |
| `skills/audit/SKILL.md` | `/audit`. Claude Code runs the skill's `audit-tools session` before Claude sees the request. In a session the launcher did not start, that command fails, so Claude Code shows its message, with the start command, and goes no further. Where Node.js is missing it doesn't fail, so that Claude can ask about the download (`setup/node.sh`) |
| `bin/audit-ask` | The asking entry's short name (The asking entry, above). No rule allows it |
| `bin/audit-tools` | The script's short name. Claude Code puts a plugin's `bin/` folder on the Bash tool's path, so the rule that allows `audit-tools` names no path of one computer. It runs the script on the Node.js that `setup/node.sh` finds |
| `setup/node.sh`, `setup/node.sums` | They find the Node.js the script runs on: in an audit session the one its launcher ran with, elsewhere the one on the path if it is version 22 or later, or the audit's own copy. Where there is neither, `session` prints an offer that begins with `NO NODE.JS`, and every other command stops with the same text. On the user's yes, Claude calls `audit-tools get-node`, which the user's permission prompt covers as well. It downloads the official build for this computer from nodejs.org (Windows, macOS, or Linux with glibc, on x64 or arm64), compares its SHA-256 with the one in `node.sums`, checks that it runs, and puts `node` in the plugin's data folder (`~/.claude/plugins/data/<plugin>-<marketplace>/node/`). A download that fails leaves nothing behind. Where a Node.js is there already, it downloads nothing. A copy of the plugin that Claude Code did not install has no data folder, so it only gives the link, as for a computer that no build fits |
| `bin/audit-tools.ps1` | What PowerShell finds under that name. It passes on `session` and `get-node`, so that `/audit` does its work in a session that has no Bash tool; where Git is missing too, it says to install that first. It refuses every other command and says to use the Bash tool |
| `.claude-plugin/` | `plugin.json` names and describes the plugin, and `marketplace.json` lets Claude Code install it from this repository. Neither gives a version, so Claude Code takes each new commit as an update |

**Where the script looks.** A copy of the script in `_audit/tools/` belongs to a root install, and the root is the
folder that holds `_audit/`. A copy with no `.claude-plugin/plugin.json` in the folder above it, such as one that a
CI job keeps, is treated the same way. Any other copy is a plugin's: its root is the folder in
`AUDIT_PLAYBOOK_ROOT`, which the launcher sets. It reads the plan files and `tools.json` from its own copy, and
keeps the ledger, the lock, the log and the result files in the root's `_audit/`.

**The session's mark.** In a plugin install, the start hook in `audit-settings.json` puts the session's ID in
`AUDIT_PLAYBOOK_LIMITS`, which shows that the tool limits were loaded. The script compares it with the ID that
Claude Code gives each command (`CLAUDE_CODE_SESSION_ID`), because a program started from an audit session, such as
a second Claude Code, inherits the variables but not the limits. Without the root and the right ID, the script runs
`help`, `preflight` and `session` and refuses the rest. The one exception is a TOOLS run started outside Claude
Code, as by a CI job.

## Acceptance tests
Each records what the script was tested on by kind. The root ledger's update line of the same date names the
projects.

### The TOOLS run (passed 2026-10-31)
- **Seeded repository:** one commit containing a payment provider's published documentation test key, and a
  `package-lock.json` pinning a package version with known advisories.
  - gitleaks reported the key twice (history and working tree).
  - OSV-Scanner reported the six advisories.
  - The key's value appears nowhere in the output.
  - A second run produced identical `raw/` and `findings.yaml`.
  - A clone path in a synced folder was refused with exit 2.
- **Smallest real target**, a small Node project: the same results as a hand run that day.
  - gitleaks: no leaks.
  - Semgrep: 0 results, with the same partial parse of one file.
  - `git fsck`: OK.
  - OSV-Scanner: no lockfile.
  - The tests (48) passed in the container.

### Fixed commands, PHP suites and advisory details (passed 2026-11-14)
- **Fixed commands, on a throwaway repository:**
  - `integrity` passed a clean repository and failed one with a "conflicted copy" file placed inside `.git`.
  - `lock` added the exclude entry once and created the lock; a second call reported the lock and exited 3 without
    adding a second entry; `git status` did not show the audit folder.
  - `lock` on a repository with a tracked file in its audit folder reported the file, exited 1 and made no lock.
  - `clone` made the clone and refused a path that already existed.
  - `audit-files` gave the same hash as `sha256sum`.
  - `finish` refused another session's lock (exit 3), refused a folder the script had not made (exit 1), and
    removed its own clone and lock.
  - The `_audit` forms of `lock`, `audit-files` and `finish` worked on a stand-in `_audit/` folder.
  - `_audit` as a target, a missing folder, a `--docs` path leaving the target and an unknown option each exited 2.
- **Read-only commands on a real target:** `integrity` and `facts` gave what that day's audit had found by hand.
- **The TOOLS run on throwaway clones of two real web projects** with PHP and Node manifests, as the same day's
  audit had run them by hand: all tools ran on each; their suites (74 and 106 tests) passed; the advisory findings
  (8 and 1) each carried a summary and fixed versions.
- **The allow rule**, in headless sessions in a scratch folder that Claude Code holds as trusted: a plain call of
  the script ran unasked, through either shell tool, alone or followed by a read-only command; the same call inside
  a loop, with a variable or with a nested command was refused, and so was another script beside it.

### Repository visibility and the result subfolders (passed 2026-11-15)
- The fixed-command tests above were repeated on the changed script, with the same results.
- `facts` reported "no remote" for the throwaway repository, and "public" for two real repositories, as their
  host records them.
- `audit-files _audit` listed a file placed in each of `portfolio_runs/` and `file_runs/`, with the hash that
  `sha256sum` gave.

### Run log, install and build, offline tests, setup recipes and deleting (passed 2026-11-15)
- **Fixed commands:** the tests above were repeated on the changed script, with the same results. Every call left
  its line in the run log, a call with bad input included; `note` added its line, and refused an empty one with
  exit 2.
- **Deleting:** `finish` removed a clone in which a container had made a Python virtual environment and three more
  links, one of them to a folder outside the clone; that folder was untouched. Node's own delete failed on the
  same clone.
- **Two throwaway projects made for the test,** each with a test that passes only when its container has no
  network:
  - a Python project: the install passed with the network on, both tests passed, and the work copy was deleted;
  - a Node project with a build script: the install, the build and the test passed, the last two with no network.
- **Throwaway clones of two real web projects** with PHP and Node manifests: all seven tools ran on each.
  - The installs passed with their install scripts off.
  - Each front-end build failed without the network, because it fetches web fonts, and passed with it. Each was
    reported as a low BUG-01 finding, with the end of the failed attempt's output kept.
  - The setup recipe ran for each, and the suites (74 and 106 tests) passed with no network.
  - The advisory findings (8 and 1) were as before.
  - Both ran on the script as it stood before the deleting change, and again on the script as installed, with the
    same findings and test counts; each work copy was deleted. The second's first repeat was stopped part-way
    when the PC ran short of memory, and the work copy it left, with the dependencies installed in it, was
    removed by the same delete; its repeat was run in full later that day.

### Manifests in subfolders, and a Python project (passed 2026-11-15)
- **Fixed commands:** the tests above were repeated on the changed script, with the same results.
- **A throwaway project with its packages in subfolders:** a Node package and a Python package were each installed,
  built and tested in their own folders, the tests with no network; a `package.json` under an examples folder was
  left alone.
- **Throwaway clones of two real projects whose manifests are nested:** all seven tools ran on each, where the
  script had found no manifest before.
  - On the first, the PHP and Node packages were installed and built, and the PHP suite (97 tests) passed with no
    network.
  - On the second, the Node package was installed and built and its 13 tests passed. The PHP install stopped
    because the PHP image lacks an extension the lockfile asks for (`ext-sockets`), which was reported as a BUG-01
    finding and skipped that suite's later steps. That is a limit of the image, for triage to recognise.
- **A throwaway clone of a real project with one manifest at the top:** installed, built and tested as before.
- **A throwaway Python project made for the test,** with a history, pinned requirements and 21 tests: the install
  passed; 19 tests passed with no network, the one that calls a live service failed, as it should, and one was
  skipped; the key left in its history, its advisories and three code weaknesses were reported.

### One image for PHP and Node, dependency freshness, a retried name lookup and longer notes (passed 2026-11-15)
- **Fixed commands:** the tests above were repeated on the changed script, with the same results. `preflight`
  reported the PHP image as missing, with the command that builds it, and as present once it was built.
- **A throwaway clone of a real web project** whose locked packages need `ext-sockets` and whose front-end build
  calls PHP, on which that day's audit had been able to run neither the PHP install, the build nor a test: all
  eight tools ran.
  - Both installs passed with their install scripts off, in the one image.
  - The front-end build passed, with the network on its second attempt, and was reported as needing it.
  - The 12 Node tests passed with no network. The PHP test script ran its static analysis and 77 tests: 69 passed,
    and the 8 that drive a browser failed, since the image holds none.
  - The freshness lists named 35 dependencies that are behind, 6 of them a major version, reported as two DEBT-06
    findings.
  - A first attempt stopped the PHP test script at PHP's 128 MB memory limit; the limit was lifted in the image
    and the run repeated in full.
- **A throwaway repository made for the test:** an install that failed once with a name-lookup error was run again
  and passed, and `run.json` and the run log marked it; an install that failed for another reason was not run
  again.
- **Notes:** one of 400 characters was logged whole; one of 1,200 was cut at 1,000, and the script said so.

### Browser tests left out by a setup recipe (passed 2026-11-15)
- **Fixed commands:** the tests above were repeated on the changed script, with the same results.
- **The cause, checked first:** on a throwaway clone of the same real web project, in a temporary image that also
  held the browser build its locked browser-test package expects, the 8 browser tests passed with no network. In
  the image as installed they had failed, so the failures came from the missing browser and not from the project.
- **The recipe alone,** on a copy of that project's `phpunit.xml`, inside the PHP image: the `Browser` suite was
  removed and the other two were left as they were; a second run changed nothing.
- **A full run on a fresh throwaway clone of that project:** all eight tools ran. The PHP suite ran the recipe,
  which `run.json` names, and its test script passed: static analysis, then 69 tests. The 12 Node tests passed.
  The findings were the same as before, less the one for the failed test command.

### The list of browser tests not run (passed 2026-11-16)
- **Fixed commands:** the tests above were repeated on the changed script, with the same results.
- **Throwaway clones of four real projects,** scanners only: a project with an end-to-end script in its
  `package.json` had that script listed; one with the script in a subfolder's manifest had it listed with its
  folder; one whose browser suite the recipe takes out had the suite listed, with the recipe's name; one with no
  browser tests had no list. The first three were named in the run's last line and in the run log.
- The full run recorded under the previous heading was not repeated: this change adds the list and alters no step.

### A time limit on network steps (passed 2026-11-16)
- **Why:** a quick run on a small Python project spent 42 minutes in its install, with nothing kept to show
  whether the registry or the disk was slow. The same install took 3 minutes when repeated.
- **Fixed commands:** the tests above were repeated on the changed script, with the same results.
- **Throwaway repositories made for the test,** with the limit set to 12 seconds in a copy of `tools.json`:
  - an install that never finishes was stopped twice and its container removed; the run ended in 32 seconds with
    exit 1, the install tool listed as unavailable with the reason, the test skipped for that reason, and no
    finding;
  - an install that stalled once and then passed was run twice and marked, and both attempts' output was kept;
  - an install that failed once with a timed-out connection in its output was run twice and marked;
  - an install that failed for another reason was not run again and became a BUG-01 finding, as before.
- **A full run on a fresh throwaway clone of the small Python project,** with the limit at 10 minutes: all eight
  tools ran and the 29 findings were the same as that day's audit run had; `raw/install-build.json` held the end
  of the install's output.
- **The limit was raised to 15 minutes** later the same day, at the user's word: the small project's install takes
  3 minutes on this machine on a good day, which left 10 minutes too little room. A run on a throwaway repository
  recorded the new limit in `run.json`.

### A fixing session's commands: test-clone, merge-check, record and the scratch folder (passed 2026-11-17)
- **Why:** two fixing sessions on the small Python project each stopped some 20 to 30 times for the user's answer,
  mostly at hand-written `docker run` commands and at edits to the result file; one ended with `finish` refusing two
  scratch folders made beside the clone; and their two batch branches conflict with each other in a test file.
- **Throwaway repositories made for the test:**
  - `clone` made the `.audit-scratch/` folder, and a file put there did not show in `git status`; `finish` removed
    it with the clone and still refused a folder beside the clone.
  - `merge-check` reported a conflict with one batch branch, naming the file, and a clean merge with another, left
    a regression-test branch out, and changed no file or branch; once the branch was rebuilt on the one it
    conflicted with, it reported that and passed. A folder that is not a clone and a missing branch were refused.
  - `record` wrote nothing without the session's lock (exit 3), for an unknown ID, for a commit the target did not
    hold, or for `fixed` with no commit. After the fetch it changed only the `status`, `resolved_in` and `notes`
    lines of the entries named, and its ledger line held the file's hash as `sha256sum` gives it. An entry with no
    `resolved_in` line and block-style notes got its status, and the rest was named for a hand edit. A call with no
    ID appended only the line; a file since deleted was logged as "deleted"; a file with Windows line ends kept
    them.
- **A throwaway clone of the small Python project:** `test-clone` ran an uncommitted failing test and named it
  (exit 1), passed once the test passed and ran a script from the scratch folder (exit 0), and with the suite's own
  commands failed on the one test that needs the network, as the tool run does. Each call took 3 to 4 minutes, since
  each installs afresh. The clone held nothing new afterwards, and no container or temporary folder was left.
- **Unchanged:** a full run on a fresh clone of that project gave the same `findings.yaml` and raw scanner files as
  the run recorded under the previous heading (29 findings, eight tools), and the fixed commands' tests gave the
  same results.
- **Seen on the way, not changed:** on a first attempt the machine ran short of memory; an install passed the time
  limit, and its second attempt, in the same work copy, failed at once (`pip: not found`). A second attempt may
  need a fresh work copy.
- **The note's limit was raised from 300 to 1,000 characters** the same day, at the user's word: in the first
  fixing session to use `record`, a note of normal length was refused and its detail was added by hand. On a
  throwaway repository a note of 900 characters was written and one of 1,001 refused.

### A clean second attempt, a limit on steps without the network, and the lock's session ID (passed 2026-11-18)
- **Why:** the failure recorded under the previous heading; test steps that could wait for ever; and a fixing
  session that put a label of its own making in the lock, which the script matched on any fragment.
- **Throwaway repositories made for the test,** with the limits set to 24 and 12 seconds in a copy of `tools.json`:
  - a test that never finishes was stopped once, at the limit for steps without the network: exit 1 in 19 seconds,
    the tests listed as unavailable with the reason, no finding, and no container left; `test-clone` reported the
    same; a test that passes was untouched;
  - a Python install that passed the limit twice had `.audit-venv` removed before its second attempt, and
    `run.json` names the folder;
  - the same install in a project that tracks a file in `.audit-venv` kept the folder, and its second attempt
    failed at once with exit 127, which is the failure the removal prevents.
- **The lock:** `lock` refused a `--session` whose ID has fewer than 8 characters; `finish` refused a fragment of
  the lock's ID and a longer ID that starts with it, and released the lock for the ID alone.
- **Unchanged:** the fixed commands' tests and the fixing session's tests gave the same results, with session
  names of 8 characters or more, and a full run on a fresh clone of the small Python project gave the two findings
  its audit run of that day had, with all eight tools; `run.json` holds both limits.

### Serving the app with a browser beside it (passed 2026-11-18)
- **Why:** a standard run on a Laravel project served the app and drove a browser with some forty hand-written
  `docker` commands, each one a prompt, and pulled a browser image that `tools.json` did not list.
- **A throwaway repository holding one static page,** served with `--start`, `--port` and `--image`:
  - a Playwright script kept in `.audit-scratch/` read the page's title and saved a screenshot there;
  - neither container could reach an outside address;
  - a command that failed gave exit 1, and a second `serve` on the same clone was refused and left the first
    running;
  - `serve-stop` removed both containers, the network and the served copy, and so did `finish` for a clone still
    served; `git status` in the clone stayed clean.
  - A first attempt named the app's host `app`, which Chromium forces onto HTTPS; it is `audit-app`.
- **A throwaway clone of the Laravel project,** served by the recipe in 10 minutes: both installs and both builds
  passed, the setup made the environment file, the key and the database, the page loaded in the browser with no
  console error, and `php artisan` answered in the app's container. Nothing was left afterwards.
- **Unchanged:** the fixed commands' tests and the fixing session's tests gave the same results; a full run and
  `test-clone` on a fresh clone of the small Python project gave what they gave under the previous heading.

### record sets a batch's "Depends on" cell (passed 2026-11-19)
- **Why:** the first fixing session to rebuild a batch on another's branch had to edit that cell by hand, and log
  the edit with a second ledger line.
- **A throwaway repository** with a defect result file and an improvement result file:
  - one call set an entry to `fixed`, with its commit and note, and batch 2's cell to 1, and wrote one ledger line
    holding the file's new hash;
  - alone, the option filled an empty cell, added to a cell that already named a batch, took two batches at once,
    and left the cell as it was for a batch already named;
  - it worked on the improvement file's table, which has one column fewer, and kept a CRLF file's line ends;
  - nothing was written for a badly formed value, a batch that depends on itself, a batch the table does not hold
    (one that only a fenced table holds among them), a file with two such tables, a deleted file, or a call whose
    `--ids` part was refused.
- **Unchanged:** the fixing session's earlier tests gave the same results.

### record marks a kept file closed; relock makes a lock file again (passed 2026-11-20)
- **Why:** the fixing session that closed a kept file's last finding marked the header by hand, logged the edit
  before it was in the file and needed a second ledger line; and it wrote three `docker` commands by hand to make
  a lock file again, since no fixed command runs a project's own tool with the network on.
- **`record --close yes`, on a throwaway repository:**
  - one call set the last entry to `fixed` and put the two header lines in, with one ledger line holding the
    file's new hash;
  - nothing was written while an entry was open, for a file with "Retention: delete", for a header already marked,
    or for an improvement file whose `done` proposal had no outcome check; once it had one the header was marked,
    and the file's CRLF line ends were kept.
- **`relock`, on throwaway clones:**
  - the `uv` recipe wrote `requirements.txt` with hashes, and with `--extra` and `--file` a second lock beside it;
  - the `npm` recipe wrote `package-lock.json`, and with `--packages` changed it and `package.json`;
  - the `composer` recipe made a `composer.lock` where there was none and left an up-to-date one alone. Its first
    form failed without a lock file, and it now makes one;
  - a recipe that failed left the clone as it was, and no temporary folder stayed behind;
  - it refused a folder that is not a clone, a clone that two recipes fit with none named, an unknown recipe, one
    whose files the clone lacks, an option the recipe does not take, a `--file` outside the clone, and a package or
    extra name holding anything but a name and a version.
- **Unchanged:** the fixing session's earlier tests, and those of `--depends`, gave the same results.

### audit-files says which fixes are on the branch (passed 2026-11-20)
- **Why:** a portfolio run re-audited `main` of a project whose last four fixes sat on fetched batch branches that
  were not merged, and reported the four as regressed.
- **On that project, read only:** the fourteen fixes merged into `main` were listed as on it, and the four were
  listed as not on it, each with the branches that hold its commit. A project with no `fixed` entry and `_audit`
  print no such list. The command writes nothing, as before.

### The lock's run-log line names the session (passed 2026-11-20)
- **Why:** two audit sessions left no transcript where one was expected, and the lock that named their session
  was removed when they finished, so nothing on record said which sessions they were.
- **On a throwaway repository:** the `lock` line in the run log ended "session" and the ID that `--session` starts
  with, without the words after it, and `finish` removed the lock as before.

### --test without --install is named in the output (passed 2026-11-27)
- **Why:** a fixing session gave `test-clone` only `--test`, so nothing was installed and the test failed with
  `ERR_MODULE_NOT_FOUND` for a reason that was not the code's; it found the cause and reran with `--install`.
- **On a one-file Node clone:** `test-clone --test "true"` printed the `install: not run` line; with `--install`
  too, and with neither option, it printed no such line. A TOOLS run with `--test` alone printed it at the end.

### git and write: the steps that used to ask (passed 2026-12-04)
- **Why:** in the eight audit and fixing sessions before this, Claude Code asked the user 126 times, and about half
  of those were a git command in the clone or the target, or a file written in an audit folder. A session waited up
  to a day on one of them.
- **`git` in a throwaway clone:** `status`, `switch -c`, `add`, `commit` with two `-m`, `log`, `diff --stat`,
  `rebase --onto`, `stash list`, `fetch origin` and `branch -D` ran. A `pre-commit` and a `post-checkout` hook put
  in the clone did not fire through the script, and the `pre-commit` one fired on a plain `git commit` beside it.
- **Refused in the clone, each with nothing run:** `rebase -x`, `rebase --exe=…`, `diff --no-index`, `diff` with an
  absolute path and with `../`, `log --output=…`, `commit -F` with an outside file in its three spellings,
  `merge -s`, `checkout --recurse-submodules`, `fetch` from an address, `fetch --upload-pack=…`, `remote add`,
  `config`, `push`, `clean` and an option placed before the git command.
- **A changed `.git/config`:** with `core.fsmonitor`, a `[diff]`, `[include]` or `[alias]` section, `core.worktree`
  or another origin address added, nothing ran. With `user.name` added, it ran.
- **On a throwaway target:** `status`, `log`, `diff --stat`, `branch -a`, `branch --contains` and `rev-parse` ran
  and left the index file's time as it was. `switch`, `branch <name>`, `branch -v <name>`, `branch -D`,
  `stash push`, `commit`, `fetch` and `add` were refused, and its branches were as before.
- **`write` on a throwaway target:** refused with no lock and under another session's lock. It wrote a result file,
  `PROFILE.md` and a mockup; refused to replace the result file with no `--replaces` and with a wrong one, and
  replaced it with the right one; refused eight other names (`AUDIT_LEDGER.md`, the lock, `../x.md`, a source
  file among them) and a draft holding a NUL byte; started the ledger with its heading and one line, appended a
  second, and refused a line with an old date and one with no date; deleted the result file only with its
  present hash, and refused to delete `PROFILE.md`. For `_audit` it wrote and deleted a file in `portfolio_runs/`
  and refused `DEFECT_AUDIT.md` and a file in `tools/`.
- **In a real session:** a headless session started in the root, with a driver that refused whatever Claude Code
  asked about, ran seven calls of the two commands unasked, a commit message with `;`, brackets, quotes and `&`
  among them. Its own `git -C <clone> status` asked.

### Notification when a session waits (passed 2026-12-04)
- **Why:** a session that stopped for the user showed it only in its own window, and one waited a day.
- **With sample input:** `notify.ps1` showed the notification for a permission prompt and named the folder; for a
  sign-in notice it showed nothing; each time it exited 0.
- **With a hook that only recorded its input,** in two interactive sessions started in the root with `--settings`:
  the hook ran at a permission prompt, at a question dialog (both arrive as `permission_prompt`), and 60 seconds
  after the first session finished (`idle_prompt`). `$CLAUDE_PROJECT_DIR` in the command came out as the root's
  path, spaces included.
- **With the installed files:** an interactive session started in the root with
  `--settings _audit/tools/notify-hook.json` stopped at a question dialog, and the Windows notification history then
  held one more "asking a question or for a permission" entry naming the root's folder.
- **Word order:** headless, `claude -p --allowedTools "Read(…)" "<prompt>"` stopped with "was read as a value of
  --allowedTools, not as a prompt", and `claude -p "<prompt>" --settings <file> --allowedTools "Read(…)"` answered.

### serve for a Node page, and saved browser packages that had lost their files (passed 2026-12-04)
- **Why:** `serve` had been accepted on a static page and a Laravel project only. Run on a Node project, it reused a
  saved copy of the browser's packages that had lost 299 of its 334 files between 26 and 30 November while its
  marker file stayed, reported success, and the browser script then stopped with "Cannot find module". And `--image
  node`, the key a recipe would use, was refused as an image that is missing.
- **A throwaway copy of a small Node project** (a page served by `npm start` on port 3000), with the script as it
  was and the packages installed afresh: the page answered within 11 seconds; a Playwright script read status 200,
  the title and the heading, found no console error and saved a screenshot in `.audit-scratch/`; an outside address
  was not reached; a command in the app's container ran; and `finish`, called while the clone was still served,
  removed both containers, the network, the served copy, the clone and the lock.
- **With the change, on the same copy:**
  - `--image node` served the app in `node:24-slim`, and `--image nodejs` was refused with the keys listed;
  - a saved copy made before the change, whose marker holds no record, was installed again, and its marker then read
    "files 334 bytes 36497421";
  - the next `serve` reused it and said nothing;
  - with `playwright-core/lib` deleted from it, `serve` said that the copy no longer matched its record (248 files
    against 334) and installed it again, and the browser script ran;
  - a second `serve` on a served clone was still refused, and `finish` still removed everything.

### scratch-run, finish for a session's scratch items, and serve's line about tests (passed 2026-12-05)
- **Why:** in a deep run on 2026-12-04 the session wrote three Node scripts in its scratchpad, to list its agents'
  findings, build the result file and commit the regression tests. Claude Code asked the user before each of six
  runs of them and before the `rm -r` that removed its scratch files, and those prompts waited about 100 minutes in
  all. `serve` also printed "no test command found in a manifest" for a project that has one.
- **`scratch-run` in a throwaway folder inside a scratchpad:** a Node script ran with `/work` as its folder, wrote
  a file that was on the host afterwards, and could not reach an outside address. With `--image python` a command
  ran in a folder inside the scratchpad. A command that exited 3 gave exit 1. With two `--read` files, one from
  `_audit/tools/` and one from a throwaway audit folder holding a ledger, both were under `/in/`, a write to either
  failed as a read-only file system, and the host copies were unchanged.
- **Refused, each with nothing run:** an image's full name and a scanner's key for `--image`; no `--run`; `--read`
  of a file in the home folder, of one in a folder named `audit` that holds no ledger or lock, of a script in the
  scratchpad, and of two files with one name; and as the folder: the system temp folder, a temp folder outside any
  scratchpad, the root, the home folder, a folder that is missing, and a link inside the scratchpad that leads
  outside it. Run in the folder holding that link, a command saw only a link to a path the container does not have.
- **`finish` on a throwaway target:** with another session's ID it removed nothing (a scratch file, a file in
  another session's scratchpad and a file in the home folder were each refused) and left the lock, with exit 3.
  With the session's own ID it removed a scratch file, a scratch folder, a folder holding a clone, and a file in a
  second scratchpad whose holding folder has the same ID; it refused that scratchpad folder itself, the file in the
  other session's scratchpad and the file in the home folder; said "already gone" for a path that was missing; and
  removed the lock. A folder holding a clone whose app was still served went with the two containers, the network
  and the served copy.
- **`serve` on a clone of a small Node project that has a test script:** the line read "tests: nothing to do (serve
  installs and builds only; test-clone runs the tests)", and `test-clone` on the same clone ran the tests.
- **In a real session:** a headless session started in the root, with a driver that refused whatever Claude Code
  asked about, ran `scratch-run` on a script it had written in a scratchpad folder, then `lock` on a throwaway
  target and `finish` with `--remove` for the script and the file it had made. None of the three calls asked, and
  both files and the lock were gone afterwards.
- **The OSV rule in the root settings, the same day:** in headless sessions started in the root, with the two
  `WebFetch` rules an agent's fetches from `osv.dev` and `api.osv.dev` ran unasked and its fetch from another site
  asked; without them its fetch from `osv.dev` asked.

### The sync answer, scratchpad folder names, git grep and a workflow's output (passed 2026-12-05)
- **Why:** in a second deep run on 2026-12-05 Claude Code asked the user 200 times, against 21 in the first. The
  session had put each agent's clone and scratch files below `scratchpad/agents/`, and 189 of the prompts were
  file writes there. Claude Code also refused 40 `findings.md` and `report.md` files that agents tried to write, so
  a second workflow drafted the result blocks; `scratch-run --read` refused that workflow's output file, and the
  `cp` commands used in its place asked; the script's `git` refused `grep` 13 times; and the sync question, for a
  target that is in no synced folder, waited 27 minutes for its answer.
- **Folder names, probed first:** in terminal sessions started in the root and set to refuse whatever would ask
  (`--permission-mode dontAsk`), a file write below `scratchpad/agents/` was refused, as `Agents/` and as
  `x/agents/y/` too, and so was one below `commands/`, `skills/` and `hooks/`. Writes below `clones/`, `workers/`,
  `tracks/`, `results/`, `work/`, `workflows/`, `plugins/`, `agent/`, `subagents/` and `rules/` ran. An agent's
  write of `findings.md` and of `report.md` was refused by Claude Code itself ("Subagents should return findings
  as text, not write report files"); its `.json`, `.yaml` and `.txt` files were written.
- **`clone`:** refused, with exit 2 and nothing made, a `--to` path holding `agents`, `Agents`, `commands`,
  `skills` or `hooks`, and one outside the temp folder holding `hooks`. It cloned to `tracks/A/clone` and to
  `subagents/agent/clone`.
- **`git grep` in a throwaway clone:** `-n TODO`, `-n -e` with a pattern and a path after `--`, `-n -A 1` with a
  file, two `-e` patterns joined by `--and`, a pattern with a commit and a path, and `[/]api/` ran; no match gave
  exit 1. Refused: a path outside the repository, `../proj`, `-O`, `-nO`, `-Oless`, `--open-files-in-pager`,
  `--op=less`, `-f`, `--file=…`, `--no-index`, `--textconv`, `--recurse-submodules`, and the pattern `/api/` as
  Git Bash had rewritten it. On a throwaway target it ran, refused `-O`, and left the index file's time as it was.
  `log --o` and `commit -F ../x` were refused as before.
- **`integrity` and `discover`, with stand-in settings** (`OneDrive` and `APPDATA` pointing into a scratch folder):
  a repository and a plain folder outside them gave "not inside a synced folder"; a folder below the stand-in
  OneDrive folder, the same folder reached through a junction (its real path shown), a folder below the path a
  stand-in Dropbox `info.json` names, and a folder named `My Drive` each gave "inside a synced folder". `discover`
  in the scratch root printed the root's line and one for a junction.
- **`scratch-run --read` of a throwaway `tasks/abc123.output` below `claude` in the temp folder:** the file was
  under `/in/`, a write to it failed as a read-only file system, and the host copy was unchanged. Refused:
  `tasks/abc123.txt`, `other/abc.output`, a `tasks/x.output` outside that `claude` folder, and a file in the home
  folder. A plan file was still read.
- **In the real root:** `discover` gave "root sync: inside a synced folder (Dropbox: …)" and, for the root's one
  link, the folder it leads to and "not inside a synced folder". `preflight` passed.
- **In a real session:** a terminal session started in the root and set to refuse whatever would ask ran, unasked,
  `integrity` on a throwaway repository outside the root ("not inside a synced folder"), `clone` to
  `tracks/A/clone` in its scratchpad, `git … grep -n TODO` in that clone and `scratch-run` with `cp` as its
  command; its `clone` to `agents/A/clone` was refused by the script. Its own `cp`, `mkdir` and `mv` inside the
  scratchpad were refused, which is why those go through `scratch-run`. It and an agent it started wrote files
  below `work/`, `results/` and `tracks/`.

### Containers that end on their own, left-over containers, and git grep's no match (passed 2026-12-05)
- **Why:** in a third deep run on 2026-12-05, ten agents failed at a usage limit while their steps ran. One agent's
  `test-clone` container went on running for over an hour after the agent and its script had ended, holding memory
  and its temp folder, and nothing would have stopped it. The same run's agents read `git grep exited 1` as an error
  eleven times, where it meant no match.
- **The limit inside the container:** the wrapper that `sh -c` commands now run in, given a limit of 5 seconds, stopped
  `sleep 60` after 6 seconds with exit 137, and stopped a command that had started a shell and a Node process in the
  background after 7 seconds. A command's own exit status (4) came through, and so did `$0` (`sh`) and a value
  holding `;` and `&&`. With `timeout` removed from the container, the command ran without it and its exit status (6)
  came through. `node:24-slim`, `python:3.12-slim`, the PHP image and the browser image each have `timeout`.
- **With the script, on a throwaway clone in a throwaway scratchpad:** `scratch-run` gave `$0` as `sh`, wrote its
  file, and its exit 3 gave exit 1; `test-clone` ran the project's test and passed; a container of each carried the
  label, due 32 minutes after it started (the 30-minute limit and two more).
- **Left-over containers:** a `scratch-run` of `sleep 600` and a `test-clone` with `--test "sleep 600"` were
  started, and while both scripts ran `preflight` listed nothing. With both script processes ended by
  `taskkill /T /F`, both containers were still running; `preflight` then listed each as "started by process …, which
  has ended", and `finish` on a throwaway target removed both and the `test-clone` one's temp folder. Of two
  containers named for a process still running, `finish` removed the one labelled past its time and left the one
  still in time.
- **`git grep`:** with no match it printed "audit-tools: git grep found no match (exit 1)" and exited 1; a pattern
  git could not read still gave its own message and "git grep exited 128".

### Temp folders named for their script (passed 2026-12-05)
- **Why:** in a fourth deep run on 2026-12-05 an agent stopped a `test-clone` that had hung for ten minutes. Its
  container ended at its own limit 32 minutes after it started and was removed, as `--rm` asks, so nothing linked its
  temp folder (a copy of the clone with its packages) to anything, and `finish` left it.
- **Fake folders in the system temp folder:** of one `audit-tools-…` and one `audit-relock-…` named for process IDs
  that did not exist, one named for a running process and one named the older way, `preflight` listed the first two
  and `finish` on a throwaway target removed them and left the other two.
- **A script killed part-way:** a `test-clone` with `--test "sleep 45"` made `audit-tools-<its process ID>-…`. With
  the script killed by `taskkill /T /F`, `preflight` listed its running container and not the folder the container
  mounted. Once the container had ended and been removed, `preflight` listed the folder, and `finish` removed it and
  counted "1 left-over temp folder(s) removed" in the run log.
- **A normal run:** a `test-clone` that passed left no temp folder behind.

### test-clone's time limit and image check, and scratch-run's word on git (passed 2026-12-06)
- **Why:** in the third deep run on 2026-12-05, agents gave `--test-image` an image this machine does not hold, such
  as `node:22-slim`, and ten calls got only Docker's "No such image"; an agent ran `git fsck` through `scratch-run`,
  whose images hold no git, and got "git: not found"; and in the fourth, an agent stopped a `test-clone` that had
  hung for ten minutes (the heading above), where a limit of the script's own would have ended it with its clean-up
  done.
- **`--test-image` on a throwaway clone:** `node:22-slim` was refused with exit 2 before a temp folder was made, and
  the message named the keys; `node` ran the test on `node:24-slim`, which passed.
- **`--minutes`:** `--minutes 0` was refused with exit 2. With `--minutes 1`, `--install "sleep 20" --test "sleep
  100"` ran the install, stopped the test at the minute, 62 seconds in all, and reported "stopped (it reached the
  --minutes 1 limit)"; with `--install "sleep 100"` the install was stopped at the minute and not run again, and the
  test was skipped with that reason. Neither left a container or a temp folder. The full tool run refuses
  `--minutes` as an unknown option.
- **`scratch-run`:** `git -C /work fsck` exited 127 with the line naming the `git` command; a missing program of
  another name got no such line; `node -e` ran as before.

### help, git tag and count-objects, and scratch-run's --read from its own scratchpad (passed 2026-12-06)
- **Why:** in the fifth deep run on 2026-12-06, 7 of its 28 track agents began with `audit-tools.mjs help`, which
  the script took as a clone path and answered with "--out is required" and a short usage; two were refused
  `git tag -l` and `git count-objects -vH`; and one was refused a `--read` of a file in another folder of its own
  scratchpad.
- **`help`:** `help`, `--help` and `-h` printed the header's command list, `help` among it, with exit 0, and wrote
  no run-log line. An unknown first word still gets the usage, which now names `help`.
- **`git` on a throwaway target and a clone of it:** `tag`, `tag -l`, `tag --list v*`, `tag -n1`,
  `tag --contains HEAD`, `tag --format=%(refname)`, `tag -l --sort=-v:refname` and `count-objects -vH` ran. In
  both, `tag v3`, `tag v3 HEAD`, `-a`, `-d`, `-f`, `-s`, `-m`, `-am`, `-F`, `--file=`, `--delete` and
  `--list -d` were refused with exit 2, and the tags were as before. An option `count-objects` does not know
  reached git, which refused it.
- **`scratch-run --read`:** from a folder of a scratchpad, a file in another folder of it and one in the folder
  itself were read under `/in/`, and a write to one failed as read-only; a file in another session's scratchpad
  and one elsewhere in the temp folder were refused with exit 2.

### Semgrep's reason when it prints nothing, and preflight's word on dockerd (passed 2026-12-06)
- **Why:** in the second cloud probe on 2026-12-06, Semgrep exited 2 with no output, since the VM's network policy
  refused `semgrep.dev`, and `run.json` recorded an empty reason; and the VM had Docker installed but its engine
  not started, which `preflight` reported only as "docker: not running".
- **Semgrep:** run with no network on this machine, Semgrep exited 2 and printed nothing, on stdout or stderr. A
  test copy of the script whose Semgrep step had no network recorded "exit 2 with no output, as when semgrep.dev,
  where its rule sets come from, cannot be reached" in `run.json` and the summary line; the script itself, on the
  same clone, ran Semgrep with exit 0 as before.
- **`preflight`:** in a Linux container with no Docker, it printed "docker: not running; dockerd is installed here,
  and a session running as root starts it with: dockerd > /tmp/dockerd.log 2>&1 & (DEFECT_AUDIT.md 13.2)" when a
  `dockerd` was on the path, and "docker: not running" when none was. On this machine it passed as before.

### --ca-file for a cloud VM's proxy, and Semgrep's reason (passed 2026-12-07)
- **Why:** in the third cloud probe on 2026-12-07, run in the `Audit` environment, the VM reached all three hosts
  and pulled every image, but a container's HTTPS failed: the session's proxy re-signs traffic with its own
  certificate authority, which the images don't trust, so Semgrep ended with no output.
- **Input:** a missing file, a file with no certificate in it and `--ca-file` with no value were refused with exit
  2 before anything ran; `test-clone --ca-file` was refused as not one of its options.
- **What the steps get:** with a throwaway authority's file, an install step (which has the network) saw the seven
  variables pointing at `/audit-ca/ca.crt` and the file's first line, and a write to it failed as read-only; the
  test step, which has no network, saw neither; `run.json` named the file. Without the option, neither step saw
  them, and on the same clone the old and new scripts wrote identical `findings.yaml` and `raw/` files.
- **Trust, with a stand-in for the proxy:** an HTTPS server on a Docker network with no way out, answering as
  `registry.npmjs.org`, `pypi.org`, `repo.packagist.org`, `github.com`, `semgrep.dev` and `api.osv.dev` with a
  certificate signed by that authority, was reached from each image with the same mount and variables. Without
  them, Node's `fetch`, `npm view`, Python's `urllib`, `pip download`, PHP's `file_get_contents`, `composer show`,
  `git ls-remote` in the PHP image, `curl` in the Semgrep image and OSV-Scanner failed on the certificate, and
  Semgrep printed nothing; with them, each reached the server, which logged their requests. OSV-Scanner exited 127
  on the certificate error, which the script records as not run.
- **Semgrep's reason** now also names the missing authority; a test copy whose Semgrep step had no network
  recorded it in `run.json` and the summary line.

### test-clone --host, for a project's other operating systems (passed 2026-12-09)
- **Why:** on 2026-12-09 recipe-box's fix branches passed every test in the Linux container, and its first CI run
  on GitHub then failed on Windows: eight tests could not delete their temporary folder while a database or a
  served page still held it, which Windows refuses and Linux allows, and the serve tests hung to the job's limit.
- **On a throwaway Node clone, on this Windows machine:** a test that removes a folder while a `node:sqlite`
  database in it is open failed with `--host` (EPERM) and passed in the container; a test that checks for a
  variable set in the calling shell, and for any `CLAUDE` variable, found neither; the output named the computer
  and said the steps had the network.
- **Processes left running:** of two processes a test started and left running, the attached one had ended once
  the step ended, and the detached one had not; it held the temporary folder, and the message about that folder
  named the likely cause. Stopped by hand, the folder was then removed.
- **A hung test:** with `--minutes 1`, a test that never ends was stopped at the limit and reported as such, no
  Node process was left, and the temporary folder was removed.
- **Input and other suites:** `--host` with `--test-image` was refused with exit 2, and the TOOLS run refused
  `--host` as unknown; a Python suite with `--host` on Windows was skipped as written for a POSIX shell. Without
  `--host`, the same clone passed in the container as before, and `preflight` found nothing left behind.

### Line endings in the containers' copy, and test-clone --host --check (passed 2026-12-11)
- **Why:** on 2026-12-11, in the first real use of `test-clone --host` (`DEFECT_AUDIT.md` section 10), on a small
  Node project made for it, the one test that reads a fixture byte for byte failed in the container on every clone,
  since Git for Windows had checked the fixture out with CRLF, and the audit's TOOLS run recorded the same failure;
  and nothing told the session, before it asked the user about `--host`, whether this computer had the programs the
  host run would need.
- **On a clone of that project's main branch, on this Windows machine:** in the container, its 20 tests passed, with
  20 files given LF, where the script before the change failed the fixture test, 19 of 20; with `--host`, the same 8
  tests failed as before, the ones the project's Windows bugs break, and the clone was left as it was.
- **Which files:** on a throwaway repository, in the container, a file whose attribute asks for CRLF kept it, a
  binary file holding CR LF bytes and a file stored with CRLF were unchanged, and a plain text file, and one an
  uncommitted edit had left with both endings, had LF only; with `--host`, those two kept their CRLF, and their
  tests failed.
- **The TOOLS run:** with a copy of `tools.json` naming scanner images that do not exist, the run on the same clone
  ran the install and the tests, which passed 20 of 20, wrote `files_given_lf: 20` in `run.json`, and named the
  number in its last line and its run-log line.
- **`--host --check`:** on the Node clone it found Node 24.21.0 and npm 11.19.0 and judged `engines.node` `>=24`
  met, exit 0, writing its line in the run log; on a throwaway PHP project it found PHP 8.4.25 and Composer 2.11.3
  (Laravel Herd's, on the user's PATH) and judged `^8.2` met; a Python project got exit 1, since Windows would skip
  both its steps and no test would run; `engines.node` `>=99` was judged not met, exit 1; a `--test` that called
  `deno` named it not found, exit 1, and one that started with `./run.sh` named that as a path it does not run.
  Thirty requirements in npm's, Composer's and Python's forms were judged as expected, and a hyphen range as not
  judged. `--check` without `--host` was refused with exit 2. `preflight` found nothing left behind.

### record adds a note to a block of notes (passed 2026-12-12)
- **Why:** on 2026-12-12 a fixing session's `record --note` added nothing to findings whose `notes` the audit had
  written as folded blocks (`notes: >-`), as every finding of that result file had, and the session added its notes
  by hand.
- **On a copy of the script in a scratch root,** with a throwaway result file holding nine kinds of `notes`, once
  with LF and once with CRLF line ends, each file read before and after with a YAML parser (js-yaml 4.3.0): one call
  naming eight entries added the note to `>-`, `>`, `|`, `|-`, `>2-`, an empty `>-`, one with a comment after its
  indicator and one followed by another key, and each read back as its old text with the note joined as the block's
  kind joins lines; the quoted line got the note as before; every other field and every other line were unchanged,
  and the added lines kept the file's line ends. A note of 900 characters was wrapped into nine lines of at most 113
  characters and read back whole. A plain `notes:` line was left for a hand edit and named, with its status set; a
  blank note was refused (exit 2); and each call appended its ledger line with the file's hash.
- **On a copy of the result file of that fixing session,** whose 19 entries all hold `notes: >-`: the note was added
  to the two entries named, which read back as their old text and the note, and the other 17 were unchanged. Without
  the lock the call was refused (exit 3), and for an unknown ID (exit 1), as before.
- **In a fixing session the same day,** on one batch of that project: its `record --note` call added the session's
  note to its finding's `notes: >-` block, wrapped at the block's indentation, and named nothing for a hand edit;
  read back with js-yaml, the block was the old text and the note joined by a space, and the ledger line held the
  file's hash.

### Two installs: the plugin's files, and where the script looks (passed 2026-12-17)
- **Why:** the audit could only be set up by hand, in one root on one computer. As a plugin it is installed and
  updated with one command each; but a plugin can't bring tool limits of its own, so it needs a launcher that sets
  them and a script that does nothing without them.
- **The script in both layouts,** 29 calls in a scratch root with two small projects: in a root install, the old and
  the new script gave the same output, exit codes and files, apart from a `clone` into the root, which the new one
  refuses (exit 2). In a plugin install, 25 of the calls answered as in a root install, and the other four differ as
  they should: `audit-files` and `finish` on `_audit` list a folder without the plan files, the message about a
  refused `--read` names the plan folder too, and the usage text names the script's short name. A note holding
  quotation marks, `&`, `%PATH%` and `$HOME` was logged as written.
- **Without the launcher:** `session` exited 1 and the other commands 2, each saying how to start, with neither of
  the two variables set, with only one of them, with a root that does not exist or is not a full path, in an
  ordinary session, in an audit session resumed with `claude --resume`, and in a plain session that had inherited
  the variables of an audit session. `session` also exited 1 where the working folder was a project. The plan folder
  was refused as a target. In a session with no Bash tool, `/audit` still printed the start command.
- **With it,** `session` answered `SESSION OK` in the session, in a background command, in an agent, a background
  agent and a workflow's agent, after `/clear`, and in a session resumed with the launcher's `--continue` and
  `--resume`.
- **The launcher, on this Windows machine, from PowerShell and from Git Bash:** it refused a git repository, a
  folder inside one, a records folder, the plan folder, a root install, an older version of the plugin, a window
  that is no terminal and an unknown option, and made nothing in any of them. Answered no, the question of the first
  start made nothing; answered yes, it made the ledger and the lasting start command. From Git Bash, Claude Code had
  stopped with "Git Bash was not found", until the launcher told it where that is. Told that Node.js was version 20,
  it stopped.
- **A command file** (`audit-tools.cmd`) in `bin/`, for PowerShell, was tried and dropped: a note that held a
  quotation mark and an `&` ran the rest of its text as a command, and `%USERNAME%` was filled in.
- **The tool limits, in sessions started with the launcher's own command line** (Claude Code 2.1.351), read from the
  requests Claude Code sent: the session, a fork, the general-purpose and Explore agents, three custom agents (one
  with no tool list, one that names denied tools, one that brings a server) and a workflow's agent were offered no
  tool named `mcp__…` and none of the denied ones. An interactive session that the launcher started was offered one
  tool that `DEFECT_AUDIT.md` 12.1 does not list, Claude Code's own `advisor`, which asks a second Claude model and
  changes nothing; its question dialog opened, and the notification appeared. The settings now switch `advisor`
  off (The playbook's audit of itself, below).
- **What ran unasked:** the script's commands, also from an agent; a fetch from `api.osv.dev`; and Read, Grep, Glob
  and `sha256sum` on the plan folder and on a `--read` folder, also with spaces, brackets, a comma, an `&` and an
  accent in its path, and through a link. Refused, where a session that can't ask refuses: the same reads without
  `--read`, `node -e`, a read elsewhere, a write into the plan folder or `_audit/`, a fetch from another site, and a
  call with a variable set in front of it.
- **A root with files of its own** (a connector in `.mcp.json`, a start hook, allow rules for `node` and `Skill`, an
  `audit` skill, a `CLAUDE.md`): nothing of it loaded, and `node -e` was refused. A project's own `CLAUDE.md` and
  skill did not load when a file in it was read; in a plain session both did. Nor did a plugin in the
  `.claude/skills/` of a folder that Claude Code holds as trusted, which a plain session there loaded, with its
  start hook. That plugin had this one's name, and the lasting start command, run in that folder, still took the
  installed copy.
- **Permission modes:** auto mode, asked for on the command line, did not hold: `node -e` was refused, where a
  session without the limits ran it. Nor did `acceptEdits`, named in a settings file that loaded beside the limits;
  without the limits it held. `/background` was an unknown command.
- **Installed from a git repository** into an empty Claude Code configuration, with `claude plugin install`: every
  file arrived unchanged, and an audit session started from that copy. After a new commit, `claude plugin update`
  brought a new folder; the lasting start command ran the launcher in it, and the older copy refused to start.
- **Programs named by a project:** a `git.exe`, a `docker.exe` and a `claude.cmd` in the projects folder ran in
  place of the real ones when the launcher, the lasting start command or the script was started by hand in a
  terminal, and a program named in a repository's `core.fsmonitor` ran with the launcher in a folder below that
  repository and with `integrity` and `facts` on it. None of them runs any more.
- **Places for a clone:** one into the root through a link was refused, and one in a temp folder inside the root was
  made.
- **A CI job's copy:** with no Docker on the path, a TOOLS run from `tools/` alone in another folder, and from the
  plugin's own copy started outside Claude Code, gave the same `run.json` and `findings.yaml` as the old script. In
  a Claude Code session that the launcher did not start, the plugin's copy refused it.
- **The start of a real run:** `/audit` with an R-QUICK on one of the small projects, in an installed copy, told to
  stop after step 2. It went from the runbook to `DEFECT_AUDIT.md`, found the tool limits in place, checked the
  references between the plan files, hashed all 26 files of the plan folder in one command that ran unasked, and,
  with no saved reference, asked whether they were the user's current files. With a saved reference, and a hook file
  added since, it named that one file, stopped, and asked whether the user had added it.
- **On Linux,** in a container with no network, with a stand-in for Claude Code that prints what it is started with,
  in a root whose name holds spaces and an apostrophe: the first start, the lasting command, `--continue`, the older
  copy's refusal, the stop without Git and with an older Claude Code, and the script called through `bin/`. The
  question of the first start had answered itself with no there, because Node stops waiting for the keyboard once
  `process.stdin` has been touched on macOS and Linux; the launcher now asks whether it runs in a terminal without
  touching it. With the system temp folder moved, as it is on macOS, `scratch-run` and `finish` took a scratchpad in
  `/tmp/claude-<user ID>`, which the old script refused.
- **A whole R-QUICK** on a small project with four planted defects, in an installed copy, with the launcher's
  command line in a session without a terminal. It asked whether the plan files were the user's, saved the reference
  and proved it with the same command. It ran 8 of 8 tools, found all four defects, confirmed three of them by
  running code in a container, wrote the result file, the profile and the ledger line, and removed its clone and its
  lock. Nothing else in the project changed. A session without a terminal has no scratchpad, so it was given a
  folder to use as one; a session in a terminal wrote, read and listed its own unasked.
- **What that run showed:** in its first question, one of 28 hashes was the hash of another file, so a session now
  lets `diff` compare them and types none (section 12.4). Its summary and its ledger line gave 3 medium and 2 low
  findings where the file held 2 and 3, so `write` now says the numbers. Of the four earlier result files that hold
  severities, three had the numbers of their ledger line, and the fourth held one low finding more than its line
  said.
- **The next starts:** with nothing changed, the tamper check passed without a question. After a played update (a
  new folder, two files changed, one added, the old folder still there), the session named just those three files
  and asked whether the user had updated the plugin.
- **A fixing session** from that result file, on one batch, started after that update. It saved the new reference,
  as it was told to, wrote tests that failed, fixed the code, passed all 15 tests, looked for conflicts with other
  batches and asked for approval. After a yes, its `git fetch` into the project waits for the user's answer to a
  prompt, which a session without a terminal can't get. It said which command to run, kept the clone, recorded that
  the batch still waits, and released the lock.
- **The real Claude Code for Linux** (2.1.351), in a container with no network and no account, against a stand-in
  for the model's server that asks for one command after another: the session came up in the default mode, was
  offered none of the denied tools, and ran the script's commands unasked, where `node -e` was refused. It did so
  too with a shell that took 12 seconds to start. In a terminal there, the first question, the interface, the
  request, a typed message and `/exit` worked one after the other.
- **Open after this round:** Linux, macOS, and the standard and deep runs, which followed the same day (Linux, macOS
  and the longer runs, below). That bypass mode is switched off rests on Claude Code's documentation.

### Missing software: what /audit, the launcher and preflight say (passed 2026-12-17)
- **Why:** without Node.js, `/audit` in a plugin install showed only the shell's "node: not found". The launcher
  named the missing images and left the user to pull them one by one. `preflight` printed the same words for a
  Docker that was stopped and for one that was not installed, called every image missing in both cases, and did not
  say what an image is for, so a run could ask for images its target has no use for.
- **On a slow computer** the first start of a session failed with `audit-tools: command not found`. Claude Code
  copies the shell's settings when a session starts and gives up after ten seconds, and then it leaves a plugin's
  `bin/` off the path for the whole session. With a shell made to take 14 seconds, every start failed. Since the
  start hook sets the path too, the same start works, and so does a script call in that session. A plain session,
  where `/audit` only prints the start command, can still fail this way: start Claude Code again.
- **Without Node.js,** `/audit` in an ordinary Claude Code session (2.1.351) said what it needs and asked whether to
  download it, with two models. Nothing was downloaded before the answer, after a no, or after a yes in a session
  that was not allowed the command. After a yes with the command allowed, the official build arrived, and Claude
  showed the start command, in a session with the Bash tool and in one with only PowerShell.
- **The download,** from nodejs.org: on Windows in 16 seconds, and in Debian and Ubuntu containers with `curl` and
  with `wget`. The launcher then ran on that copy with no `node` on the path, and so did a script call with the
  session's marks. The printed command worked in PowerShell 7 and 5.1, in Git Bash and in the Command Prompt. A file
  with another checksum and a lost connection left nothing behind. A Node.js 18 on the path counted as missing. On
  Alpine, where the official build can't run, and in a copy of the plugin that Claude Code did not install, only the
  link was given. In a container that called itself a Mac, both Mac builds had the checksum and the layout that the
  script expects; they could not be run there. The signature on the list of checksums was checked against the
  release keys that the Node.js project publishes.
- **The launcher's questions,** with stand-ins for Docker and Claude Code, in 16 situations played in a
  pseudo-terminal on Windows: some, all or none of the images missing, only the PHP image missing, a download that
  fails, Docker stopped, Docker not there, the first start, and a dry run. Five of them were played on Linux too, in
  a container with no network. It downloaded just the images the user said yes to. "n", an empty answer and a dry
  run downloaded nothing, and the stand-in session started all the same. A `docker.exe` in the projects folder was
  not run. On copies of the launcher without its question and without the guard against such a program, the test
  failed, as it should.
- **A terminal that doesn't wait for an answer,** on Linux: the question answered itself with no, until the launcher
  was made to look again.
- **`preflight`** told a stopped Docker from one that is not there, with the link for the second. With an older
  `tools.json` that has no `uses`, it and the launcher left out what an image is for. With every image present it
  printed what it did before, and the comparison of the 29 calls (Two installs, above) gave the same result again.
- **When the script itself fails,** here on a damaged `tools.json`, the launcher says so and stops. Before,
  `--check` took its silence for a computer that lacks nothing.
- **A real download:** with `hello-world` in the place of one image, and a name that doesn't exist in the place of
  another, a yes downloaded the first, named the second as not downloaded, and started the session; a no downloaded
  nothing. After that, `--check` found the first one there.
- **In a running audit,** an R-QUICK on a JavaScript project: with no Docker, it gave the link, asked whether to
  wait for it or to go on without, and said what would be skipped. With Docker stopped, it asked the user to start
  it, or to let it try. With Docker running and four images missing, it asked only for `node:24-slim`, the one that
  project needs.

### Linux, macOS and the longer runs with the plugin (passed 2026-12-17)
- **Why:** the plugin had run whole audits only on Windows, and only quick ones.
- **How Linux and macOS were tried:** on computers made for the test, with a stand-in for the model's server. It
  asked for one step of an R-QUICK after another, from the session check to the clean-up. Everything else was real:
  the install from a git server on that computer, the launcher, Claude Code in a terminal, its permission checks,
  the script, Docker and the scans. So these runs show that every step works there, and without a permission prompt.
  They don't show how Claude itself carries out an audit there; for Linux, the next section does.
- **On Linux,** on one of GitHub's Ubuntu computers (Claude Code 2.1.352, Docker 29.4.2), where the launcher
  downloaded the images after a yes, and in a Debian container with a Docker of its own (2.1.351, Docker 20.10.24).
  8 of 8 tools ran, the app was served and answered, and the ledger line held the result file's hash. At the end the
  lock, the clone, the temp folders and the containers were gone, and the project was unchanged. A later session's
  tamper check found no change.
- **On a Mac with an Intel processor** (macOS 15, Claude Code 2.1.352), with Docker in Colima: the same, and the
  same one finding as on Linux. The browser's image was a stand-in, since the real one takes twelve minutes to
  download there and this test opens no page. Before that, with Colima's own settings, Docker saw neither temp
  folder: `preflight` said so, and a TOOLS run gave it as the reason for the 7 tools it left out. The `colima`
  command that the script printed, run as it was, put that right.
- **On a Mac with Apple silicon** (macOS 26, Claude Code 2.1.352), where GitHub's computers can't run Docker: the
  same without Docker, with 1 of 8 tools and the reason for the others. `/audit` without Node.js downloaded the
  official build, which macOS accepted as signed and notarized, and the launcher ran on it. Every image that an
  audit uses is published for this processor too, but none was run on one.
- **What these runs found,** each put right and run again:
  - On Linux, `serve` failed at files that a container had left to root, and `finish` could not delete a temp folder
    that held some.
  - In a folder that Docker could not see, a TOOLS run gave 0 findings on a project that has one, and said that
    gitleaks had run.
  - While a session runs, Claude Code keeps a file named for the process in the plugin's folder, in `.in_use/`. The
    tamper check would have named a new file at every start, so it leaves that folder out.
  - Some sessions have no scratchpad: 3 of 3 on Windows with `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` set.
    `session` now names a folder for that case, and the deep audit below worked in it unasked.
  - `shasum -a 256`, which a Mac without `sha256sum` needs, asked before it ran. With the rule in the plugin's
    settings it ran unasked, on Linux and on the Intel Mac.
- **A standard audit on Windows,** by Claude Sonnet 5.5, of a small throwaway project with twelve planted defects,
  in a session without a terminal: it found all twelve, in a report of 26 entries, checked a sample of its medium
  findings once more, and brought ten branches, each with a test that fails on the current code, into the project.
- **A deep audit of the same project** after it: at the scope gate it offered a run with 77 agents and one with 12,
  and used 10 of the 12 it was allowed. It held its security passes until the user had approved the threat model,
  carried over the 26 open entries and added 39. Claude Code refused the workflow, which a session without a
  terminal can't be asked about, so it started the agents one by one. Its ledger line gave a finish time eight
  minutes ahead, which it noticed and noted. Since then `write` refuses a time that is still to come, and prints the
  time after each file.
- **A fixing session** from that report, on one batch, to its end: tests that failed before the fix and passed after
  it, the user's approval, the `git fetch` into the project, three entries marked as fixed with the commit, the
  ledger line, and the clone and the lock removed. `main` and the working files were unchanged. The test allowed the
  one `git fetch`, which Claude Code asks the user about.
- **After an update of the plugin,** the next session named the two of 28 files that had changed, noticed that one
  of them had kept its version number, and asked whether the update was the user's.

### Audits by Claude itself on Linux (passed 2026-12-17)
- **Why:** on Linux, Claude's part had only been played.
- **How:** Claude Sonnet 5.5 in Claude Code 2.1.352, in a terminal, in a Debian container with a Docker of its own,
  signed in by the user, on the throwaway project with the twelve planted defects. The tester answered the audit's
  own questions as a user would. Claude Code's permission prompts were all declined; the `git fetch` that two of
  them were about was then run by hand.
- **A quick audit,** once the first of the findings below was put right: 8 of 8 tools ran, the report had 16
  entries, and no prompt came up.
- **A standard audit with the goal correctness,** in a new session: the plan files matched the saved hashes, four
  track agents and a verifier ran, and the report had 26 entries, 10 of them new and 16 carried over. Between them
  the two audits found all twelve planted defects. The verifier confirmed each of the seven findings it was given.
  Each of the seven test branches, run again by hand, held one failing test beside the six that passed before.
- **A fixing session** on three of the findings, after an update of the plugin: it named the five files that had
  changed, and noticed that one plan file had changed without a new version number. On its branch all 24 tests pass;
  with the old code, 17 of them fail.
- After each of the three, the ledger held the result file's hash, the lock, the clones and the scratch files were
  gone, and `main` and the working files were unchanged.
- **What these runs found,** each put right and tried again:
  - Claude Code offers no Grep or Glob on Linux and macOS, and searches through the shell. The first search asked,
    because its pattern held braces with a comma. The launcher now names the tools, which brings both back.
  - A session called the script through `node` by its full path, which asked, with the offer to allow every `node`
    command from then on. The launcher now allows this one script by its path, on Windows too. `node -e`, a file
    beside the script and a second command after it still ask.
  - Two of the four agents wanted to write a stand-in for a package into `node_modules/` in their scratch folder,
    which asks. The plan now has them run such code with `test-clone`, which installs the real packages. That
    command was tried by hand; no agents have worked under the new rule yet.
  - Git had no name and email address there, which came to light only when the test branches were committed. `facts`
    now says so before the scope gate. A clone also gets the name and address that Git uses in the target: until
    now, commits for a project with an address of its own carried the user's general one.
  - To shorten the tamper check's 28 full paths, a session put the folder in a variable, which asked. The check now
    runs in the plan folder with short names. Claude used it so, for a first baseline and for the check after it.
- **Run again with these changes:** the played quick audit passed all 17 checks in the same container, with the app
  served and with `shasum -a 256`, and the 16 that apply without Docker on a Mac with Apple silicon. On Windows, the
  launcher's 16 download situations came out as expected, and of 34 script calls in an old and a new root install
  only `facts` differed in a new way, by its added line.
- **Not tested yet:** an audit by Claude itself on macOS, and Docker on a Mac with Apple silicon.

### The playbook's audit of itself, and its fixes (passed 2026-12-17)
- **Why:** before the plugin's release, the playbook ran a standard audit (goal: safety of users and data) on an
  export of its own `plugin` branch, in a scratch root, with Claude Sonnet 5.5 in headless sessions; it cost $6.32.
  Its report had no Critical finding, 3 High, 8 Medium, 19 Low and 2 recommendations, and five regression-test
  branches.
- **The three High findings,** each fixed: a repository's own git settings could start programs on this computer
  through the script's host git commands (now switched off, above); `test-clone --host` ran a project's own
  commands on this computer without the user seeing each one (now only through the asking entry); and a session
  could make the script read, copy or write folders anywhere on the computer (now limited to the root, the folders
  named at the start, and scratchpads).
- **The Medium findings,** fixed: the scanners honoured the project's own files that hide findings; a folder
  counted as a clone by a mark that anyone could write; containers had no limits of their own; Semgrep's silence on
  an unsupported language looked like a clean result; `requirements.txt` alone made no Python project; a pytest run
  with no tests counted as failed; npm's placeholder test script counted as a test suite; an error from a registry
  read as an empty list; output was printed without hiding tokens; the root settings lacked the permission mode
  and two denied tools that the plugin's settings had; the plan's "deterministic" wording left out the rulesets
  Semgrep fetches; and two packages the browser and relock steps install had no version (now
  `@axe-core/playwright@4.14.1` and `uv==0.14.0`). Partly fixed: a Node project with only a yarn, pnpm or bun lock
  file is now named as such; the run still installs with npm.
- **Found while fixing,** and fixed: `finish` deleted any folder that held a `run.json` and a `findings.yaml`, which
  a session could put anywhere; a mark or a lock file could be written through a project's link; and `stash show`
  could start an outside diff program.
- **Left for later,** with reasons: the images are named by tag, not by digest, since an update by digest needs a
  tested way to refresh them; the plugin has no version number, so Claude Code takes each commit as an update; the
  script's functions are not exported for unit tests, which run it as a program instead; and no CI job runs the
  tests yet.
- **Tests:** `node --test test/` on Windows with Node 24.21 and git 2.55: 25 passed, and 2 that need links skipped,
  as Windows lets few users make them. They cover what the fixes changed: the git settings, the marks and `finish`,
  the targets and `write --from`, the asking entry with known and unknown installs, the session's limits on a TOOLS
  run, the hiding of a token and a password in a test's output, the Python and npm detection, and `lock` on a
  linked work tree. Two of the audit's own regression tests used a mark made by hand inside the root, which the new
  rules refuse for that reason, so they were written again in `test/`.
- **The scanners,** on a throwaway repository with four made-up keys, three of them hidden by the project's own
  `.gitleaks.toml`, `.gitleaksignore` and a `gitleaks:allow` comment: gitleaks found all four, in history and in
  the working tree, and `run.json` listed those files and the project's `osv-scanner.toml` as not applied. With the
  old options, an earlier trial with the same kinds of file had found one key of four.
- **The settings,** in headless sessions with Claude Code 2.1.352 and each install's settings: Read was refused for
  `.env`, `.env.local`, `.env.production`, a `.env` one folder down, a `.pem`, a `.key` and the clone marks' key,
  in the root and in a clone in the scratchpad; `.env.example`, a log and other files were read; and Grep over the
  project returned the values of the readable files alone. With the launcher's own command line, `audit-ask help`
  and `audit-ask test-clone … --host` asked, and `audit-tools help` ran unasked.
- **Found by the played audits on GitHub's computers:** with the read limits in place, Claude Code 2.1.352 asked
  before the plugin's tamper check, `cd "<plan folder>" && sha256sum … | diff …`, on Linux, ARM Linux and both
  Macs, because it can't check what a command that changes folder reads against Read deny rules. Rules that ask in
  place of deny let that command through, but Grep then returned the values of `.env` and of the key, so the deny
  rules stay. The check now names each file by its full path and cuts the folder from each line with
  `cut -d/ -f1,<n>-` (`DEFECT_AUDIT.md` 12.4); `session` prints the folder as written there and `<n>`. In headless
  sessions on Windows that form ran unasked.
- **Run again with that change,** with Claude Code 2.1.352: the played quick audit passed every check on Linux, on
  ARM Linux (the processor type of Apple silicon, with Docker) and on an Apple-silicon Mac without Docker. On the
  Intel Mac, whose Docker runs in Colima, all 8 tools ran and every check passed but one: the TOOLS run took 145
  seconds, Claude Code moved it to the background at its 120-second default, and the played step read `run.json`
  before it was there. The plan now has a session give the long commands the shell tool's longest time limit
  (`DEFECT_AUDIT.md` 4.3).
- **On this computer, with Docker:** a test step that the script started showed no new privileges, four fewer
  capabilities than a plain container and a limit of 4,096 processes; its memory limit, three quarters of the
  computer's memory, lies above what Docker Desktop's own virtual machine has, so there that machine is the real
  limit. OSV-Scanner reported all four advisories of a locked lodash 4.17.20, the one that the project's
  `osv-scanner.toml` ignored among them.
- **A standard audit** (goal: correctness) of the twelve-defect test project, by Sonnet 5.5 in headless sessions with
  the launcher's own command line, $4.62: the tamper check in its new form ran unasked, the agents' 19 `test-clone`
  calls all gave `npm ci` as `--install` and ran unasked, no agent wrote into `node_modules/`, and the report held
  all twelve planted defects among 25 entries. The one call that asked was the `git fetch` of the regression-test
  branches, which is meant to ask.
- **Not tested here:** the asking entry in a live fixing session.

### After the release: a real project, and a guide for new users (passed 2026-12-18)
- **A real project, with the plugin as installed from GitHub:** a standard audit (goal: showcase quality) of a fresh
  copy of a Laravel and Vue project of 112 files, by Sonnet 5.5 and offline, about $14, on the commit that an earlier
  master audit by the root install had covered (37 entries). The new report had 35 (3 medium, 17 low, 15 info): 24 of
  the earlier entries again, 3 of them only in part, and 12 new ones, among them a verified Medium. Of the 13 it did
  not find again, six needed screenshots, which this run could not take (`DEFECT_AUDIT.md` 4.3 says why); two came
  from files that git doesn't hold, so a fresh copy has none; one had come over from an earlier quick audit, of which
  the copy held no record; four are the usual difference between two runs. In real use a run reads the project's
  earlier result files first and carries every open finding forward (`DEFECT_AUDIT.md` 9.1 and 9.4), so a finding
  one run missed is not lost. The only call that asked was the `git fetch` of the regression-test branches, and
  nothing was written into `vendor/` or `node_modules/`.
- **On GitHub's computers,** with the released `main` installed by the README's command and the newest Claude Code
  (2.1.352): the played quick audit passed on Linux, ARM Linux, the Apple-silicon Mac and the Intel Mac, where the
  TOOLS run took 66 seconds this time. The test repository now runs it every Monday, and on the Intel Mac once a
  month.
- **A guide for new users:** outside an audit session, `/audit` and any refused script call print example requests
  under the start command, and Claude Code shows that text without calling the model. In an audit session a question
  about the audit is answered from `README.md` (`AUDIT_RUNBOOK.md`): asked "how does this work, and what should I ask
  for?" in a scratch root, Sonnet 5.5 explained the steps, offered three requests for the project it saw and asked
  whether to start the quick one, for $0.10 and with no prompt.
- **The tests** remove their temp roots when they end; each run had left about 25 folders. `AUDIT_TEST_KEEP=1` keeps
  them.

### Claude Code 2.1.358: a new tool that sends files out (passed 2026-12-24)
- **Found:** a headless Haiku turn with the launcher's command line in a root, the check `DEFECT_AUDIT.md` 12.1 asks
  for after an update, was offered 18 tools, the 17 of 2.1.352 and `SavePlugin`, which uploads a folder as a plugin
  to the user's claude.ai account after asking them once. It was on neither of 12.1's lists.
- **Changed:** `audit-settings.json` and `setup/root-settings.json` deny it, beside `SendUserFile` and
  `ShareOnboardingGuide`, and 12.1 names it. On macOS and Linux the launcher's `--tools` list already left it out.
- **Run again:** the same turn was offered the 17 tools of 2.1.352, no connector and no server, for $0.005.

### A version number, and the tests on GitHub (2026-12-24)
- **Version:** `.claude-plugin/plugin.json` names `1.0.1` (the release of 2026-12-18 counts as 1.0.0). Claude Code's
  documentation: with a version in the manifest, `claude plugin update` installs a release only when that string
  changes, and the plugin's folder below `cache/` is named after it instead of after a commit. `start.mjs`,
  `setup/start-shortcut.mjs` and `howToStart` take any folder name, and the shortcut picks the newest copy not
  marked `.orphaned_at`, so the old commit-named folder, kept for 14 days, is passed over.
- **Tests on GitHub:** `.github/workflows/test.yml` runs `test/` on Linux, Windows and macOS for every push and pull
  request, with read-only access and no secret, and fails a push to `main` that changes files but keeps the version.
  Before it went up, the 27 tests passed on Linux in a container without network (`audit-tools/php-node:8.4-24`,
  for its git), the two that need links included, which Windows skips.

### `git fsck` in a clone (passed 2026-12-24)
- **Found** in a Mac test of 5689778 in a macOS cloud agent of Grok Build (Apple silicon, macOS 26.6.2, Node 24.22.1,
  git 2.56.0): the 27 tests passed, the plugin installed, and a quick audit by Claude without Docker found the
  planted defect and cleaned up in 7 minutes. But where section 4.3 has a session run `git fsck` by hand, `git
  <clone> fsck --full` exited 2 ("git fsck is not one of this command's git commands"), so the session fell back to
  plain git, which asks.
- **Changed:** the `git` command runs `fsck` in a clone the script made, whose settings are checked (it can hold no
  `fsck.*` setting, such as a skip list git would read from any file). On a target it refuses, and names
  `integrity`, which runs `git fsck` there read-only. 4.3 names the call; both command rows list it.
- **Test:** `test/git-fsck.test.mjs`. In a clone, `fsck --full` exits 0, and with one object file taken away it fails
  and names the missing blob; on a target it exits 2, names `integrity` and writes nothing. Before the change both
  tests failed on the old refusal.

