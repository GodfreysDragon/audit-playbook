#!/usr/bin/env node
// The audit's fixed commands (DEFECT_AUDIT.md section 4.3). Each mechanical step of a run is one plain call,
// so the root settings can allow this script by name and no step needs a hand-written shell command.
// In a plugin install (DEFECT_AUDIT.md, Two installs) the same commands are called as `audit-tools <command>`.
//
//   node audit-tools.mjs <clone-path> --out <dir> [--tier quick] [--install "<command>"]
//                        [--test "<command>" [--test-image <image>]] [--no-tests] [--ca-file <file>]
//                                                             TOOLS: the quick-tier checks on a throwaway clone
//   node audit-tools.mjs help                                 this list, with every command's options (also --help, -h)
//   node audit-tools.mjs preflight                            Docker and the images in tools.json
//   node audit-tools.mjs session                              in a plugin install: whether the audit's launcher started
//                                                             this session, with its tool limits loaded
//   node audit-tools.mjs discover                             the root's immediate folders, links and loose files,
//                                                             and whether the root is in a synced folder
//   node audit-tools.mjs integrity <target>                   section 3.1: whether the target is in a synced folder
//                                                             (part 1), then parts 2 and 3, on the synced copy
//   node audit-tools.mjs facts <target>                       read-only git facts for the profile, and whether
//                                                             the repository is public
//   node audit-tools.mjs lock <target> --docs <folder> --run "<name>" --session "<id>"
//                                                             the git-exclude entry (9.2), then the run lock (12.8)
//   node audit-tools.mjs clone <target> --to <dir>            the throwaway clone (ground rule 2), marked as this
//                                                             script's own; the other commands take no other folder
//                                                             for a clone
//   node audit-tools.mjs audit-files <target> --docs <folder> names and SHA-256 of the files in <docs>/audit/,
//                                                             and whether each fixed entry's commit is on the branch
//   node audit-tools.mjs finish <target> --docs <folder> --session "<id>" [--remove <path>]...
//                                                             delete clones, tool output and the session's own
//                                                             scratchpad items, remove the lock
//   node audit-tools.mjs note "<text>" [--target <target>]    a line in the run log for what the script can't see
//                                                             (up to 1000 characters)
//   node audit-tools.mjs write <target> --docs <folder> --session "<id>" --as <name> --from <file> [--replaces <sha256>]
//   node audit-tools.mjs write <target> --docs <folder> --session "<id>" --delete <name> --replaces <sha256>
//   node audit-tools.mjs write <target> --docs <folder> --session "<id>" --ledger-line "<line>"
//                                                             under the session's lock: put a file drafted in a
//                                                             session's scratchpad (--from takes no other place)
//                                                             into the audit folder, delete a result file, or
//                                                             append a line to the ledger there
//   node audit-tools.mjs git <clone-path or target> <git command> [arguments]
//                                                             a git step with no shell: in a clone the script made,
//                                                             reading and writing inside it; on a target, reading
//                                                             only; no hook, and no program that the repository's
//                                                             own settings name, is started
//   node audit-tools.mjs scratch-run <scratchpad folder> --run "<command>" [--image node|python|php] [--read <file>]...
//                                                             a script of the session's own, in a container that
//                                                             sees only that folder and has no network; --read
//                                                             brings in a plan file, an audit folder's file, a
//                                                             workflow's output file or a file elsewhere in the
//                                                             same scratchpad, read-only
//   For a fixing session (section 10):
//   node audit-tools.mjs test-clone <clone-path> [--install "<command>"] [--test "<command>" [--test-image <image>]]
//                        [--minutes <n>] [--host [--check]]
//                                                             install, build and test a copy of the clone;
//                                                             --minutes caps the whole call; --host --check runs
//                                                             nothing of the project's, and says whether this
//                                                             computer has the programs its steps start
//   node audit-ask.mjs test-clone <clone-path> --host [--test "<command>"] [--minutes <n>]
//                                                             the steps on this computer, outside Docker (section
//                                                             10). audit-ask.mjs is this script under a name that
//                                                             no permission rule allows, so Claude Code asks the
//                                                             user before each call and shows them the command
//   node audit-ask.mjs test-clone|serve <clone-path> ... --install "<any command>"
//                                                             an install command that is not one of the known ones
//                                                             below, which would run with the network
//   node audit-tools.mjs merge-check <clone-path> --branch <branch>
//                                                             whether the batch branch merges with the others
//   node audit-tools.mjs record <target> --docs <folder> --file <name> --session "<id>" --what "<text>"
//                        [--ids "<ID>,<ID>" --status <status> [--commit <sha>] [--note "<text>"]]
//                        [--depends "<batch>=<batch>,<batch>"] [--close yes]
//                                                             set entries' status in a result file, a batch's
//                                                             "Depends on" cell and the header of a kept file whose
//                                                             entries are all closed, then the `update` line in
//                                                             the ledger beside it
//   node audit-tools.mjs relock <clone-path> [--recipe <name>] [--packages "<name>,<name>"] [--file <path>]
//                        [--extra <name>]                     make a lock file again from a recipe in tools.json,
//                                                             with the network on and install scripts off
//   For the checks that need the running app (section 12.1):
//   node audit-tools.mjs serve <clone-path> [--start "<command>" --port <n> --image <image>] [--setup "<command>"]
//                        [--install "<command>"] [--env NAME=value,NAME=value]
//                                                             install and build a copy of the clone, then run its
//                                                             app and a headless browser on a network with no way out
//   node audit-tools.mjs serve-run <clone-path> --in app|browser --run "<command>" [--detach yes]
//                                                             a command in one of the two containers
//   node audit-tools.mjs serve-stop <clone-path>              remove both containers, the network and the copy
//
// <target> is a folder name under the root, or a path under the root or under a folder the audit was started with
// (the launcher's --read; in a root install the variable AUDIT_PLAYBOOK_READ); `_audit` stands for the audit's own
// folder in lock, audit-files and finish, where audit-files also lists the result files in portfolio_runs/ and
// file_runs/. In a plugin install the two entries are called as `audit-tools <command>` and `audit-ask <command>`.
// --install runs unasked when it is made of: npm ci; npm install [<package>[@<version>]…]; composer install;
// composer require [--dev] <vendor>/<package>[:<version>]…; python -m venv <folder>; [<folder>/bin/]pip install
// [<package>[==<version>]… | -r <file> | -e . | .]; joined by &&. The script adds the options that keep a package's
// own install scripts from running. It goes with --test, which stands in for each manifest's own install and tests.
// Only lock, clone, record, write and finish write, and only what ground rule 1's table lists (git and relock
// write only into the clone, and scratch-run's command only into the scratchpad folder it is given); every call
// also appends one line to the run log, _audit/logs/<date>.log.
//
// TOOLS: scanners, installs, builds and tests run in Docker containers (ground rule 2: isolated execution);
// `git fsck` runs on the host, read-only, with every program that the repository's own settings name switched off.
// The scanners run without the project's own files and comments that would leave findings out (.gitleaksignore,
// .gitleaks.toml, `gitleaks:allow`, osv-scanner.toml, `nosemgrep`); a .semgrepignore still applies, and run.json
// lists all such files. The copy the containers work on has the line endings a Linux checkout has. Images and setup recipes are listed in tools.json next to this file;
// images are never pulled or built automatically (one is built by hand from a Dockerfile here, as preflight says). A step
// that needs the network and fails on a name lookup or a connection that timed out is run once more; one that
// passes its time limit (tools.json) is stopped and run once more, an install without the folder its first attempt
// was filling, and is reported as not run if it passes the limit again. A step without the network that passes its
// own limit is stopped and reported as not run. --ca-file names the PEM file of the certificate authority that a
// cloud VM's proxy re-signs HTTPS traffic with (DEFECT_AUDIT.md 13.2): each step that has the network gets a copy,
// read-only, and the variables that npm, pip, Composer, git, curl and the scanners read it from. Exit codes: 0 every tool ran
// (whatever it found), 1 a tool failed or was unavailable (listed in run.json), 2 bad input.
// Findings never change the exit code: severity here is provisional and is decided in triage.
// No secret value that a scanner found is printed or written: gitleaks runs with --redact and its report is reduced
// to file, line, rule and fingerprint; Semgrep's copied source lines are dropped. The end of a step's output, which
// is shown and kept in raw/, has private keys, passwords in addresses and tokens of well-known services taken out; a
// secret of another shape that an install or a test prints would show.
// The other commands exit 0 when the step passed, 1 when it found a problem (test-clone: a step failed or could
// not run; merge-check: a conflict; serve: the app did not come up; serve-run and scratch-run: the command failed), 2 for bad
// input, and 3 when a lock is in the way.

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Windows looks for a program started by its bare name (git, docker, gh) in the working folder before it looks on the
// path. That folder is the root or a project here, so a file of that name lying there would run in place of the real
// one. This turns that off. Claude Code does the same for the commands it runs; a call made by hand has only this.
process.env.NoDefaultCurrentDirectoryInExePath = '1';

// Two entries (DEFECT_AUDIT.md 12.1). The permission rules allow this script by name, so its commands run unasked.
// audit-ask.mjs, beside it, is this script under a name that no rule allows: Claude Code asks the user before each
// of its calls and shows them the whole command. What reaches past the sandbox runs only through that entry: a test
// run on this computer (test-clone --host) and an install command that the script does not know (knownInstall).
const ASKED = path.basename(process.argv[1] || '').toLowerCase() === 'audit-ask.mjs';

// Where things are (DEFECT_AUDIT.md, Two installs). The plan's files lie in the folder above this one. In a root
// install that folder is the root's `_audit`, which holds the records too: the ledger, the lock, the run log and the
// root-level results. In a plugin install it is the plugin's own folder, which an update replaces, so the records stay
// in the root's `_audit`, and the root is the folder the audit's launcher (start.mjs) was started in. A plugin's folder
// is known by its manifest and by not being named `_audit`; a copy of tools/ alone, as a CI job may keep, has none and
// finds its root two folders up, as a root install does.
const HERE = path.dirname(fileURLToPath(import.meta.url));
const PLAN_DIR = path.resolve(HERE, '..');
const ROOT_INSTALL = path.basename(PLAN_DIR) === '_audit' || !fs.existsSync(path.join(PLAN_DIR, '.claude-plugin', 'plugin.json'));
const CALL = ROOT_INSTALL ? 'node audit-tools.mjs' : 'audit-tools';
const ASK_CALL = ROOT_INSTALL ? 'node _audit/tools/audit-ask.mjs' : 'audit-ask';
const ROOT = ROOT_INSTALL ? path.resolve(PLAN_DIR, '..') : launchedRoot();
const AUDIT_DIR = ROOT_INSTALL ? PLAN_DIR : ROOT && path.join(ROOT, '_audit');
function launchedRoot() {
  const given = process.env.AUDIT_PLAYBOOK_ROOT || '';
  try { return path.isAbsolute(given) && fs.statSync(given).isDirectory() ? path.resolve(given) : null; } catch { return null; }
}
// The folders outside the root that the user named when the audit was started (the launcher's --read; in a root
// install, this variable set before Claude Code is started). A target lies under the root or in one of them, and
// nowhere else: a command that took any path would let a session copy any folder of the computer into its scratchpad.
const READ_DIRS = (process.env.AUDIT_PLAYBOOK_READ || '').split(path.delimiter).map((p) => p.trim()).filter((p) => path.isAbsolute(p)).map((p) => path.resolve(p));
const OUTSIDE_HOW = ROOT_INSTALL
  ? 'A target elsewhere is named before Claude Code is started, in the variable AUDIT_PLAYBOOK_READ (DEFECT_AUDIT.md 12.1, A target outside the root)'
  : 'A target elsewhere is named when the audit is started, with --read "<folder>" after the launcher\'s name (DEFECT_AUDIT.md 12.1, A target outside the root)';
const CONFIG = JSON.parse(fs.readFileSync(path.join(HERE, 'tools.json'), 'utf8'));
const IMAGES = CONFIG.images;
const SETUPS = CONFIG.setups || [];
const BUILDS = CONFIG.builds || {};
// A step that needs the network and fails on a name lookup is tried once more: Docker's resolver drops out now and then.
// So is one whose output shows a connection that timed out, and one that passes the time limit below.
const DNS = /Temporary failure in name resolution|Temporary failure resolving|Could not resolve host|getaddrinfo|EAI_AGAIN|ENOTFOUND|Name or service not known|no such host|dial tcp: lookup|NameResolutionError/i;
const TIMEOUT = /ReadTimeoutError|ConnectTimeoutError|Read timed out|Connection timed out|ETIMEDOUT|ESOCKETTIMEDOUT/i;
// How long one attempt at a step that has the network may take, in minutes. A registry that answers slowly can
// otherwise hold a run for as long as it likes.
const NET_MINUTES = Number(CONFIG.limits?.network_step_minutes) > 0 ? Number(CONFIG.limits.network_step_minutes) : 15;
const LIMIT = `the ${NET_MINUTES}-minute limit`;
// And how long the one attempt at a step without the network may take (a build, the setup recipes with the tests):
// a test that hangs would otherwise hold a run for good.
const OFF_MINUTES = Number(CONFIG.limits?.offline_step_minutes) > 0 ? Number(CONFIG.limits.offline_step_minutes) : 30;
const OFF_LIMIT = `the ${OFF_MINUTES}-minute limit for a step without the network`;
// What an install fills, by suite. A second attempt at an install that passed the limit starts without it: the
// first attempt was stopped part-way, and what it left can make the second fail at once.
const INSTALL_FOLDERS = { python: ['.audit-venv'], node: ['node_modules'], php: ['vendor'] };
const LOCK = 'AUDIT_RUN.lock';
const LEDGER = 'AUDIT_LEDGER.md';
// A fixing session's own scratch files go in this folder of its clone: git ignores it there (section 10).
const SCRATCH = '.audit-scratch';
const STATUSES = ['open', 'in-progress', 'fixed', 'wont-fix', 'stale', 'superseded', 'done', 'wont-do'];
const PLAN_FILES = [['defect', 'DEFECT_AUDIT.md'], ['improvements', 'IMPROVEMENTS_AUDIT.md'], ['master', 'MASTER_AUDIT.md'], ['runbook', 'AUDIT_RUNBOOK.md']];
const ROOT_RESULTS = ['portfolio_runs', 'file_runs'];
// Never against the synced copy (ground rule 2): a clone or tool output inside a synced folder is refused.
const SYNCED = /[\\/]([^\\/]*Dropbox[^\\/]*|My Drive|Google Drive|OneDrive[^\\/]*|iCloud ?Drive)([\\/]|$)/i;

// ---------- helpers ----------
const run = (cmd, args, extra = {}) => {
  const t0 = Date.now();
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, windowsHide: true, ...extra });
  return { status: r.status, stdout: r.stdout || '', stderr: r.stderr || '', error: r.error, ms: Date.now() - t0, timedOut: r.error?.code === 'ETIMEDOUT' };
};
const docker = (args, extra) => run('docker', args, extra);
// `docker run` under a time limit. Stopping the docker command leaves its container running, so the container is
// named and, when the limit passes, removed, which stops it. If this script ends first (its session or agent was
// stopped), nothing would remove it, so the container also carries its own limit, two minutes longer: a command run
// with `sh -c` runs under `timeout` inside the container where the image has it, and the container is labelled with
// the time it is due to end, which `preflight` and `finish` read (orphans, below).
let timedRuns = 0;
const SELF_LIMIT_EXTRA = 2;
// What a container that runs a project's code, a scanner or a session's script is held to, besides its network: it
// gains no privilege it did not start with, it can open no raw network socket and make no device file, and it stops
// at a number of processes and an amount of memory that no install, build or test needs and a runaway one reaches.
const KEPT_IN = ['--security-opt', 'no-new-privileges', '--cap-drop', 'NET_RAW', '--cap-drop', 'MKNOD', '--cap-drop', 'AUDIT_WRITE', '--cap-drop', 'SETFCAP',
  '--pids-limit', '4096', '--memory', `${Math.max(2048, Math.floor((os.totalmem() / 1048576) * 0.75))}m`];
function selfLimited(args, minutes) {
  const n = args.length;
  if (n < 3 || args[n - 3] !== 'sh' || args[n - 2] !== '-c') return args;
  const secs = Math.round((minutes + SELF_LIMIT_EXTRA) * 60);
  // The command arrives as $0 of the outer shell, so it is passed on whole, with no quoting to get wrong.
  const outer = `if command -v timeout >/dev/null 2>&1; then exec timeout -s KILL ${secs} sh -c "$0"; fi; exec sh -c "$0"`;
  return [...args.slice(0, n - 3), 'sh', '-c', outer, args[n - 1]];
}
// test-clone --minutes sets a time the whole call ends by, so that it ends, and cleans up after itself, before the
// tool that started it gives up on it. A step gets what is left of that time, and one that would get under 15
// seconds is not run; a step stopped this way is marked `capped`, and is not run a second time.
let deadline = 0;
const dockerTimed = (args, minutes) => {
  const left = deadline ? (deadline - Date.now()) / 60000 : Infinity;
  if (left < 0.25) return { status: null, stdout: '', stderr: '', ms: 0, timedOut: true, capped: true };
  const cap = left < minutes;
  if (cap) minutes = left;
  const name = `audit-tools-${process.pid}-${++timedRuns}`;
  const until = Date.now() + Math.round((minutes + SELF_LIMIT_EXTRA) * 60000);
  const r = docker(['run', '--name', name, '--label', `audit-tools.until=${until}`, ...KEPT_IN, ...selfLimited(args, minutes)], { timeout: Math.round(minutes * 60000) });
  if (r.timedOut) docker(['rm', '-f', name]);
  return cap && r.timedOut ? { ...r, capped: true } : r;
};
// test-clone --host (DEFECT_AUDIT.md section 10, Other operating systems): a step run on this computer, in the work
// copy, through the host's own shell (cmd.exe on Windows, sh elsewhere), with only the variables a toolchain needs,
// so that none of the session's own reach the project's code. A small Node process starts the command and sends its
// output to a file. When the command passes its limit, it stops the command with everything it started (taskkill /T
// on Windows, the process group elsewhere): stopping only the shell would leave a hung test's server running, holding
// files in the copy. Once the command has ended, it stops what the command left running: elsewhere, the rest of its
// process group; on Windows, Node keeps each process it starts in a job that ends with it, so whatever the command
// started attached ends with the small process. Tested on 2026-12-09: a process a test started attached ended, and
// one it started detached from it did not, on Windows; that one is named only by the temporary folder it holds.
const HOST_VARS = /^(PATH|PATHEXT|SYSTEMROOT|SYSTEMDRIVE|WINDIR|COMSPEC|TEMP|TMP|TMPDIR|HOME|USERPROFILE|HOMEDRIVE|HOMEPATH|APPDATA|LOCALAPPDATA|PROGRAMDATA|PROGRAMFILES|PROGRAMFILES\(X86\)|PROGRAMW6432|COMMONPROGRAMFILES|COMMONPROGRAMFILES\(X86\)|NUMBER_OF_PROCESSORS|PROCESSOR_ARCHITECTURE|OS|LANG|LC_ALL|TZ|SHELL|USER|USERNAME|LOGNAME)$/i;
const hostEnv = () => ({ ...Object.fromEntries(Object.entries(process.env).filter(([k]) => HOST_VARS.test(k))),
  COMPOSER_PROCESS_TIMEOUT: '0', PIP_RETRIES: '2', PIP_DISABLE_PIP_VERSION_CHECK: '1' });
const HOST_RUNNER = String.raw`
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const [command, ms, file] = [process.argv[1], Number(process.argv[2]), process.argv[3]];
const win = process.platform === 'win32';
const fd = fs.openSync(file, 'w');
const c = spawn(command, { shell: true, stdio: ['ignore', fd, fd], detached: !win, windowsHide: true });
let late = false;
const group = () => { try { process.kill(-c.pid, 'SIGKILL'); return true; } catch { return false; } };
const timer = setTimeout(() => {
  late = true;
  if (win) spawnSync('taskkill', ['/pid', String(c.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true }); else group();
}, ms);
c.on('exit', (code) => {
  clearTimeout(timer);
  const left = !win && !late && group();
  if (left) fs.writeSync(fd, '\naudit-tools: stopped what the step left running in its process group\n');
  fs.closeSync(fd);
  process.exitCode = late ? 124 : code ?? 1;
  if (left) console.log('left-running processes');
});
`.trim().split('\n').join(' ');
let hostRuns = 0;
function hostTimed(command, cwd, minutes, file) {
  const left = deadline ? (deadline - Date.now()) / 60000 : Infinity;
  if (left < 0.25) return { status: null, stdout: '', stderr: '', ms: 0, timedOut: true, capped: true };
  const cap = left < minutes;
  if (cap) minutes = left;
  const r = run(process.execPath, ['-e', HOST_RUNNER, command, String(Math.round(minutes * 60000)), file],
    { cwd, env: hostEnv(), timeout: Math.round((minutes + SELF_LIMIT_EXTRA) * 60000) });
  let out = '';
  try { out = fs.readFileSync(file, 'utf8'); } catch { /* no output */ }
  const timedOut = r.status === 124 || r.timedOut;
  const res = { status: timedOut ? null : r.status, stdout: out, stderr: r.stderr, error: r.error, ms: r.ms, timedOut,
    leftRunning: /left-running (.+)/.exec(r.stdout)?.[1] };
  return cap && timedOut ? { ...res, capped: true } : res;
}
// A container of a timed step whose script has ended, or that is past the time it was due to end: its name holds the
// process ID of the script that started it. The temp folder it worked in (`audit-tools-…` or `audit-relock-…` in the
// system temp folder) goes with it, but only when that script has ended, since a script still running uses it.
const processAlive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
function orphans() {
  const r = docker(['ps', '-a', '--filter', 'name=^audit-tools-', '--format', '{{.Names}}\t{{.Label "audit-tools.until"}}\t{{.Status}}']);
  if (r.status !== 0) return [];
  const found = [];
  for (const l of lines(r.stdout)) {
    const [name, until, status] = l.split('\t');
    const m = /^audit-tools-(\d+)-\d+$/.exec(name || '');
    if (!m) continue;
    const pid = Number(m[1]);
    const ended = pid !== process.pid && !processAlive(pid);
    const late = Number(until) > 0 && Date.now() > Number(until);
    if (ended || late) found.push({ name, pid, ended, late, status: status || '' });
  }
  return found;
}
function orphanFolders(name) {
  const r = docker(['inspect', '--format', '{{range .Mounts}}{{.Source}}\n{{end}}', name]);
  if (r.status !== 0) return [];
  const temps = [os.tmpdir(), tempReal()];
  const out = new Set();
  for (const src of lines(r.stdout)) {
    for (const t of temps) {
      if (!insideOf(t, src)) continue;
      const top = path.relative(t, src).split(path.sep)[0];
      if (TEMP_NAME.test(top)) out.add(path.join(t, top));
    }
  }
  return [...out];
}
const orphanWhy = (o) => (o.ended ? `started by process ${o.pid}, which has ended` : 'past the time it was due to end');
// The temp folders a step works in are named `audit-tools-<process ID>-XXXXXX` or `audit-relock-<process ID>-XXXXXX`,
// so that one is found even when its container is gone too (it removes itself at its own limit): a folder whose script
// has ended and that no container still mounts is left over. A folder named the older way, with no ID, is left alone.
const TEMP_NAME = /^audit-(tools|relock)-(?:\d+-)?[A-Za-z0-9]{6}$/;
const tempFolder = (kind) => fs.mkdtempSync(path.join(os.tmpdir(), `audit-${kind}-${process.pid}-`));
function orphanTemps() {
  const used = new Set();
  const r = docker(['ps', '-a', '--filter', 'name=^audit-tools-', '--format', '{{.Names}}']);
  if (r.status === 0) for (const n of lines(r.stdout)) for (const f of orphanFolders(n)) used.add(f.toLowerCase());
  const found = new Map();
  for (const t of [os.tmpdir(), tempReal()]) {
    let names = [];
    try { names = fs.readdirSync(t); } catch { continue; }
    for (const n of names) {
      const m = /^audit-(?:tools|relock)-(\d+)-[A-Za-z0-9]{6}$/.exec(n);
      if (!m) continue;
      const pid = Number(m[1]);
      const p = path.join(t, n);
      let key = p.toLowerCase();
      try { key = fs.realpathSync.native(p).toLowerCase(); } catch { /* keep the path as given */ }
      if (pid === process.pid || processAlive(pid) || used.has(p.toLowerCase()) || used.has(key) || found.has(key)) continue;
      found.set(key, { path: p, pid });
    }
  }
  return [...found.values()];
}
// A cloud VM's proxy re-signs HTTPS traffic with its own certificate authority, which the images don't trust
// (DEFECT_AUDIT.md 13.2). With --ca-file, a copy of that authority's file is mounted read-only into each step that
// has the network, and every variable below points at it; the steps without the network don't need it.
let CA = null;
const CA_INSIDE = '/audit-ca/ca.crt';
const CA_VARS = ['SSL_CERT_FILE', 'NODE_EXTRA_CA_CERTS', 'REQUESTS_CA_BUNDLE', 'CURL_CA_BUNDLE', 'PIP_CERT', 'COMPOSER_CAFILE', 'GIT_SSL_CAINFO'];
const dockerNet = (args) => dockerTimed(CA ? [...mount(CA, CA_INSIDE), ...CA_VARS.flatMap((v) => ['-e', `${v}=${CA_INSIDE}`]), ...args] : args, NET_MINUTES);
// ---------- host git ----------
// Git starts programs that a repository's own settings name: a filter for a file's content, which `git status` runs
// for a file whose time changed; a driver for a diff or a merge; the program that checks a signature; a helper for a
// remote. A folder that was copied, unpacked or synced brings its .git/config along, so on a target those settings
// may be someone else's. Every git command of this script therefore runs with the fixed settings below, with each
// setting of the repository itself that names a program switched off (programSettings), without the session's own
// GIT_ variables, and with no hook: hooks are pointed at a name beside this script where nothing lies.
const NO_HOOKS = path.join(HERE, 'no-hooks');
const GIT_FIXED = ['core.fsmonitor=false', `core.hooksPath=${NO_HOOKS}`, 'core.pager=cat', 'core.editor=true', 'sequence.editor=true',
  'commit.gpgsign=false', 'tag.gpgsign=false', 'log.showSignature=false', 'safe.bareRepository=explicit', 'submodule.recurse=false', 'credential.helper=',
  'protocol.allow=never', ...['ext', 'fd', 'ssh', 'git', 'http', 'https', 'ftp', 'ftps'].map((p) => `protocol.${p}.allow=never`), 'protocol.file.allow=always']
  .flatMap((x) => ['-c', x]);
const gitEnv = () => ({ ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k))),
  GIT_TERMINAL_PROMPT: '0', GIT_PAGER: 'cat', GIT_EDITOR: 'true', GIT_SEQUENCE_EDITOR: 'true', GIT_MERGE_AUTOEDIT: 'no', GIT_NO_LAZY_FETCH: '1' });
// The settings of the repository at `dir` (its own and its work tree's, with any file they include) that name a
// program, and the variables that switch each off for one git command: git reads them after every settings file and
// before the fixed settings above. An empty value does it for most, since git then starts nothing; a filter marked
// required would stop git once it is empty, so that mark goes too. Git LFS's own filter lines stay as they are: they
// start the user's own git-lfs, and without them every LFS file would count as changed.
const PROGRAM_SETTINGS = [[/^filter\..+\.(clean|smudge|process)$/, ''], [/^diff\.(external|.+\.(textconv|command))$/, ''], [/^merge\..+\.driver$/, 'false'],
  [/^gpg\.(.+\.)?program$/, ''], [/^gpg\.ssh\.defaultkeycommand$/, ''], [/^credential\.(.+\.)?helper$/, ''], [/^pager\..+$/, 'false'],
  [/^core\.(sshcommand|gitproxy|askpass|alternaterefscommand)$/, ''], [/^protocol\.(.+\.)?allow$/, 'never'], [/^trailer\..+\.(command|cmd)$/, '']];
const LFS_LINES = { clean: ['git-lfs clean -- %f'], smudge: ['git-lfs smudge -- %f', 'git-lfs smudge --skip -- %f'], process: ['git-lfs filter-process', 'git-lfs filter-process --skip'] };
const programCache = new Map();
function programSettings(dir) {
  const key = path.resolve(dir).toLowerCase();
  if (programCache.has(key)) return programCache.get(key);
  const found = { keys: [], env: {} };
  programCache.set(key, found);
  const r = run('git', [...GIT_FIXED, '-C', dir, 'config', '--list', '--show-scope', '-z'], { env: gitEnv() });
  if (r.status !== 0) return found;
  const pairs = [];
  const parts = r.stdout.split('\0');
  for (let i = 0; i + 1 < parts.length; i += 2) {
    if (!['local', 'worktree'].includes(parts[i])) continue;
    const at = parts[i + 1].indexOf('\n');
    const name = at < 0 ? parts[i + 1] : parts[i + 1].slice(0, at), value = at < 0 ? '' : parts[i + 1].slice(at + 1);
    const hit = PROGRAM_SETTINGS.find(([re]) => re.test(name));
    if (!hit || name === 'protocol.file.allow') continue;
    const filter = /^(filter\..+)\.(clean|smudge|process)$/.exec(name);
    if (filter && filter[1] === 'filter.lfs' && LFS_LINES[filter[2]].includes(value.trim())) continue;
    if (!found.keys.includes(name)) found.keys.push(name);
    pairs.push([name, hit[1]]);
    if (filter) pairs.push([`${filter[1]}.required`, 'false']);
  }
  pairs.forEach(([k, v], i) => { found.env[`GIT_CONFIG_KEY_${i}`] = k; found.env[`GIT_CONFIG_VALUE_${i}`] = v; });
  if (pairs.length) found.env.GIT_CONFIG_COUNT = String(pairs.length);
  return found;
}
// One git command: in the repository at `dir`, or with no repository of its own (dir null: clone, --version).
function gitRun(dir, args, extra = {}) {
  if (fs.existsSync(NO_HOOKS)) fail(`${NO_HOOKS} exists; the script points git's hooks at that name because nothing is there. Ask the user to remove it`);
  return run('git', [...GIT_FIXED, ...(dir ? ['-C', dir] : []), ...args], { ...extra, env: { ...gitEnv(), ...(dir ? programSettings(dir).env : {}), ...(extra.env || {}) } });
}
const git = (dir, args, extra) => gitRun(dir, args, extra);
// Docker's virtual machine on a Mac may know a folder only by its real path: /tmp and /var there are links into /private.
const mount = (host, inside, ro = true) => ['-v', `${process.platform === 'win32' ? host : realPath(host)}:${inside}${ro ? ':ro' : ''}`];
const imageInfo = (image) => {
  // An image built here from a Dockerfile beside this script has no repository digest; its own id stands in.
  const r = docker(['image', 'inspect', '--format', '{{if .RepoDigests}}{{index .RepoDigests 0}}{{else}}local {{.Id}}{{end}}', image]);
  return r.status === 0 ? r.stdout.trim() : null;
};
// An image that is here, for the two helpers below, which need a shell and no particular tool.
const anyImage = () => Object.values(IMAGES).find((i) => imageInfo(i));
// Docker hands a container an empty folder, with no error, in place of one it can't reach: Colima's virtual machine has
// only the folders shared with it, and Docker from Ubuntu's snap store only the home folder. A scan of an empty folder
// would come back clean, so folders are looked at through a container first. Takes pairs of a folder and something
// known to lie in it, and returns the folders Docker can't see. They are given with --mount, which fails for a folder
// that isn't there, where -v makes an empty one on Docker's side and leaves it behind.
function unseen(pairs) {
  const image = pairs.length && anyImage();
  if (!image) return []; // without an image nothing runs in a container, so nothing can come back wrong
  const r = docker(['run', '--rm', '--pull', 'never', '--network', 'none', '--entrypoint', 'sh',
    ...pairs.flatMap(([dir], i) => ['--mount', `type=bind,"source=${realPath(dir).replaceAll('"', '""')}",target=/see/${i},readonly`]), image,
    '-c', 'for p; do if [ -e "$p" ] || [ -L "$p" ]; then echo "$p"; fi; done', 'sh', ...pairs.map(([, name], i) => `/see/${i}/${name}`)]);
  if (r.status !== 0 && !/source path does not exist|mounts denied|not shared|sharing/i.test(r.stderr)) return []; // another fault, which each step will report
  if (r.status !== 0 && pairs.length > 1) return pairs.flatMap((pair) => unseen([pair]));
  const found = new Set(lines(r.stdout));
  return pairs.filter(([, name], i) => !found.has(`/see/${i}/${name}`)).map(([dir]) => realPath(dir));
}
// After a command failed: was it because Docker could not see the folder it ran in?
function sayUnseen(dir) {
  const hidden = unseen(fs.readdirSync(dir).slice(0, 1).map((name) => [dir, name]));
  if (hidden.length) say(`Docker can't see ${hidden[0]}, so the command found it empty; ${sharing(hidden)}`);
}
// What to do about them. Colima takes the whole list of folders anew, so the home folder is named too.
function sharing(dirs) {
  if (process.platform !== 'darwin') return 'share it in Docker\'s settings; Docker from the snap store sees only the home folder, and Docker\'s own packages don\'t have that limit: https://docs.docker.com/engine/install/';
  const wide = [...new Set(dirs.map((d) => /^\/private\/(tmp|var\/folders)(?=\/|$)/.exec(d)?.[0] || d))];
  return `in Docker Desktop, share ${wide.join(' and ')} under Settings > Resources > File sharing; with Colima: colima stop && colima start ${['$HOME', ...wide].map((d) => `--mount "${d}:w"`).join(' ')}`;
}
const firstLine = (s) => String(s).split(/\r?\n/).find((l) => l.trim())?.trim() || '';
const lines = (s) => String(s).split(/\r?\n/).filter(Boolean);
const say = (s = '') => console.log(s);
// The end of a step's output is shown to the session and kept in the raw files, and an install or a test can print
// anything. What has the shape of a credential is taken out first: a private key, the name and password in an
// address, and the tokens of well-known services. A secret of any other shape still shows.
const MASKS = [
  [/-----BEGIN ([A-Z0-9 ]*)PRIVATE KEY-----[\s\S]*?(-----END \1PRIVATE KEY-----|$)/g, '<private key removed>'],
  [/\b([a-z][a-z0-9+.-]*:\/\/)[^\s/:@]+:[^\s/@]+@/gi, '$1<removed>@'],
  [/\b(AKIA|ASIA)[0-9A-Z]{16}\b/g, '<token removed>'], [/\bgh[pousr]_[A-Za-z0-9]{36,}\b/g, '<token removed>'],
  [/\bgithub_pat_[A-Za-z0-9_]{22,}\b/g, '<token removed>'], [/\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g, '<token removed>'],
  [/\b[sr]k_live_[A-Za-z0-9]{16,}\b/g, '<token removed>'], [/\bAIza[0-9A-Za-z_-]{35}\b/g, '<token removed>'],
  [/\bsk-(ant-|proj-)?[A-Za-z0-9_-]{32,}\b/g, '<token removed>'], [/\bnpm_[A-Za-z0-9]{36}\b/g, '<token removed>'],
  [/\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, '<token removed>'],
  [/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{20,}/g, '$1 <removed>'],
];
const mask = (s) => MASKS.reduce((t, [re, to]) => t.replace(re, to), String(s));
const isDir = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
const isFile = (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } };
const insideOf = (root, p) => { const rel = path.relative(root, p); return !!rel && !rel.startsWith('..') && !path.isAbsolute(rel); };
const realPath = (p) => { try { return fs.realpathSync.native(p); } catch { return path.resolve(p); } };
const tempReal = () => realPath(os.tmpdir());
// The temp folders that Claude Code's own files can lie below: the system's, the one CLAUDE_CODE_TMPDIR names, and
// /tmp, which it uses on macOS whatever the system's is. There they go in `claude` on Windows and `claude-<user ID>`
// elsewhere.
const CLAUDE_TEMP = process.platform === 'win32' ? 'claude' : `claude-${process.getuid()}`;
const temps = () => [...new Set([os.tmpdir(), process.env.CLAUDE_CODE_TMPDIR || '', process.platform === 'win32' ? '' : '/tmp']
  .filter((p) => path.isAbsolute(p)).map(realPath))];
// Where a path leads, links followed, also when its last folders don't exist yet.
function realPlace(p) {
  let at = path.resolve(p);
  const rest = [];
  while (!fs.existsSync(at) && path.dirname(at) !== at) { rest.unshift(path.basename(at)); at = path.dirname(at); }
  return path.join(realPath(at), ...rest);
}
// Ground rule 2: a clone belongs neither in a synced folder nor in the root. The one place inside a root that will do is
// the temp folder, where the root is a folder that holds it, such as a home folder on Windows. Returns what is wrong.
function clonePlaceProblem(p) {
  const real = realPlace(p);
  if (SYNCED.test(path.resolve(p)) || SYNCED.test(real)) return 'inside a synced folder';
  const root = realPath(ROOT);
  return insideOf(root, real) && !temps().some((t) => insideOf(root, t) && insideOf(t, real)) ? 'inside the root, where no clone belongs (ground rule 2)' : '';
}
// Folder names under which Claude Code asks the user before every file write, even in a session's scratchpad
// (tested 2026-12-05). A clone placed below one would stop its agent at each scratch file it writes.
const ASK_FOLDERS = ['agents', 'commands', 'skills', 'hooks'];
function askFolder(p) {
  const abs = path.resolve(p);
  const base = [os.tmpdir(), ...temps()].find((t) => insideOf(t, abs));
  const below = base ? path.relative(base, abs) : abs;
  return below.split(path.sep).find((part) => ASK_FOLDERS.includes(part.toLowerCase())) || null;
}
// Section 3.1, part 1: whether a folder lies in a synced folder. The folders the sync apps register on this
// machine are read; a folder name in the path that looks like one counts too.
function syncRoots() {
  const roots = [];
  const add = (service, p) => { if (!p) return; try { roots.push({ service, dir: fs.realpathSync.native(p) }); } catch { /* not there */ } };
  const home = os.homedir();
  const infos = [process.env.APPDATA && path.join(process.env.APPDATA, 'Dropbox', 'info.json'),
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Dropbox', 'info.json'), path.join(home, '.dropbox', 'info.json')];
  for (const f of infos) {
    if (!f || !isFile(f)) continue;
    try { for (const v of Object.values(JSON.parse(fs.readFileSync(f, 'utf8')))) if (v && typeof v.path === 'string') add('Dropbox', v.path); } catch { /* unreadable */ }
  }
  for (const k of ['OneDrive', 'OneDriveConsumer', 'OneDriveCommercial']) add('OneDrive', process.env[k]);
  add('iCloud Drive', path.join(home, 'iCloudDrive'));
  add('iCloud Drive', path.join(home, 'Library', 'Mobile Documents'));
  const cloud = path.join(home, 'Library', 'CloudStorage');
  if (isDir(cloud)) for (const n of fs.readdirSync(cloud)) add(n.split('-')[0], path.join(cloud, n));
  return roots;
}
function syncPlace(dir) {
  let real = dir;
  try { real = fs.realpathSync.native(dir); } catch { /* keep the path as given */ }
  const hit = syncRoots().find((r) => r.dir === real || insideOf(r.dir, real) || !path.relative(r.dir, real));
  if (hit) return { real, synced: true, where: `${hit.service}: ${hit.dir}` };
  const m = SYNCED.exec(real) || SYNCED.exec(dir);
  return m ? { real, synced: true, where: `a folder named ${m[1]}` } : { real, synced: false, where: '' };
}
const SYNC_CHECKED = 'checked: the Dropbox, OneDrive and iCloud folders this machine registers, and the folder names in the path; a Google Drive mirror folder with a name of its own, or another sync service, would not be seen';
const pad = (n) => String(n).padStart(2, '0');
const localTime = (d = new Date()) => {
  const off = -d.getTimezoneOffset();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())} ` +
    `${off < 0 ? '-' : '+'}${pad(Math.floor(Math.abs(off) / 60))}${pad(Math.abs(off) % 60)}`;
};
const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
// A lock's session is the session's own ID, with any words that describe it after it (section 12.8). Two values name
// the same session when their IDs are the same, whole.
const sessionId = (s) => String(s ?? '').trim().split(/\s+/)[0] || '';
// fs.rmSync gives up on a folder that holds a directory link made inside a Linux container (Windows: "the file
// cannot be accessed by the system"), and every Python virtual environment holds one. What it leaves is removed
// entry by entry instead: a link as a link, never followed.
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function online(go, text = (r) => r.stdout + r.stderr, reset = null) {
  const r = go();
  if (r.capped) return r;
  const why = r.timedOut ? `it passed ${LIMIT}` : r.status === 0 || r.status === null ? '' : DNS.test(text(r)) ? 'a name lookup failed' : TIMEOUT.test(text(r)) ? 'a connection timed out' : '';
  if (!why) return r;
  const wait = r.timedOut ? 0 : 15000;
  sleep(wait);
  if (r.timedOut && reset) reset();
  const again = go();
  return { ...again, ms: r.ms + wait + again.ms, retried: `${why}, so the step was run twice`, first: r };
}
function removeEntries(p) {
  try { fs.rmSync(p, { recursive: true, force: true }); return; } catch { /* entry by entry, below */ }
  let st;
  try { st = fs.lstatSync(p); } catch (e) { if (e.code === 'ENOENT') return; throw e; }
  if (!st.isDirectory()) {
    try { fs.unlinkSync(p); } catch (e) { try { fs.rmdirSync(p); } catch { throw e; } }
    return;
  }
  for (const name of fs.readdirSync(p)) removeEntries(path.join(p, name));
  fs.rmdirSync(p);
}
// A session's scratchpad is a folder named `scratchpad` below a temp folder (temps, above), and the folder that holds
// it is named with the session's ID (section 12.8). Paths are compared as the system resolves them, links
// followed. Returns null for a path that is not a scratchpad or inside one.
function scratchPlace(p) {
  let real;
  try { real = fs.realpathSync.native(p); } catch { return null; }
  const tmp = temps().find((t) => insideOf(t, real));
  if (!tmp || SYNCED.test(real)) return null;
  const parts = path.relative(tmp, real).split(path.sep);
  const i = parts.indexOf('scratchpad');
  if (i < 1) return null;
  return { real, session: parts[i - 1], inside: parts.length > i + 1, root: path.join(tmp, ...parts.slice(0, i + 1)) };
}
// The mark of what this script made: a clone (.git/audit-tools-clone), a copy of a folder that is no git repository
// (.audit-tools-copy) and the output folder of a TOOLS run (.audit-tools-out). The commands below run, change and
// delete a folder that carries one, so a file that only has the name must not count: a project could bring one
// along. A mark's last line is therefore a keyed hash (HMAC-SHA256) of the folder's real path and the mark's other
// lines. The key is random, made at the first clone and kept in the records folder, outside every project, and the
// audit's settings keep a session's file tools from reading it.
const MARKS = { clone: ['.git', 'audit-tools-clone'], copy: ['.audit-tools-copy'], out: ['.audit-tools-out'] };
const keyFile = () => path.join(AUDIT_DIR, 'logs', 'clone-key');
function markKey(make = false) {
  if (!AUDIT_DIR) return null;
  const read = () => { try { const k = fs.readFileSync(keyFile(), 'utf8').trim(); return /^[0-9a-f]{64}$/.test(k) ? k : null; } catch { return null; } };
  const key = read();
  if (key || !make) return key;
  fs.mkdirSync(path.dirname(keyFile()), { recursive: true });
  // Two clones started at once both get here; the second finds the first one's key.
  try { fs.writeFileSync(keyFile(), `${crypto.randomBytes(32).toString('hex')}\n`, { flag: 'wx', mode: 0o600 }); } catch (e) { if (e.code !== 'EEXIST') throw e; }
  return read();
}
const markHash = (key, dir, rows) => crypto.createHmac('sha256', key).update([realPath(dir), ...rows].join('\n')).digest('hex');
function writeMark(kind, dir, rows) {
  const key = markKey(true);
  if (!key) return false;
  // Whatever a project left under the mark's name goes first: written through a link, the mark would land elsewhere.
  const file = path.join(dir, ...MARKS[kind]);
  fs.rmSync(file, { recursive: true, force: true });
  fs.writeFileSync(file, `${[...rows, markHash(key, dir, rows)].join('\n')}\n`, { flag: 'wx' });
  return true;
}
// 'ok'; 'none'; 'old', a mark from before marks were keyed; or 'bad', one not written here for this folder.
function markState(kind, dir) {
  const file = path.join(dir, ...MARKS[kind]);
  let st;
  try { st = fs.lstatSync(file); } catch { return 'none'; }
  if (!st.isFile() || st.size > 8192) return 'bad';
  const rows = fs.readFileSync(file, 'utf8').replace(/\r?\n$/, '').split(/\r?\n/);
  if (rows.length === 2) return 'old';
  const key = markKey();
  return rows.length === 3 && key && rows[2] === markHash(key, dir, rows.slice(0, 2)) ? 'ok' : 'bad';
}
const cloneMark = (d) => markState('clone', d) === 'ok' || markState('copy', d) === 'ok';
// Why a folder does not count as a clone ('' when it does), in words for whoever named it.
function notClone(dir, kinds = ['clone', 'copy']) {
  const states = kinds.map((k) => markState(k, dir));
  if (states.includes('ok')) return '';
  if (states.includes('old')) return `${dir} was marked as a clone by an older version of this script, which could not tell its own mark from a copy of one; make a fresh clone (the clone command), and delete this one by hand`;
  if (states.includes('bad')) return `${dir} carries a clone mark that this script did not write for this folder (a clone that was moved or copied counts as none, and so does every clone once the key in ${AUDIT_DIR ? keyFile() : 'the records folder'} is gone); make a fresh clone (the clone command)`;
  return `${dir} is not a ${kinds.includes('copy') ? 'clone or copy' : 'clone'} this script made (the clone command)`;
}
// A project could hold an entry of its own under the name of the clone's scratch folder: a link there would hand a
// container a folder outside the clone to write in. Only a plain folder, or nothing yet, will do.
const plainFolderOrNone = (p) => { try { return fs.lstatSync(p).isDirectory(); } catch (e) { return e.code === 'ENOENT'; } };
// The clones at a folder or up to `depth` folders below it, so that an app served from one is stopped before the
// folder goes.
const clonesIn = (d, depth) => (!isDir(d) ? [] : cloneMark(d) ? [d] : depth <= 0 ? [] : fs.readdirSync(d).flatMap((n) => clonesIn(path.join(d, n), depth - 1)));
// On Linux, a container leaves what it writes into a mounted folder to root, or to another user of its own, and the
// person who runs the audit can then neither change nor delete it. This hands such files to them, through a container
// that does nothing else. Whom they go to is read from a folder made here, inside the container, since a Docker that
// runs without root counts users differently. Docker Desktop leaves no such files. Returns whether it did anything.
const notMine = (p) => { const s = fs.lstatSync(p); return s.uid !== process.getuid() || (s.isDirectory() && fs.readdirSync(p).some((n) => notMine(path.join(p, n)))); };
function giveBack(dir) {
  if (process.platform !== 'linux' || process.getuid() === 0 || !isDir(dir) || !notMine(dir)) return false;
  const image = anyImage();
  if (!image) return false;
  const mine = tempFolder('tools');
  const r = docker(['run', '--rm', '--pull', 'never', '--network', 'none', '--userns', 'host', '--user', '0', '--entrypoint', 'sh', ...mount(mine, '/mine'), ...mount(dir, '/give', false), image,
    '-c', 'chown -Rh "$(stat -c %u:%g /mine)" /give']);
  fs.rmdirSync(mine);
  return r.status === 0;
}
// Docker can hold a folder for a moment after its container stops, so a removal that fails is tried again.
function removeTree(p, tries = 4) {
  for (let i = 1; ; i++) {
    try { removeEntries(p); return; } catch (e) { if (i >= tries) throw e; if (i > 1 || !giveBack(p)) sleep(500 * i); }
  }
}

// ---------- the run log (section 4.3) ----------
// One line for each call of a fixed command and each tool of a TOOLS run, in the script's own words: no finding
// details and no secret values. A log that can't be written never fails a command.
const current = { command: 'tools', target: '-' };
let detail = '';
const NOTE_MAX = 1000;
const clean = (s, max = 300) => String(s ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, max);
const logFile = (d = new Date()) => path.join(AUDIT_DIR, 'logs', `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.log`);
function log(...parts) {
  if (!AUDIT_DIR) return;
  try {
    const d = new Date();
    fs.mkdirSync(path.join(AUDIT_DIR, 'logs'), { recursive: true });
    fs.appendFileSync(logFile(d), [`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`, ...parts.map((p) => (p && typeof p === 'object' ? clean(p.text, p.max) : clean(p)))].join(' · ') + '\n');
  } catch { /* the log is a record, never a reason to stop */ }
}
const fail = (msg, code = 2) => {
  console.error(`audit-tools: ${msg}`);
  log(current.command, current.target, `exit ${code}`, `bad input: ${msg}`);
  process.exit(code);
};

// Options of the fixed commands: every one takes a value; --remove and --read may repeat.
function parse(args, allowed) {
  const o = { _: [], remove: [], read: [] };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const key = a.slice(2);
    if (!allowed.includes(key)) fail(`unknown option ${a}`);
    const v = args[++i];
    if (v === undefined || v.startsWith('--')) fail(`${a} needs a value`);
    if (key === 'remove' || key === 'read') o[key].push(v); else o[key] = v;
  }
  return o;
}
// A target is a folder under the root, or a path. The audit's own folders are never targets (section 3.1).
function target(arg, { auditFolder = false } = {}) {
  if (!arg) fail('give a target: a folder name under the root, or a path');
  if (arg === '_audit') {
    if (!auditFolder) fail('`_audit` is the audit\'s own folder, never a target (section 3.1)');
    return { name: '_audit', dir: AUDIT_DIR, own: true };
  }
  const dir = path.resolve(ROOT, arg);
  if (!isDir(dir)) fail(`${dir} is not a folder`);
  const under = (base) => { const r = path.relative(base, dir); return !r || (!r.startsWith('..') && !path.isAbsolute(r)); };
  if (!under(ROOT) && !READ_DIRS.some(under)) fail(`${dir} is neither under the root, ${ROOT}, nor in a folder the audit was started with. ${OUTSIDE_HOW}`);
  const rel = path.relative(ROOT, dir);
  if (dir === ROOT || rel === '.claude' || rel.split(path.sep)[0] === '_audit' || rel.split(path.sep)[0] === '.claude')
    fail(`${dir} is never a target (section 3.1)`);
  if (!ROOT_INSTALL && inPlanFolder(dir)) fail(`${dir} is the audit's own plan folder, never a target (section 3.1)`);
  return { name: path.basename(dir), dir, own: false, git: fs.existsSync(path.join(dir, '.git')) };
}
const inPlanFolder = (p) => { const rel = path.relative(realPath(PLAN_DIR), realPath(p)); return !rel || (!rel.startsWith('..') && !path.isAbsolute(rel)); };
// The folder the audit writes in: <target>/<docs>/audit, or _audit itself.
function auditFolder(t, docs) {
  if (t.own) return t.dir;
  if (!docs) fail('--docs is required: the target\'s documentation folder (section 9.1), for example --docs docs');
  const d = docs.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  if (!d || path.isAbsolute(docs) || d.split('/').includes('..')) fail(`--docs must be a folder inside the target, not ${docs}`);
  return { path: path.join(t.dir, ...d.split('/'), 'audit'), rel: `${d}/audit` };
}

// ---------- session (a plugin install's start check, DEFECT_AUDIT.md 12.1) ----------
// A plugin can't bring tool limits of its own, so its launcher starts the session with them and leaves two marks: the
// root it was started in (AUDIT_PLAYBOOK_ROOT) and, from a start hook in the settings file that holds the limits, the
// ID of the session they were loaded in (AUDIT_PLAYBOOK_LIMITS). Without both, no command but help, preflight and this
// one runs, so a session started or resumed any other way can't carry on an audit. The ID is compared because a
// program started from an audit session inherits both marks: a second Claude Code session opened in that way has
// neither the limits nor the same ID. In a root install the root's own settings hold the limits and step 2 of a run
// checks them.
function startProblem() {
  if (ROOT_INSTALL) return '';
  const given = process.env.AUDIT_PLAYBOOK_ROOT, limits = process.env.AUDIT_PLAYBOOK_LIMITS;
  if (given && !ROOT) return `the root it was given, ${given}, is not a folder`;
  if (given && !limits) return 'the start hook of the audit\'s settings left no mark in this session. Either the audit\'s launcher did not start it, or hooks are turned off in your settings (disableAllHooks)';
  if (!given || limits !== process.env.CLAUDE_CODE_SESSION_ID) return 'the audit\'s launcher did not start this session, so the audit\'s tool limits are not loaded';
  return '';
}
function howToStart() {
  if (isFile(path.join(process.cwd(), '_audit', PLAN_FILES[0][1]))) {
    return 'This folder\'s _audit folder holds a copy of the plan. If you installed the audit there yourself, start Claude Code here,\n'
      + 'in a terminal, and type /audit <your request>. If you did not, someone else put it there: start nothing from it, and delete it.';
  }
  // An installed plugin's folder is cache/<marketplace>/<plugin>/<version> below Claude Code's plugins folder; the start
  // command that outlives an update is in data/<plugin>-<marketplace>, once the launcher has put it there.
  const m = PLAN_DIR.match(/^(.+)[\\/]cache[\\/]([^\\/]+)[\\/]([^\\/]+)[\\/][^\\/]+$/);
  const lasting = m && path.join(m[1], 'data', `${m[3]}-${m[2]}`.replace(/[^A-Za-z0-9_-]/g, '-'), 'start.mjs');
  // `node` where the path holds one that is new enough, else the one this script runs on by its full name: the copy that
  // only the audit uses (setup/node.sh).
  const plain = Number((run('node', ['--version']).stdout.match(/^v(\d+)/) || [])[1]) >= 22;
  const windows = process.platform === 'win32';
  const node = plain ? 'node' : `${windows ? '& ' : ''}"${process.execPath}"`;
  return 'Start the audit in a terminal, in the folder that holds your projects, with:\n'
    + `  ${node} "${lasting && isFile(lasting) ? lasting : path.join(PLAN_DIR, 'start.mjs')}" "<your request>"\n`
    + (plain || !windows ? '' : 'That line is for PowerShell. In Git Bash or the Command Prompt, leave out the & at its start.\n')
    + 'To go back to an audit session, put --resume in place of the request, and choose it from the list.\n'
    + REQUESTS;
}
// What a request looks like, for someone who has not started an audit yet (README.md, "What to ask for").
const REQUESTS = 'A request names a run and a project folder in the root, for example:\n'
  + '  R-QUICK on my-app                         a health check: scanners, install, build and tests; no agents\n'
  + '  R-STANDARD on my-app, goal: correctness   agents review the areas a goal picks (also: safety of users and\n'
  + '                                            data, production readiness, user experience, showcase quality ...)\n'
  + '  M-STANDARD on my-app                      defects and improvement ideas together\n'
  + '  Fix batch 1 from the latest audit in my-app\n'
  + 'A request that names no run gets a list of the runs that fit, with what each costs, and nothing starts before\n'
  + 'you confirm the scope. In place of the request, --check lists what this computer still needs. More: '
  + path.join(PLAN_DIR, 'README.md');
function session() {
  if (ROOT_INSTALL) { say(`ROOT INSTALL: the limits are in ${path.join(ROOT, '.claude', 'settings.json')}, and step 2 of a run checks them.`); detail = 'root install'; return 0; }
  const bad = startProblem() || (realPath(process.cwd()).toLowerCase() === realPath(ROOT).toLowerCase() ? '' : `the working folder is ${process.cwd()}, not the root, ${ROOT}`);
  if (bad) { say(`NOT AN AUDIT SESSION: ${bad}. Nothing was run.`); say(howToStart()); detail = 'not an audit session'; return 1; }
  say('SESSION OK: the audit\'s launcher started this session, with the audit\'s tool limits.');
  say(`root: ${ROOT}`);
  say(`records folder: ${AUDIT_DIR}`);
  say(`plan folder: ${PLAN_DIR}`);
  say(`plan files: ${planVersions().map(([name, , version]) => `${name} ${version || 'absent'}`).join(', ')}`);
  // The tamper check names each file by its full path and cuts the folder from each line (DEFECT_AUDIT.md 12.4): a cd
  // into the plan folder asks once the settings deny any file to Read. Field 1 (the hash and what stands before the
  // path's first /) is always kept, so a wrong number could garble the names but never hide a changed hash.
  const slashed = PLAN_DIR.replace(/\\/g, '/');
  say(`tamper check (section 12.4): name each file as "${slashed}/<file>", written out, and add | cut -d/ -f1,${slashed.split('/').length + 1}- before | diff`);
  // Claude Code gives some sessions no scratchpad. The launcher lets a session use this folder unasked (start.mjs).
  if (process.env.AUDIT_PLAYBOOK_SCRATCH) say(`scratchpad, only if your instructions name none: ${path.join(process.env.AUDIT_PLAYBOOK_SCRATCH, process.env.CLAUDE_CODE_SESSION_ID, 'scratchpad')}`);
  detail = 'session ok';
  return 0;
}
// Each plan file's name, path and version line ('' when the file is absent), for the ledger line and for session.
const planVersions = () => PLAN_FILES.map(([name, f]) => {
  const pf = path.join(PLAN_DIR, f);
  return [name, pf, isFile(pf) ? (fs.readFileSync(pf, 'utf8').match(/^Version:\s*(\S+)/m) || [])[1] || 'no version' : ''];
});

// ---------- preflight ----------
function hiddenTemps() {
  const made = temps().flatMap((t) => { try { return [fs.mkdtempSync(path.join(t, `audit-tools-${process.pid}-`))]; } catch { return []; } });
  try {
    for (const d of made) fs.writeFileSync(path.join(d, 'seen'), '');
    return unseen(made.map((d) => [d, 'seen'])).map((d) => path.dirname(d));
  } finally { for (const d of made) fs.rmSync(d, { recursive: true, force: true }); }
}
// The version of the Claude Code that runs this session, as the session's own variable names it, for the result
// file's header (section 9.3): '' outside a session, or where the variable has another form.
const claudeCodeVersion = () => (/^claude-code_(\d+)-(\d+)-(\d+)/.exec(process.env.AI_AGENT || '') || []).slice(1).join('.');
function preflight() {
  say(`node ${process.version}`);
  say(firstLine(run('git', ['--version']).stdout) || 'git: not found');
  say(`claude code: ${claudeCodeVersion() || 'version not named in this session; the user can read it with claude --version'}`);
  const v = docker(['version', '--format', '{{.Server.Version}}']);
  const up = v.status === 0;
  // A Linux VM such as a Claude Code cloud session has the engine installed but not started (DEFECT_AUDIT.md 13.2).
  const dockerd = !up && process.platform === 'linux' && (process.env.PATH || '').split(':').some((d) => d && isFile(path.join(d, 'dockerd')));
  const state = !dockerd && v.error?.code === 'ENOENT' ? 'not found' : 'not running';
  say(up ? `docker ${v.stdout.trim()}` : `docker: ${state}${dockerd ? '; dockerd is installed here, and a session running as root starts it with: '
    + 'dockerd > /tmp/dockerd.log 2>&1 & (DEFECT_AUDIT.md 13.2)' : state === 'not found' ? '; to get it: https://docs.docker.com/get-docker/' : ''}`);
  let missing = 0;
  for (const [key, image] of Object.entries(IMAGES)) {
    const digest = up ? imageInfo(image) : null;
    if (!up || digest) { say(`image ${key}: ${image} ${up ? `present (${digest})` : `not checked, since Docker was ${state}`}`); continue; }
    missing++;
    // What it is for, so that a run asks the user only for the images its target needs. The launcher reads these lines.
    const use = CONFIG.uses?.[key];
    const from = BUILDS[key] ? path.join(HERE, BUILDS[key]) : null;
    say(`image ${key}: ${image} MISSING${use ? ` (for ${use.for}, about ${use.gb} GB)` : ''}; ${from ? `it is built here, by hand: docker build -t ${image} -f "${from}" "${HERE}"` : `once the user says yes: docker pull ${image}`}`);
  }
  // The folders every step works in: its own temp folder and the session's scratchpad.
  const hidden = up ? hiddenTemps() : [];
  for (const d of hidden) say(`folder ${d}: NOT SEEN by Docker, which gives a container an empty folder in its place; ${sharing(hidden)}`);
  if (up) for (const o of orphans()) say(`left over: container ${o.name} (${o.status}), ${orphanWhy(o)}; finish removes it`);
  for (const f of orphanTemps()) say(`left over: temp folder ${f.path}, made by process ${f.pid}, which has ended; finish removes it`);
  say(!up ? `FAIL: ${state === 'not found' ? 'Docker is not installed, or not on the path: give the user the link' : 'start Docker, or ask the user to'} (section 4.3).`
    : hidden.length ? 'FAIL: ask the user to share that folder with Docker: until then no scan, install or test can run (section 4.3).'
    : missing ? 'FAIL: ask the user to approve the missing images this audit needs; it runs without the others (section 4.3).'
      : 'PASS: Docker is running and every image is present.');
  detail = !up ? `Docker ${state}` : hidden.length ? `Docker can't see ${hidden.join(' and ')}` : missing ? `${missing} image(s) missing` : 'Docker running, every image present';
  return up && !missing && !hidden.length ? 0 : 1;
}

// ---------- discover (section 3.1) ----------
function discover() {
  const MANIFESTS = ['package.json', 'composer.json', 'pyproject.toml', 'requirements.txt', 'setup.py', 'Cargo.toml', 'go.mod',
    'build.gradle', 'build.gradle.kts', 'pom.xml', 'pubspec.yaml', 'Gemfile'];
  say(`root: ${ROOT}`);
  const rootSync = syncPlace(ROOT);
  say(`root sync: ${rootSync.synced ? `inside a synced folder (${rootSync.where}), and so is every folder below` : `not inside a synced folder (${SYNC_CHECKED})`}`);
  let folders = 0, loose = 0;
  for (const e of fs.readdirSync(ROOT, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = path.join(ROOT, e.name);
    if (e.isDirectory()) {
      if (e.name === '_audit' || e.name === '.claude' || (!ROOT_INSTALL && inPlanFolder(p))) { say(`folder ${e.name}: never a target (section 3.1)`); continue; }
      folders++;
      const marks = [];
      if (fs.existsSync(path.join(p, '.git'))) marks.push('git');
      for (const m of MANIFESTS) if (fs.existsSync(path.join(p, m))) marks.push(m);
      say(`folder ${e.name}: ${marks.length ? marks.join(', ') : 'no .git or manifest at its top level'}`);
    } else if (e.isFile()) {
      loose++;
      const st = fs.statSync(p);
      say(`loose file ${e.name}: ${st.size} bytes, modified ${localTime(st.mtime)}${e.name === 'CLAUDE.md' ? ' (never a target, section 3.1)' : ''}`);
    } else if (e.isSymbolicLink()) {
      let to = '';
      try { to = fs.realpathSync.native(p); } catch { /* a link to nothing */ }
      const sp = to ? syncPlace(to) : null;
      say(`link ${e.name}: ${to ? `leads to ${to}, ${sp.synced ? `inside a synced folder (${sp.where})` : 'not inside a synced folder'}` : 'leads nowhere'}`);
    } else say(`other ${e.name}`);
  }
  detail = `${folders} folders, ${loose} loose files`;
  return 0;
}

// ---------- integrity (section 3.1, parts 2 and 3; part 1 is the question to the user) ----------
function integrity(args) {
  const o = parse(args, []);
  const t = target(o._[0]);
  const sync = syncPlace(t.dir);
  const syncNote = sync.synced ? 'in a synced folder' : 'not in a synced folder';
  say(`integrity: ${t.name} (${t.dir})${path.resolve(sync.real).toLowerCase() === path.resolve(t.dir).toLowerCase() ? '' : `, whose real path is ${sync.real}`}`);
  say(sync.synced
    ? `part 1, sync: inside a synced folder (${sync.where}). Ask the user whether the sync app shows it as up to date: parts 2 and 3 below count only if it does.`
    : `part 1, sync: not inside a synced folder (${SYNC_CHECKED}). The question to the user does not apply: record "not a synced folder".`);
  if (!t.git) { say('Not a git repository: parts 2 and 3 apply to git repositories only.'); detail = `not a git repository; ${syncNote}`; return 0; }
  let ok = true;
  // Part 2: fsck, status without optional locks, and every ref resolves. None of these writes.
  const f = git(t.dir, ['fsck', '--full', '--no-progress']);
  const all = lines(f.stdout + f.stderr);
  const problems = all.filter((l) => /^(error|fatal|missing|broken|corrupt|bad)/i.test(l.trim()));
  const fsckOk = f.status === 0 && !problems.length;
  say(`part 2, git fsck --full: ${fsckOk ? 'ok' : `FAILED (exit ${f.status})`}; ${all.filter((l) => /^dangling/.test(l)).length} dangling object(s), which are harmless`);
  for (const p of problems.slice(0, 20)) say(`  ${p}`);
  const s = git(t.dir, ['--no-optional-locks', 'status', '--porcelain=v1', '-b']);
  const st = lines(s.stdout);
  const changed = st.filter((l) => !l.startsWith('##'));
  say(`part 2, git status: ${s.status === 0 ? 'ok' : `FAILED (exit ${s.status}) ${firstLine(s.stderr)}`}; ${st.find((l) => l.startsWith('##')) || ''}; ` +
    `${changed.filter((l) => !l.startsWith('??')).length} changed, ${changed.filter((l) => l.startsWith('??')).length} untracked`);
  const r = git(t.dir, ['for-each-ref', '--format=%(objectname) %(refname)']);
  const refs = lines(r.stdout).map((l) => ({ sha: l.slice(0, l.indexOf(' ')), ref: l.slice(l.indexOf(' ') + 1) }));
  const c = git(t.dir, ['cat-file', '--batch-check'], { input: refs.map((x) => x.sha).join('\n') + '\n' });
  const gone = new Set(lines(c.stdout).filter((l) => / missing$/.test(l)).map((l) => l.split(' ')[0]));
  const bad = refs.filter((x) => gone.has(x.sha));
  const refsOk = r.status === 0 && c.status === 0 && !bad.length;
  say(`part 2, refs: ${refsOk ? `ok, ${refs.length} resolve` : 'FAILED'}`);
  for (const x of bad) say(`  ${x.ref} points at missing object ${x.sha}`);
  if (!fsckOk || s.status !== 0 || !refsOk) ok = false;
  // Settings of the repository that name a program (host git, above). They fail no check; the user is told.
  const own = programSettings(t.dir).keys;
  if (own.length) {
    const it = own.length === 1 ? 'it' : 'them';
    say(`part 2, settings: ${own.length} setting${own.length === 1 ? '' : 's'} of this repository name${own.length === 1 ? 's' : ''} a program that git would start ` +
      `(the names are the repository's own text, untrusted): ${own.slice(0, 20).map((k) => clean(k, 80)).join(', ')}${own.length > 20 ? ', and more' : ''}. ` +
      `The audit's own git commands run with ${it} switched off. Tell the user: if they did not set ${it}, someone else did, and their own git commands in this folder start that program (section 3.1).`);
  }
  // Part 3: no "conflicted copy" file anywhere in the repository, .git included. Links are not followed.
  const hits = [];
  let seen = 0;
  const stack = [t.dir];
  while (stack.length) {
    const d = stack.pop();
    let entries = [];
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      seen++;
      if (/conflicted copy/i.test(e.name)) hits.push(path.relative(t.dir, path.join(d, e.name)));
      if (e.isDirectory() && !e.isSymbolicLink()) stack.push(path.join(d, e.name));
    }
  }
  say(`part 3, conflicted copies: ${hits.length ? `FAILED, ${hits.length} found` : 'none'} (${seen} entries checked, .git included)`);
  for (const h of hits.sort().slice(0, 50)) say(`  ${h}`);
  if (hits.length) ok = false;
  say(ok ? 'PASS' : 'FAIL: report it to the user at once as a Critical INTEGRITY finding; the audit never repairs (section 3.1).');
  detail = `${ok ? 'PASS' : `FAIL:${fsckOk ? '' : ' fsck'}${s.status === 0 ? '' : ' status'}${refsOk ? '' : ' refs'}${hits.length ? ` ${hits.length} conflicted copies` : ''}`}; ${syncNote}` +
    `${own.length ? `; ${own.length} program setting(s) of the repository switched off` : ''}`;
  return ok ? 0 : 1;
}

// ---------- facts (read-only git facts for the profile, section 3.2) ----------
// Commits made in a clone reach the target, so they need the name and address that Git uses there.
const NO_IDENTITY = 'Git has no name and email address for commits here, so the commits that an audit or a fixing session makes in its clone would fail. ' +
  'Before the scope gate, or before the first commit, ask the user to set them: git config --global user.name "<name>" and git config --global user.email "<address>"';
const canCommit = (dir) => git(dir, ['var', 'GIT_AUTHOR_IDENT']).status === 0;

function facts(args) {
  const o = parse(args, []);
  const t = target(o._[0]);
  say(`facts: ${t.name} (${t.dir})`);
  if (!t.git) { say('Not a git repository.'); detail = 'not a git repository'; return 0; }
  const g = (a) => git(t.dir, ['--no-optional-locks', ...a]).stdout.trim();
  const head = g(['rev-parse', 'HEAD']);
  say(`head: ${head} on ${g(['rev-parse', '--abbrev-ref', 'HEAD'])}`);
  say(`commits: ${g(['rev-list', '--count', 'HEAD'])}; last: ${g(['log', '-1', '--format=%ci'])}; first: ${firstLine(g(['log', '--reverse', '--format=%ci']))}`);
  say(`last subject (the target's own text, untrusted): ${g(['log', '-1', '--format=%s']).slice(0, 120)}`);
  // A remote address may carry a credential: only what follows it is shown.
  const remotes = lines(g(['remote', '-v'])).filter((x) => x.endsWith('(fetch)'));
  for (const l of remotes) say(`remote: ${l.replace(/\/\/[^/@\s]+@/, '//<redacted>@').replace(/\s+\(fetch\)$/, '')}`);
  // Whether the repository is public is the hosting service's fact: read with its own tool, in a command that only
  // reads (section 12.1). Only the owner and name taken from the remote's address are passed on.
  const address = ((remotes.find((x) => x.startsWith('origin\t')) || remotes[0] || '').split(/\s+/)[1]) || '';
  const hub = address.match(/^(?:https:\/\/(?:[^@/]+@)?github\.com\/|git@github\.com:)([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+?)(?:\.git)?\/?$/);
  let visibility = 'not read';
  if (!remotes.length) { visibility = 'no remote'; say('repository visibility: no remote'); }
  else if (!hub) say('repository visibility: not read (the remote is not a GitHub address); ask the user');
  else {
    const v = run('gh', ['repo', 'view', hub[1], '--json', 'visibility', '--jq', '.visibility'], { timeout: 20000 });
    if (v.status === 0 && /^[A-Za-z]+$/.test(v.stdout.trim())) {
      visibility = v.stdout.trim().toLowerCase();
      say(`repository visibility: ${visibility} (GitHub's record of ${hub[1]})`);
    } else say('repository visibility: not read (gh is not installed, not signed in or did not answer); ask the user');
  }
  for (const l of lines(g(['for-each-ref', 'refs/heads', '--format=%(refname:short) %(objectname:short) upstream=%(upstream:short) %(upstream:track)']))) say(`branch: ${l}`);
  say(`tags: ${lines(g(['tag', '--list'])).length}; stashes: ${lines(g(['stash', 'list'])).length}; ` +
    `commits on no remote: ${g(['rev-list', '--count', '--branches', '--not', '--remotes'])}`);
  say(canCommit(t.dir) ? 'commit name and address: set' : `commit name and address: not set. ${NO_IDENTITY}`);
  const st = lines(g(['status', '--porcelain=v1']));
  say(`working tree: ${st.filter((l) => !l.startsWith('??')).length} changed, ${st.filter((l) => l.startsWith('??')).length} untracked`);
  for (const l of st.slice(0, 30)) say(`  ${l}`);
  for (const d of ['docs', 'doc', 'documentation']) {
    if (!isDir(path.join(t.dir, d))) continue;
    const a = path.join(t.dir, d, 'audit');
    say(`documentation folder: ${d}/${isDir(a) ? `; ${d}/audit/ holds ${fs.readdirSync(a).length} entr${fs.readdirSync(a).length === 1 ? 'y' : 'ies'} (see audit-files)` : '; no audit folder yet'}`);
  }
  detail = `head ${head.slice(0, 10)}; visibility ${visibility}`;
  return 0;
}

// ---------- lock (run-sequence step 7: section 9.2, then 12.8) ----------
function lock(args) {
  const o = parse(args, ['docs', 'run', 'session']);
  const t = target(o._[0], { auditFolder: true });
  if (!o.run || !o.session) fail('--run and --session are required: the lock holds the run name, start time and session (section 12.8)');
  if (/[\r\n]/.test(o.run + o.session)) fail('--run and --session are one line each');
  if (sessionId(o.session).length < 8) fail('--session starts with the session\'s own ID, of 8 characters or more (section 12.8)');
  const af = auditFolder(t, o.docs);
  const folder = t.own ? af : af.path;
  let excluded = '';
  if (!t.own && t.git) {
    const probe = `${af.rel}/${LOCK}`;
    if (git(t.dir, ['check-ignore', '-q', probe]).status !== 0) {
      // A linked work tree or a submodule keeps its git folder elsewhere (its .git is a file), so git names the place.
      const named = git(t.dir, ['rev-parse', '--git-path', 'info/exclude']).stdout.trim();
      const ex = named ? path.resolve(t.dir, named) : path.join(t.dir, '.git', 'info', 'exclude');
      fs.mkdirSync(path.dirname(ex), { recursive: true });
      const old = fs.existsSync(ex) ? fs.readFileSync(ex, 'utf8') : '';
      fs.appendFileSync(ex, `${old && !old.endsWith('\n') ? '\n' : ''}# Local audit files and records (see DEFECT_AUDIT.md); never committed\n/${af.rel}/\n`);
      const shown = path.relative(t.dir, ex);
      say(`exclude entry added to ${shown.startsWith('..') || path.isAbsolute(shown) ? ex : shown.replace(/\\/g, '/')}: /${af.rel}/`);
      excluded = 'exclude entry added; ';
    } else say(`already ignored: ${af.rel}/`);
    if (git(t.dir, ['check-ignore', '-q', probe]).status !== 0) { say('FAIL: the folder is still not ignored; nothing else was written.'); detail = 'FAIL: the folder is still not ignored'; return 1; }
    const tracked = git(t.dir, ['ls-files', '-z', af.rel]).stdout.split('\0').filter(Boolean);
    if (tracked.length) {
      say(`FAIL: ${tracked.length} file(s) in ${af.rel}/ are tracked by git. Report it to the user; nothing is untracked (section 9.2).`);
      for (const f of tracked.slice(0, 20)) say(`  ${f}`);
      detail = `${excluded}FAIL: ${tracked.length} tracked file(s) in the audit folder`;
      return 1;
    }
  } else if (!t.own) say('Not a git repository: no exclude entry is needed.');
  const file = path.join(folder, LOCK);
  if (fs.existsSync(file)) {
    const age = (Date.now() - fs.statSync(file).mtimeMs) / 3600000;
    say(`LOCKED: ${file} exists${age > 24 ? ' and is over 24 hours old, so probably dead' : ''}. Show it to the user and write nothing it covers (section 12.8):`);
    say(fs.readFileSync(file, 'utf8').trimEnd());
    detail = `${excluded}LOCKED: a lock exists`;
    return 3;
  }
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(file, `run: ${o.run}\nstarted: ${localTime()}\nsession: ${o.session}\n`, { flag: 'wx' });
  say(`lock created: ${file}`);
  // The session's ID goes in the run log too, which outlives the lock, so its transcript can be found later.
  detail = `${excluded}lock created for ${o.run}; session ${sessionId(o.session)}`;
  return 0;
}

// ---------- clone (ground rule 2) ----------
function clone(args) {
  const o = parse(args, ['to']);
  const t = target(o._[0]);
  if (!o.to) fail('--to is required: where the throwaway clone goes, outside any synced folder');
  const dest = path.resolve(o.to);
  const bad = clonePlaceProblem(dest);
  if (bad) fail(`the clone path, ${dest}, is ${bad}; use the session scratchpad or system temp`);
  const asks = askFolder(dest);
  if (asks) fail(`the clone path holds a folder named ${asks} (${dest}). Claude Code asks the user before every file write under a folder named ${ASK_FOLDERS.join(', ')}, even in a scratchpad, so an agent working there would stop at each scratch file. Use another name, for example tracks/<label>/clone`);
  if (fs.existsSync(dest)) fail(`${dest} already exists`);
  // The key of the marks comes first: without it, what is copied here could not be told as a clone afterwards.
  let key = null;
  try { key = markKey(true); } catch { /* said below */ }
  if (!key) { say(`FAIL: the key for the clone marks could not be made in ${path.dirname(keyFile())}; nothing was cloned.`); detail = 'FAIL: no key for the clone marks'; return 1; }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const ownScratch = () => {
    if (plainFolderOrNone(path.join(dest, SCRATCH))) return false;
    removeTree(dest);
    say(`FAIL: ${t.name} holds an entry named ${SCRATCH} that is not a plain folder. In a clone that name is the audit's own scratch folder, and a link there would lead a container outside the clone, so no clone was kept. Tell the user.`);
    detail = `FAIL: the target's own ${SCRATCH} is not a plain folder`;
    return true;
  };
  if (t.git) {
    const r = gitRun(null, ['clone', '-q', '--local', '--no-hardlinks', t.dir, dest]);
    if (r.status !== 0) { say(`FAIL: git clone exited ${r.status}: ${firstLine(r.stderr)}`); detail = `FAIL: git clone exited ${r.status}`; return 1; }
    if (ownScratch()) return 1;
    writeMark('clone', dest, [t.dir, localTime()]);
    // The scratch folder is ignored in the clone only, so no commit made there can hold it.
    fs.mkdirSync(path.join(dest, '.git', 'info'), { recursive: true });
    fs.appendFileSync(path.join(dest, '.git', 'info', 'exclude'), `\n# A fixing session's own scratch files (DEFECT_AUDIT.md section 10); never committed\n/${SCRATCH}/\n`);
    fs.mkdirSync(path.join(dest, SCRATCH), { recursive: true });
    // The target may have a name and address of its own, or the user's settings may give it one for its folder: in the
    // clone Git would use neither. A value that begins with a dash would be read as an option.
    for (const k of ['user.name', 'user.email']) {
      const v = git(t.dir, ['config', '--get', k]).stdout.trim();
      if (v && !v.startsWith('-')) git(dest, ['config', '--local', k, v]);
    }
    const at = git(dest, ['rev-parse', 'HEAD']).stdout.trim();
    say(`cloned ${t.name} at ${at} to ${dest}`);
    const dirty = lines(git(t.dir, ['--no-optional-locks', 'status', '--porcelain=v1']).stdout).length;
    if (dirty) say(`note: the target has ${dirty} uncommitted change(s); the clone holds only the committed state (ground rule 2).`);
    if (!canCommit(dest)) say(`note: ${NO_IDENTITY}`);
    detail = `cloned at ${at.slice(0, 10)}${dirty ? `; ${dirty} uncommitted change(s) left out` : ''}`;
  } else {
    // A link is copied as the link it is: made absolute, as Node does by default, it would lead back into the target.
    fs.cpSync(t.dir, dest, { recursive: true, verbatimSymlinks: true });
    if (ownScratch()) return 1;
    writeMark('copy', dest, [t.dir, localTime()]);
    fs.mkdirSync(path.join(dest, SCRATCH), { recursive: true });
    say(`copied ${t.name} (not a git repository) to ${dest}`);
    detail = 'copied (not a git repository)';
  }
  return 0;
}

// ---------- audit-files (hashes for steps 5 and 14) ----------
function auditFiles(args) {
  const o = parse(args, ['docs']);
  const t = target(o._[0], { auditFolder: true });
  const af = auditFolder(t, o.docs);
  const folder = t.own ? af : af.path;
  say(`audit files: ${folder}`);
  if (!isDir(folder)) { say('The folder does not exist yet.'); say(`now: ${localTime()}`); detail = 'no audit folder yet'; return 0; }
  let count = 0;
  const list = (dir, prefix) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = path.join(dir, e.name);
      if (e.isFile()) { count++; say(`${sha256(p)}  ${fs.statSync(p).size}  ${prefix}${e.name}`); }
      // The audit's own folder keeps its root-level result files in two subfolders (section 9.1).
      else if (e.isDirectory() && t.own && !prefix && ROOT_RESULTS.includes(e.name)) list(p, `${e.name}/`);
      else if (e.isDirectory()) say(`(folder)  ${prefix}${e.name}/`);
    }
  };
  list(folder, '');
  const fixes = t.git && !t.own ? fixCheck(t, folder) : null;
  say(`now: ${localTime()}`);
  detail = `${count} files${fixes ? `; fixes: ${fixes.on} on the branch, ${fixes.off} not on it, ${fixes.missing} not in the repository` : ''}`;
  return 0;
}

// Section 9.1: a finding marked `fixed` (a proposal `done`) whose resolved_in commit is not on the checked-out
// branch awaits a merge; it has not regressed. Read only: git cat-file, merge-base and branch --contains.
function fixCheck(t, folder) {
  const head = git(t.dir, ['rev-parse', '--abbrev-ref', 'HEAD']).stdout.trim() || 'HEAD';
  const n = { on: 0, off: 0, missing: 0 };
  const rows = [];
  for (const f of fs.readdirSync(folder).filter((x) => /^AUDIT-.+\.md$/.test(x) && !/-master-backlog\.md$/.test(x)).sort()) {
    const L = fs.readFileSync(path.join(folder, f), 'utf8').split(/\r?\n/);
    let open = false, id = null, status = null, sha = null;
    for (const l of L) {
      if (!open) { if (/^```ya?ml\s*$/.test(l)) { open = true; id = status = sha = null; } continue; }
      if (/^```\s*$/.test(l)) {
        open = false;
        if (!id || !['fixed', 'done'].includes(status) || !sha) continue;
        let where;
        if (git(t.dir, ['cat-file', '-e', `${sha}^{commit}`]).status !== 0) { n.missing++; where = 'not in the repository'; }
        else if (git(t.dir, ['merge-base', '--is-ancestor', sha, 'HEAD']).status === 0) { n.on++; where = `on ${head}`; }
        else {
          n.off++;
          const b = lines(git(t.dir, ['branch', '--contains', sha, '--format=%(refname:short)']).stdout);
          where = `NOT on ${head}${b.length ? ` (on ${b.join(', ')})` : ''}`;
        }
        rows.push(`  ${f}  ${id}  ${status} ${sha.slice(0, 10)}: ${where}`);
        continue;
      }
      let m = l.match(/^id:\s*([^\s#]+)/); if (m && !id) id = m[1];
      m = l.match(/^status:\s*([\w-]+)/); if (m && !status) status = m[1];
      m = l.match(/^resolved_in:\s*([0-9a-f]{7,40})\b/); if (m && !sha) sha = m[1];
    }
  }
  if (!rows.length) return null;
  say(`fix check: each fixed or done entry's resolved_in commit against ${head} (section 9.1):`);
  for (const r of rows) say(r);
  return n;
}

// ---------- finish (run-sequence step 16) ----------
function finish(args) {
  const o = parse(args, ['docs', 'session', 'remove']);
  const t = target(o._[0], { auditFolder: true });
  if (!o.session) fail('--session is required: a lock is removed only by the session that made it');
  const af = auditFolder(t, o.docs);
  const folder = t.own ? af : af.path;
  let code = 0, removed = 0, refused = 0, stuck = 0;
  // Only two kinds of thing are deleted: what this script made and marked (a clone, a copy, or the output of a
  // TOOLS run), where such a thing belongs, which is neither the root nor a synced folder; and a file or folder
  // inside the scratchpad of the session that asks.
  for (const d of o.remove.map((x) => path.resolve(x))) {
    const place = fs.existsSync(d) ? scratchPlace(d) : null;
    const scratch = !!place && place.inside && place.session === sessionId(o.session);
    const where = fs.existsSync(d) ? clonePlaceProblem(d) : '';
    const ours = !where && isDir(d) && (cloneMark(d) || markState('out', d) === 'ok');
    const old = !where && !ours && isDir(d) && ['clone', 'copy', 'out'].some((k) => markState(k, d) === 'old');
    if (!fs.existsSync(d)) say(`already gone: ${d}`);
    else if (SYNCED.test(d) || (!ours && !scratch)) {
      say(`REFUSED: ${d} is ${where || 'not a clone or tool output this script made'}${where ? '' : `, nor inside this session's scratchpad`}; it was left alone.` +
        `${old ? ' Its mark is from an older version of this script, which a copy could carry too: delete the folder by hand.' : ''}`);
      code = 1; refused++;
    }
    else {
      // An app still served from a clone here is stopped first (serve-stop does the same).
      for (const c of clonesIn(d, 2)) {
        const id = crypto.createHash('sha1').update(c.toLowerCase()).digest('hex').slice(0, 8);
        if (fs.existsSync(path.join(os.tmpdir(), `audit-serve-${id}`))) stopServe(serveNames(c), true);
      }
      try { removeTree(d); say(`removed: ${d}`); removed++; }
      catch (e) { say(`NOT REMOVED: ${d} could not be deleted (${e.code || e.message}); delete it by hand.`); code = 1; stuck++; }
    }
  }
  // Containers left by a timed step whose script ended, with their temp folders (orphans, above).
  let leftovers = 0;
  if (docker(['version', '--format', '{{.Server.Version}}']).status === 0) {
    for (const o of orphans()) {
      const folders = o.ended ? orphanFolders(o.name) : [];
      const gone = docker(['rm', '-f', o.name]).status === 0;
      say(`${gone ? 'removed' : 'NOT REMOVED'}: left-over container ${o.name}, ${orphanWhy(o)}`);
      if (!gone) { code = 1; continue; }
      leftovers++;
      for (const f of folders) {
        try { removeTree(f); say(`removed: its temp folder ${f}`); }
        catch (e) { say(`NOT REMOVED: its temp folder ${f} (${e.code || e.message}); delete it by hand.`); code = 1; }
      }
    }
  }
  // Temp folders whose script has ended and whose container is gone as well (orphanTemps, above).
  let leftTemps = 0;
  for (const f of orphanTemps()) {
    try { removeTree(f.path); say(`removed: left-over temp folder ${f.path}, made by process ${f.pid}, which has ended`); leftTemps++; }
    catch (e) { say(`NOT REMOVED: left-over temp folder ${f.path} (${e.code || e.message}); delete it by hand.`); code = 1; }
  }
  const counts = `${removed} removed, ${refused} refused${stuck ? `, ${stuck} not removed` : ''}${leftovers ? `, ${leftovers} left-over container(s) removed` : ''}${leftTemps ? `, ${leftTemps} left-over temp folder(s) removed` : ''}`;
  const file = path.join(folder, LOCK);
  let lockState = 'no lock';
  if (!fs.existsSync(file)) say(`no lock at ${file}`);
  else {
    const text = fs.readFileSync(file, 'utf8');
    const owner = (text.match(/^session:\s*(.*)$/m) || [])[1] || '';
    if (sessionId(owner) !== sessionId(o.session)) {
      say(`LOCKED by another session; it was left in place. Only the user releases it (section 12.8):`);
      say(text.trimEnd());
      detail = `${counts}; LOCKED by another session`;
      return 3;
    }
    fs.rmSync(file);
    say(`lock removed: ${file}`);
    lockState = 'lock removed';
  }
  if (isDir(folder)) say(`left in ${folder}: ${fs.readdirSync(folder).sort().join(', ') || '(nothing)'}`);
  detail = `${counts}; ${lockState}`;
  return code;
}

// ---------- note (the run log's line for what the script can't see) ----------
function note(args) {
  const o = parse(args, ['target']);
  const whole = clean(o._.join(' '), Infinity);
  const text = whole.slice(0, NOTE_MAX);
  if (!text) fail('give the note as one quoted sentence: what happened and what was done about it');
  log('note', o.target ? path.basename(o.target) : '-', { text, max: NOTE_MAX });
  say(`noted in ${logFile()}`);
  if (whole.length > NOTE_MAX) say(`The note was cut at ${NOTE_MAX} characters (it had ${whole.length}); put the rest in a second note.`);
  return 0;
}

// ---------- serve, serve-run, serve-stop (the clone's app and a headless browser, inside the sandbox; section 12.1) ----------
// The app runs from a work copy of the clone, in a container on a Docker network that has no way out; a browser
// container sits on the same network with the clone's scratch folder as its working folder. Nothing outside the
// two containers can reach the app, and neither can reach anything else.
function serveNames(arg) {
  if (!arg) fail('give the clone whose app is served');
  const dir = path.resolve(arg);
  if (notClone(dir)) fail(notClone(dir));
  if (clonePlaceProblem(dir)) fail(`the clone path, ${dir}, is ${clonePlaceProblem(dir)}`);
  const id = crypto.createHash('sha1').update(dir.toLowerCase()).digest('hex').slice(0, 8);
  const packages = CONFIG.browser?.packages || [];
  return { dir, id, net: `audit-serve-${id}`, app: `audit-serve-${id}-app`, browser: `audit-serve-${id}-browser`, packages,
    work: path.join(os.tmpdir(), `audit-serve-${id}`),
    deps: path.join(os.tmpdir(), `audit-browser-${crypto.createHash('sha1').update(`${IMAGES.browser} ${packages.join(' ')}`).digest('hex').slice(0, 8)}`) };
}
const exists = (name) => lines(docker(['ps', '-a', '--filter', `name=^${name}$`, '--format', '{{.Names}}']).stdout).includes(name);
// Stops what serve started for a clone. Quiet when there is nothing: finish calls it for every clone it removes.
function stopServe(n, quiet = false) {
  let left = 0;
  for (const c of [n.app, n.browser]) if (exists(c)) { const r = docker(['rm', '-f', c]); if (r.status === 0) say(`removed container ${c}`); else { left++; say(`NOT REMOVED: container ${c} (${firstLine(r.stderr)})`); } }
  if (lines(docker(['network', 'ls', '--filter', `name=^${n.net}$`, '--format', '{{.Name}}']).stdout).includes(n.net)) {
    const r = docker(['network', 'rm', n.net]);
    if (r.status === 0) say(`removed network ${n.net}`); else { left++; say(`NOT REMOVED: network ${n.net} (${firstLine(r.stderr)})`); }
  }
  if (fs.existsSync(n.work)) { try { removeTree(n.work); say(`removed the served copy ${n.work}`); } catch (e) { left++; say(`NOT REMOVED: ${n.work} (${e.code || e.message}); delete it by hand.`); } }
  else if (!quiet) say('no served copy to remove');
  return left;
}
// The number of files under a folder and their total size, to tell whether a saved copy is still whole.
function treeSize(dir, skip) {
  let files = 0, bytes = 0;
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (p === skip) continue;
      if (e.isDirectory()) walk(p);
      else { files++; try { bytes += fs.lstatSync(p).size; } catch { /* counted, its size unknown */ } }
    }
  };
  if (fs.existsSync(dir)) walk(dir);
  return { files, bytes };
}
function serve(args) {
  const o = parse(args, ['start', 'port', 'image', 'setup', 'install', 'env']);
  const n = serveNames(o._[0]);
  const recipe = (CONFIG.serves || []).find((r) => (r.when || []).every((f) => fs.existsSync(path.join(n.dir, f))));
  const start = o.start || recipe?.start, port = Number(o.port || recipe?.port), setup = o.setup ?? recipe?.setup;
  // --image is an image's full name, or its key in tools.json (node, php, python), as a recipe names it.
  const keyed = o.image && Object.hasOwn(IMAGES, o.image);
  const image = o.image ? (keyed ? IMAGES[o.image] : o.image) : IMAGES[recipe?.image];
  if (!start || !(port > 0) || !image) fail('no serve recipe in tools.json fits this clone: give --start "<command>", --port <number> and --image <image, or its key in tools.json>');
  const env = { ...(recipe?.env || {}) };
  for (const pair of (o.env || '').split(',').map((x) => x.trim()).filter(Boolean)) {
    const at = pair.indexOf('=');
    if (at < 1 || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(pair.slice(0, at))) fail(`--env is NAME=value pairs joined by commas, not ${pair}`);
    env[pair.slice(0, at)] = pair.slice(at + 1);
  }
  if (docker(['version', '--format', '{{.Server.Version}}']).status !== 0) { say('FAIL: Docker is not running.'); detail = 'FAIL: Docker not running'; return 1; }
  for (const [what, img] of [['the app', image], ['the browser', IMAGES.browser]]) {
    if (!img || !imageInfo(img)) { say(`FAIL: the image for ${what} (${img || 'images.browser in tools.json'}) is missing; pulling one is a download the user approves (section 4.3).${what === 'the app' && o.image && !keyed ? ` --image takes an image's full name, or a key from tools.json: ${Object.keys(IMAGES).join(', ')}.` : ''}`); detail = `FAIL: image for ${what} missing`; return 1; }
  }
  if (exists(n.app) || exists(n.browser)) { say(`FAIL: this clone is already served (${n.app}); stop it first with serve-stop.`); detail = 'FAIL: already served'; return 1; }
  if (fs.existsSync(n.work)) removeTree(n.work);
  const stop = (why, r) => { say(`FAIL: ${why}`); if (r) say(mask((r.stdout + r.stderr).split(/\r?\n/).slice(-40).join('\n').trimEnd())); stopServe(n, true); detail = `FAIL: ${why}`; return 1; };
  const scratch = path.join(n.dir, SCRATCH);
  if (!plainFolderOrNone(scratch)) return stop(`the clone's ${SCRATCH} is not a plain folder, so the browser's container can't be given it to write in`);
  // Install and build as the tool run does (installs with the network and their scripts off, builds without it first).
  if (tools([n.dir, ...(o.install ? ['--install', o.install, '--test', 'true', '--test-image', image] : [])], { testsOnly: true, prepare: { work: n.work } })) return stop('the install or the build did not pass (above)');
  if (!fs.existsSync(n.work)) { fs.cpSync(n.dir, n.work, { recursive: true, verbatimSymlinks: true }); linuxEndings(n.dir, n.work); }
  if (setup) {
    const r = dockerTimed(['--rm', '--pull', 'never', '--network', 'none', ...mount(n.work, '/app', false), '-w', '/app', image, 'sh', '-c', setup], OFF_MINUTES);
    if (r.status !== 0) return stop(`the setup command ${r.timedOut ? `passed ${OFF_LIMIT}` : `exited ${r.status}`}`, r);
    say('setup: exit 0');
  }
  // The browser's driver packages, fetched once with the network and their install scripts off, then reused.
  // The saved copy is reused only while it still holds what was installed: the marker records the number of files
  // and their size, and a copy that no longer matches (a cleanup of the temp folder can empty it and leave the
  // marker) or that has no such record is removed and installed again.
  const ok = path.join(n.deps, 'node_modules', '.audit-tools-ok');
  const record = () => { const t = treeSize(path.join(n.deps, 'node_modules'), ok); return `files ${t.files} bytes ${t.bytes}`; };
  if (n.packages.length && fs.existsSync(n.deps)) {
    const was = fs.existsSync(ok) ? fs.readFileSync(ok, 'utf8').split(/\r?\n/)[1] || '' : '';
    const now = was ? record() : '';
    if (!was || was !== now) {
      say(`browser packages: the saved copy ${was ? `no longer matches its record (${was}; now ${now})` : 'has no record of what it held'}; installing them again`);
      try { removeTree(n.deps); } catch (e) { return stop(`the saved browser packages could not be removed (${e.code || e.message}): ${n.deps}`); }
    }
  }
  if (n.packages.length && !fs.existsSync(ok)) {
    fs.mkdirSync(n.deps, { recursive: true });
    const r = online(() => dockerNet(['--rm', '--pull', 'never', ...mount(n.deps, '/deps', false), '-w', '/deps', IMAGES.browser, 'sh', '-c',
      `[ -f package.json ] || npm init -y >/dev/null 2>&1; npm install ${n.packages.join(' ')} --ignore-scripts --no-audit --no-fund`]));
    if (r.status !== 0) return stop(`the browser's packages could not be installed (${r.timedOut ? `the step passed ${LIMIT} twice` : `exit ${r.status}`})`, r);
    giveBack(n.deps);
    fs.writeFileSync(ok, `${n.packages.join(' ')}\n${record()}\n`);
    say(`browser packages installed: ${n.packages.join(', ')}`);
  }
  let r = docker(['network', 'create', '--internal', n.net]);
  if (r.status !== 0) return stop('the network could not be made', r);
  r = docker(['run', '-d', '--pull', 'never', ...KEPT_IN, '--name', n.app, '--network', n.net, '--network-alias', 'audit-app', ...Object.entries(env).flatMap(([k, v]) => ['-e', `${k}=${v}`]),
    ...mount(n.work, '/app', false), '-w', '/app', image, 'sh', '-c', start]);
  if (r.status !== 0) return stop('the app container did not start', r);
  fs.mkdirSync(scratch, { recursive: true });
  r = docker(['run', '-d', '--pull', 'never', ...KEPT_IN, '--name', n.browser, '--network', n.net, ...mount(scratch, '/work', false),
    ...(n.packages.length ? mount(path.join(n.deps, 'node_modules'), '/work/node_modules') : []), '-w', '/work', IMAGES.browser, 'sleep', 'infinity']);
  if (r.status !== 0) return stop('the browser container did not start', r);
  // Not "app": browsers force HTTPS for that name, as they do for the .app domain.
  const url = `http://audit-app:${port}/`;
  let up = false;
  for (let i = 0; i < 60 && !up; i++) {
    up = docker(['exec', n.browser, 'node', '-e', `fetch(${JSON.stringify(url)}).then(()=>process.exit(0)).catch(()=>process.exit(1))`], { timeout: 20000 }).status === 0;
    if (!up) { if (!lines(docker(['ps', '--filter', `name=^${n.app}$`, '--format', '{{.Names}}']).stdout).length) break; sleep(1000); }
  }
  if (!up) return stop('the app did not answer within a minute; the end of its output:', docker(['logs', '--tail', '40', n.app]));
  say(`serving ${n.dir}${recipe && !o.start ? ` (recipe: ${recipe.name})` : ''}`);
  say(`app: ${url} from the browser container only; the network ${n.net} has no way out`);
  say(`browser: ${IMAGES.browser}; its working folder /work is the clone's ${SCRATCH}/ folder`);
  say('Run a script with: serve-run <clone> --in browser --run "node <script>"; stop with: serve-stop <clone>');
  detail = `serving on port ${port}${recipe && !o.start ? `, recipe ${recipe.name}` : ''}`;
  return 0;
}
function serveRun(args) {
  const o = parse(args, ['in', 'run', 'detach']);
  const n = serveNames(o._[0]);
  if (!['app', 'browser'].includes(o.in)) fail('--in is app or browser: the container the command runs in');
  if (!o.run) fail('--run is required: the command, for example --run "node walk.mjs"');
  const name = o.in === 'app' ? n.app : n.browser;
  if (!exists(name)) { say(`FAIL: nothing is served for this clone; start it with serve.`); detail = 'FAIL: not served'; return 1; }
  const r = docker(['exec', ...(o.detach === 'yes' ? ['-d'] : []), '-w', o.in === 'app' ? '/app' : '/work', name, 'sh', '-c', o.run], { timeout: Math.round(OFF_MINUTES * 60000) });
  const outText = mask((r.stdout + r.stderr).split(/\r?\n/).slice(-200).join('\n').trimEnd());
  if (outText) say(outText);
  say(r.timedOut ? `STOPPED WAITING: the command passed ${OFF_LIMIT}; it may still be running in the container.` : `exit ${r.status}`);
  detail = `in ${o.in}: ${r.timedOut ? 'passed the limit' : `exit ${r.status}`}`;
  return r.status === 0 ? 0 : 1;
}
function serveStop(args) {
  const o = parse(args, []);
  const left = stopServe(serveNames(o._[0]));
  detail = left ? `${left} not removed` : 'stopped';
  return left ? 1 : 0;
}

// ---------- scratch-run (a script of the session's own, in a container that sees only its scratchpad) ----------
// A session's own shell command asks the user each time. A script it wrote to sort findings or build a draft
// runs here instead: in a container with no network, where the one folder it can write is the scratchpad folder
// it names. A file from outside comes in read-only, and only from where an audit session reads anyway.
const SCRATCH_IMAGES = ['node', 'python', 'php'];
function scratchRun(args) {
  const o = parse(args, ['run', 'image', 'read']);
  if (!o._[0]) fail('give the folder the command runs in: the session\'s scratchpad, or a folder inside it');
  const dir = path.resolve(o._[0]);
  if (!isDir(dir)) fail(`${dir} is not a folder`);
  const place = scratchPlace(dir);
  if (!place) fail(`${dir} is not a session's scratchpad or a folder inside one (a folder named scratchpad below ${temps().join(' or ')}, outside any synced folder)`);
  if (!o.run) fail('--run is required: the command, for example --run "node assemble.mjs"');
  const key = o.image || 'node';
  if (!SCRATCH_IMAGES.includes(key) || !IMAGES[key]) fail(`--image is one of these keys in tools.json: ${SCRATCH_IMAGES.join(', ')}; not ${key}`);
  const planDirs = [...new Set([PLAN_DIR, AUDIT_DIR])];
  const mounts = [], names = new Set();
  for (const f of o.read.map((x) => path.resolve(x))) {
    if (!isFile(f)) fail(`--read ${f} is not a file`);
    const real = fs.realpathSync.native(f);
    if (AUDIT_DIR && real.toLowerCase() === realPath(keyFile()).toLowerCase()) fail('--read does not take the key of the clone marks');
    const inPlan = planDirs.some((d) => insideOf(realPath(d), real));
    const folder = path.dirname(real);
    const inAudit = path.basename(folder) === 'audit' && (isFile(path.join(folder, LEDGER)) || isFile(path.join(folder, LOCK)));
    // A workflow's or a background task's output: Claude Code keeps it as <temp>/claude/…/tasks/<id>.output.
    const inTasks = temps().some((t) => insideOf(path.join(t, CLAUDE_TEMP), real)) && path.basename(folder) === 'tasks' && path.extname(real) === '.output' && !SYNCED.test(real);
    // A file the session or its agents left elsewhere in the same scratchpad, such as an agent's results.
    const own = scratchPlace(real);
    const inPad = !!own && own.root.toLowerCase() === place.root.toLowerCase();
    if (!inPlan && !inAudit && !inTasks && !inPad) fail(`--read takes a file in ${planDirs.join(' or ')}, in a project's audit folder (one holding ${LEDGER} or ${LOCK}), a workflow's output file (<temp>/${CLAUDE_TEMP}/…/tasks/<id>.output), or a file elsewhere in the same scratchpad (${place.root}), not ${f}`);
    const name = path.basename(real);
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name)) fail(`--read ${f}: the file's name holds a character this command does not pass on`);
    if (names.has(name.toLowerCase())) fail(`two --read files are both named ${name}`);
    names.add(name.toLowerCase());
    mounts.push(...mount(real, `/in/${name}`));
  }
  const image = IMAGES[key];
  if (!imageInfo(image)) { say(`FAIL: the image ${image} is missing; preflight says how to get it.`); detail = 'FAIL: the image is missing'; return 1; }
  const r = dockerTimed(['--rm', '--pull', 'never', '--network', 'none', ...mount(place.real, '/work', false), ...mounts, '-w', '/work', image, 'sh', '-c', o.run], OFF_MINUTES);
  giveBack(place.real);
  const outText = mask((r.stdout + r.stderr).split(/\r?\n/).slice(-200).join('\n').trimEnd());
  if (outText) say(outText);
  if (r.status === 127 && /\bgit: (?:command )?not found/.test(outText))
    say('The images hold no git. A git command on a clone or a target goes through this script\'s git command: ' + `${CALL} git <clone or target> <git command> [arguments].`);
  say(r.timedOut ? `STOPPED: the command passed ${OFF_LIMIT}.` : `exit ${r.status}`);
  if (r.status) sayUnseen(place.real);
  detail = `session ${place.session}, ${key}${names.size ? `, ${names.size} file(s) read` : ''}: ${clean(o.run, 100)}; ${r.timedOut ? 'passed the limit' : `exit ${r.status}`}`;
  return r.status === 0 ? 0 : 1;
}

// ---------- merge-check (a fixing session's batch branch against the other batch branches, section 10) ----------
function mergeCheck(args) {
  const o = parse(args, ['branch']);
  if (!o._[0]) fail('give the clone the batch branch is in');
  const dir = path.resolve(o._[0]);
  if (notClone(dir, ['clone'])) fail(notClone(dir, ['clone']));
  if (clonePlaceProblem(dir)) fail(`the clone path, ${dir}, is ${clonePlaceProblem(dir)}`);
  // A trial merge runs a merge driver that the clone's settings name, so they must be the ones clone wrote.
  const unknown0 = cloneConfigProblem(dir);
  if (unknown0) fail(`${dir}: ${unknown0}. Nothing was run; make a fresh clone, or ask the user to run the command themselves`);
  if (!o.branch) fail('--branch is required: the batch branch to check');
  const commit = (ref) => { const r = git(dir, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]); return r.status === 0 ? r.stdout.trim() : ''; };
  const mine = commit(`refs/heads/${o.branch}`);
  if (!mine) fail(`the clone has no branch ${o.branch}`);
  // Batch branches: the clone's own, and the target's as the clone saw them. The clone's own copy of a name wins.
  const others = new Map();
  for (const l of lines(git(dir, ['for-each-ref', '--format=%(objectname) %(refname)', 'refs/remotes/origin', 'refs/heads']).stdout)) {
    const m = l.match(/^([0-9a-f]+) refs\/(?:heads|remotes\/origin)\/((?:audit\/fix-|improve\/).+)$/);
    if (m && m[2] !== o.branch) others.set(m[2], m[1]);
  }
  say(`merge check: ${o.branch} (${mine.slice(0, 10)}) against ${others.size} other batch branch${others.size === 1 ? '' : 'es'} in ${dir}`);
  const clashes = [];
  let unknown = 0;
  for (const [name, sha] of [...others].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (git(dir, ['merge-base', '--is-ancestor', sha, mine]).status === 0) { say(`${name} (${sha.slice(0, 10)}): this branch is built on it`); continue; }
    // A trial merge that writes no file and moves no branch (git 2.38 or later).
    const r = git(dir, ['merge-tree', '--write-tree', '--name-only', '--no-messages', mine, sha]);
    if (r.status === 0) say(`${name} (${sha.slice(0, 10)}): merges cleanly`);
    else if (r.status === 1) {
      const files = lines(r.stdout).slice(1);
      clashes.push(name);
      say(`${name} (${sha.slice(0, 10)}): CONFLICT in ${files.join(', ') || '(no file named)'}`);
    } else { unknown++; say(`${name} (${sha.slice(0, 10)}): could not be checked (git exited ${r.status}: ${firstLine(r.stderr)})`); }
  }
  if (clashes.length) say(`CONFLICT with ${clashes.join(', ')}: see DEFECT_AUDIT.md section 10 (batches that touch the same code) before showing the diff.`);
  else say(unknown ? 'NOT CHECKED in full: see the lines above.' : 'PASS: no conflict with another batch branch.');
  detail = clashes.length ? `CONFLICT with ${clashes.join(', ')}` : unknown ? `${unknown} branch(es) could not be checked` : `no conflict; ${others.size} other batch branch(es)`;
  return clashes.length || unknown ? 1 : 0;
}

// ---------- relock (a fixing session's lock file, made again from a recipe; section 10) ----------
// The recipe runs on a copy of the clone, with the network on and install scripts off. Only the files the recipe
// names are copied back into the clone, and only those that changed.
function relock(args) {
  const o = parse(args, ['recipe', 'packages', 'file', 'extra']);
  if (!o._[0]) fail('give the clone whose lock file is made again');
  const dir = path.resolve(o._[0]);
  if (notClone(dir, ['clone'])) fail(notClone(dir, ['clone']));
  if (clonePlaceProblem(dir)) fail(`the clone path, ${dir}, is ${clonePlaceProblem(dir)}`);
  const all = CONFIG.relocks || [];
  const names = all.map((r) => r.name).join(', ') || 'none';
  const fits = all.filter((r) => (r.when || []).every((f) => fs.existsSync(path.join(dir, f))));
  let recipe;
  if (o.recipe) {
    recipe = all.find((r) => r.name === o.recipe);
    if (!recipe) fail(`tools.json has no relock recipe named ${o.recipe} (it has: ${names})`);
    if (!fits.includes(recipe)) fail(`the recipe ${o.recipe} is for a clone that holds ${recipe.when.join(', ')}`);
  } else if (fits.length === 1) recipe = fits[0];
  else fail(fits.length ? `more than one relock recipe fits this clone (${fits.map((r) => r.name).join(', ')}): name one with --recipe` : `no relock recipe in tools.json fits this clone (it has: ${names})`);
  const packages = (o.packages || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (packages.length && !recipe.packages) fail(`the recipe ${recipe.name} takes no --packages`);
  for (const x of packages) if (!/^[A-Za-z0-9@][A-Za-z0-9@/._<>=~^!*-]*$/.test(x)) fail(`--packages is package names joined by commas, each with an optional version; not ${x}`);
  if (o.extra !== undefined && (!recipe.extra || !/^[A-Za-z0-9][\w.-]*$/.test(o.extra))) fail(recipe.extra ? '--extra is one name of letters, digits, dots, dashes and underscores' : `the recipe ${recipe.name} takes no --extra`);
  if (o.file !== undefined && (!recipe.file || !/^[A-Za-z0-9_][\w./-]*$/.test(o.file) || o.file.split('/').includes('..'))) fail(recipe.file ? '--file is a path inside the clone, with forward slashes' : `the recipe ${recipe.name} takes no --file`);
  const out = o.file || recipe.file || '';
  const writes = [...new Set([...(recipe.writes || []), ...(out ? [out] : [])])];
  const image = IMAGES[recipe.image];
  if (docker(['version', '--format', '{{.Server.Version}}']).status !== 0) { say('FAIL: Docker is not running.'); detail = 'FAIL: Docker not running'; return 1; }
  if (!image || !imageInfo(image)) { say(`FAIL: the image for the recipe ${recipe.name} (${image || `images.${recipe.image} in tools.json`}) is missing; pulling one is a download the user approves (section 4.3).`); detail = 'FAIL: image missing'; return 1; }
  const tmp = tempFolder('relock');
  const work = path.join(tmp, 'work');
  try {
    const skip = new Set(['.git', SCRATCH, 'node_modules', 'vendor', '.audit-venv']);
    fs.cpSync(dir, work, { recursive: true, verbatimSymlinks: true, filter: (src) => !skip.has(path.relative(dir, src)) });
    // Only a plain file counts, in the copy and in the clone: a link under a lock file's name would have the recipe's
    // result read from, or written to, a file that lies elsewhere.
    const plainFile = (p) => { try { return fs.lstatSync(p).isFile(); } catch { return false; } };
    const keeps = (base, f) => { const at = path.join(base, f); return insideOf(realPath(base), path.join(realPath(path.dirname(at)), path.basename(at))) && (plainFile(at) || !fs.existsSync(at)); };
    const hashOf = (f) => (plainFile(path.join(work, f)) && keeps(work, f) ? sha256(path.join(work, f)) : null);
    const before = new Map(writes.map((f) => [f, hashOf(f)]));
    say(`relock: the recipe ${recipe.name} on a copy of ${dir}${packages.length ? `, for ${packages.join(', ')}` : ''}${o.extra ? `, with the extra ${o.extra}` : ''}`);
    const r = online(() => dockerNet(['--rm', '--pull', 'never', '-e', `RELOCK_PACKAGES=${packages.join(' ')}`, '-e', `RELOCK_EXTRA=${o.extra || ''}`, '-e', `RELOCK_FILE=${out}`,
      '-e', 'COMPOSER_PROCESS_TIMEOUT=0', '-e', 'PIP_RETRIES=2', '-e', 'PIP_DISABLE_PIP_VERSION_CHECK=1', ...mount(work, '/work', false), '-w', '/work', image, 'sh', '-c', recipe.command]));
    const outText = mask((r.stdout + r.stderr).split(/\r?\n/).slice(-200).join('\n').trimEnd());
    if (outText) say(outText);
    if (r.retried) say(`(${r.retried})`);
    if (r.timedOut) { say(`NOT RUN: the recipe passed ${LIMIT} twice; the clone is as it was.`); detail = 'not run: passed the limit twice'; return 1; }
    if (r.status !== 0) { sayUnseen(work); say(`FAIL: the recipe exited ${r.status}; the clone is as it was.`); detail = `FAIL: the recipe exited ${r.status}`; return 1; }
    giveBack(work);
    const changed = writes.filter((f) => hashOf(f) !== null && hashOf(f) !== before.get(f));
    const linked = changed.filter((f) => !keeps(dir, f));
    if (linked.length) { say(`FAIL: in the clone, ${linked.join(', ')} is a link or lies behind one, so nothing was written; the clone is as it was.`); detail = 'FAIL: a lock file in the clone is a link'; return 1; }
    for (const f of changed) {
      fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      fs.copyFileSync(path.join(work, f), path.join(dir, f));
      say(`${before.get(f) === null ? 'new' : 'changed'} in the clone: ${f} (${sha256(path.join(dir, f)).slice(0, 10)})`);
    }
    if (!changed.length) say(`The recipe passed and changed none of: ${writes.join(', ')}.`);
    say(`PASS: ${changed.length} file${changed.length === 1 ? '' : 's'} written to the clone; nothing else the recipe touched was kept.`);
    detail = `${recipe.name}: ${changed.length ? changed.join(', ') : 'no file changed'}`;
    return 0;
  } finally { removeTree(tmp); }
}

// ---------- record (a fixing session's status changes and its ledger line, sections 9.5 and 10) ----------
function recordCmd(args) {
  const o = parse(args, ['docs', 'file', 'session', 'what', 'ids', 'status', 'commit', 'note', 'depends', 'close']);
  const t = target(o._[0]);
  const af = auditFolder(t, o.docs);
  if (!o.session) fail('--session is required: the result file is changed only under this session\'s lock');
  if (!o.file || !/^AUDIT-[^\\/]+\.md$/.test(o.file) || /-master-backlog\.md$/.test(o.file)) fail('--file is the result file\'s name, AUDIT-….md, in the audit folder');
  if (!o.what || /[\r\n]/.test(o.what) || o.what.length > 200) fail('--what is required: one line, up to 200 characters, saying what the session did (for example "fixing session, batch 2")');
  const ids = (o.ids || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (new Set(ids).size !== ids.length) fail('--ids names an entry twice');
  if (ids.length && !STATUSES.includes(o.status)) fail(`--status goes with --ids and is one of: ${STATUSES.join(', ')}`);
  if (!ids.length && (o.status || o.commit || o.note)) fail('--status, --commit and --note go with --ids');
  if (o.commit && !/^[0-9a-f]{7,40}$/.test(o.commit)) fail('--commit is a commit SHA: 7 to 40 hexadecimal characters');
  if (ids.length && ['fixed', 'done'].includes(o.status) && !o.commit) fail(`--commit is required with --status ${o.status}: the commit that holds the change`);
  if (o.note && (/[\r\n]/.test(o.note) || o.note.length > NOTE_MAX || !o.note.trim())) fail(`--note is one line, up to ${NOTE_MAX} characters, and not blank`);
  if (o.close !== undefined && o.close !== 'yes') fail('--close takes yes: mark the header of a kept result file closed, once every entry in it is closed');
  const close = o.close === 'yes';
  // --depends "2=1" or "4=1,3": the batch, then the batches its branch is now built on (section 10).
  let dep = null;
  if (o.depends !== undefined) {
    const m = String(o.depends).match(/^\s*([\w.-]+)\s*=\s*([\w.-]+(?:\s*,\s*[\w.-]+)*)\s*$/);
    if (!m) fail('--depends is "<batch>=<batch>[,<batch>]": a batch of the remediation plan, then the batches it is now built on');
    dep = { batch: m[1], on: m[2].split(',').map((x) => x.trim()) };
    if (new Set(dep.on).size !== dep.on.length) fail('--depends names a batch twice');
    if (dep.on.includes(dep.batch)) fail('--depends: a batch does not depend on itself');
  }
  const lockFile = path.join(af.path, LOCK);
  const owner = fs.existsSync(lockFile) ? (fs.readFileSync(lockFile, 'utf8').match(/^session:\s*(.*)$/m) || [])[1] || '' : null;
  if (owner === null || sessionId(owner) !== sessionId(o.session)) {
    say(owner === null ? `NO LOCK at ${lockFile}: take it first (the lock command); nothing was written.` : 'LOCKED by another session; nothing was written (section 12.8).');
    detail = owner === null ? 'no lock held' : 'LOCKED by another session';
    return 3;
  }
  const ledger = path.join(af.path, LEDGER);
  if (!isFile(ledger)) { say(`FAIL: there is no ${LEDGER} beside the result file; nothing was written.`); detail = 'FAIL: no ledger'; return 1; }
  const file = path.join(af.path, o.file);
  const old = fs.readFileSync(ledger, 'utf8');
  let hash = 'deleted';
  const said = [];
  if (!isFile(file)) {
    // A file deleted under its Retention line (section 9.1): the ledger must already know its name.
    if (ids.length || dep || close) { say(`FAIL: ${o.file} is not in ${af.path}; nothing was written.`); detail = 'FAIL: no such result file'; return 1; }
    if (!old.includes(o.file)) { say(`FAIL: ${o.file} is not there, and no ledger line names it; nothing was written.`); detail = 'FAIL: unknown result file'; return 1; }
  } else {
    const L = ids.length || dep || close ? fs.readFileSync(file, 'utf8').split('\n') : null;
    let closeSaid = '';
    const cr = (l) => (l.endsWith('\r') ? '\r' : '');
    let depSaid = '';
    if (dep) {
      // The remediation plan's table (section 9.3): its first column is the batch, its last "Depends on".
      // Every check comes before the first change to L, and L is written once, below.
      const heads = [];
      let fenced = false;
      for (let i = 0; i < L.length; i++) {
        const l = L[i].replace(/\r$/, '');
        if (/^\s*```/.test(l)) { fenced = !fenced; continue; }
        if (!fenced && /^\|\s*Batch\s*\|.*\|\s*Depends on\s*\|\s*$/.test(l)) heads.push(i);
      }
      if (heads.length !== 1) {
        say(`FAIL: ${o.file} holds ${heads.length || 'no'} remediation plan table${heads.length > 1 ? 's' : ''} with a "Depends on" column; nothing was written.`);
        detail = 'FAIL: no single remediation plan table';
        return 1;
      }
      const rows = new Map();
      for (let i = heads[0] + 2; i < L.length; i++) {
        const m = L[i].replace(/\r$/, '').match(/^\|\s*([^|]*?)\s*\|(?:.*\|)?([^|]*)\|\s*$/);
        if (!m) break;
        if (rows.has(m[1])) { say(`FAIL: the remediation plan in ${o.file} names batch ${m[1]} twice; nothing was written.`); detail = 'FAIL: a batch appears twice'; return 1; }
        rows.set(m[1], [i, m[2].trim()]);
      }
      const unknown = [dep.batch, ...dep.on].filter((x) => !rows.has(x));
      if (unknown.length) {
        say(`FAIL: the remediation plan in ${o.file} has no batch ${unknown.join(', ')} (it has ${[...rows.keys()].join(', ') || 'none'}); nothing was written.`);
        detail = `FAIL: unknown batch ${unknown.join(', ')}`;
        return 1;
      }
      const [at, cell] = rows.get(dep.batch);
      const had = /^[—–-]?$/.test(cell) ? [] : cell.split(',').map((x) => x.trim()).filter(Boolean);
      const now = [...had, ...dep.on.filter((x) => !had.includes(x))];
      const line = L[at].replace(/\r$/, '');
      L[at] = `${line.slice(0, line.replace(/\|\s*$/, '').lastIndexOf('|') + 1)} ${now.join(', ')} |${cr(L[at])}`;
      depSaid = now.length === had.length ? `batch ${dep.batch}: its "Depends on" cell already names ${dep.on.join(', ')}` : `batch ${dep.batch}: "Depends on" set to ${now.join(', ')}`;
    }
    if (ids.length) {
      if (o.commit && t.git && git(t.dir, ['cat-file', '-e', `${o.commit}^{commit}`]).status !== 0) {
        say(`FAIL: the target holds no commit ${o.commit}. Fetch the batch branch first (section 10); nothing was written.`);
        detail = 'FAIL: the commit is not in the target';
        return 1;
      }
      // Each entry is one fenced YAML block (section 9.3). Only its status, resolved_in and notes lines change.
      const blocks = new Map();
      let open = -1, id = null, twice = null;
      for (let i = 0; i < L.length; i++) {
        const l = L[i].replace(/\r$/, '');
        if (open < 0) { if (/^```ya?ml\s*$/.test(l)) { open = i; id = null; } continue; }
        if (/^```\s*$/.test(l)) { if (id) { if (blocks.has(id)) twice = id; blocks.set(id, [open, i]); } open = -1; continue; }
        const m = l.match(/^id:\s*([^\s#]+)/);
        if (m && !id) id = m[1];
      }
      if (twice) { say(`FAIL: ${o.file} holds two entries with the ID ${twice}; nothing was written.`); detail = 'FAIL: an ID appears twice'; return 1; }
      const missing = ids.filter((x) => !blocks.has(x));
      if (missing.length) { say(`FAIL: no entry in ${o.file} has the ID ${missing.join(', ')}; nothing was written.`); detail = `FAIL: unknown ID ${missing.join(', ')}`; return 1; }
      const adds = [];
      for (const x of ids) {
        const [a, b] = blocks.get(x);
        const at = (key) => { for (let i = a + 1; i < b; i++) if (new RegExp(`^${key}:`).test(L[i])) return i; return -1; };
        const st = at('status');
        if (st < 0) { say(`FAIL: the entry ${x} has no status line; nothing was written.`); detail = `FAIL: ${x} has no status line`; return 1; }
        const comment = (l) => (l.replace(/\r$/, '').match(/\s+#.*$/) || [''])[0];
        L[st] = `status: ${o.status}${comment(L[st])}${cr(L[st])}`;
        if (o.commit) {
          const r = at('resolved_in');
          if (r < 0) said.push(`${x}: it has no resolved_in line, so the commit was not recorded; add it by hand`);
          else L[r] = `resolved_in: ${o.commit}${comment(L[r])}${cr(L[r])}`;
        }
        if (o.note) {
          const n = at('notes');
          const head = n < 0 ? '' : L[n].replace(/\r$/, '');
          const m = head.match(/^notes:\s*(".*")\s*$/);
          // A long note is written as a block (`notes: >-`, or `|` to keep line breaks). The note goes in below the
          // block's last line, at its indentation: in a folded block (`>`) wrapped, since its lines join with a
          // space as a quoted line's text and the note do; in a literal one (`|`) as one line of its own.
          // Tested on 2026-12-12 (README.md).
          const block = head.match(/^notes:[ \t]+([|>])([1-9][-+]?|[-+][1-9]?)?(?:[ \t]+#.*)?[ \t]*$/);
          let text = null;
          try { text = m ? JSON.parse(m[1]) : null; } catch { /* not a plain quoted line */ }
          if (typeof text === 'string') L[n] = `notes: ${JSON.stringify(text ? `${text} ${o.note}` : o.note)}${cr(L[n])}`;
          else if (!block) said.push(`${x}: its notes are neither one quoted line nor a block (\`>-\`, \`|\`), so the note was not added; add it by hand`);
          else {
            const set = (block[2] || '').match(/[1-9]/);
            let indent = set ? Number(set[0]) : 0, last = n;
            for (let i = n + 1; i < b; i++) {
              const l = L[i].replace(/\r$/, '');
              if (!l.trim()) continue;
              const lead = l.match(/^ */)[0].length;
              if (!lead || (indent && lead < indent)) break;
              if (!indent) indent = lead;
              last = i;
            }
            const pad = ' '.repeat(indent || 2), lines = [];
            if (block[1] === '|') lines.push(o.note.trim());
            else {
              let line = '';
              for (const w of o.note.trim().split(/\s+/)) {
                if (line && pad.length + line.length + 1 + w.length > 116) { lines.push(line); line = w; } else line = line ? `${line} ${w}` : w;
              }
              lines.push(line);
            }
            adds.push([last + 1, lines.map((l) => `${pad}${l}${cr(L[n])}`)]);
          }
        }
      }
      // Lines added to blocks go in last, from the end of the file, so the places found above still hold.
      for (const [i, lines] of adds.sort((p, q) => q[0] - p[0])) L.splice(i, 0, ...lines);
    }
    if (close) {
      // Sections 9.1 and 9.3: with Retention: keep, a file whose entries are all closed has its header marked. The
      // statuses are read after this call's own changes to them; an improvement file also needs each `done`
      // proposal's outcome check (IMPROVEMENTS_AUDIT.md section 8), and a waiver of it is recorded by hand.
      const refuse = (why, short) => { say(`FAIL: ${why}; nothing was written.`); detail = `FAIL: ${short}`; return 1; };
      const top = L.slice(0, 40).map((l) => l.replace(/\r$/, ''));
      const first = top.findIndex((l) => l.startsWith('> '));
      if (first < 0) return refuse(`${o.file} has no header block to mark`, 'no header block');
      if (top.some((l) => /^> \*\*Closed, kept for records\*\*/.test(l))) return refuse(`the header of ${o.file} is already marked closed`, 'already marked closed');
      if (!top.some((l) => /\*\*Retention: keep\*\*/.test(l))) return refuse(`the header of ${o.file} does not say "Retention: keep" (with delete, the file is deleted instead: section 9.1)`, 'not a kept file');
      const stillOpen = [], unchecked = [];
      let open = -1, id = null, status = null, outcome = null, proposals = /-improvements\.md$/.test(o.file);
      for (let i = 0; i < L.length; i++) {
        const l = L[i].replace(/\r$/, '');
        if (open < 0) { if (/^```ya?ml\s*$/.test(l)) { open = i; id = null; status = null; outcome = null; } continue; }
        if (/^```\s*$/.test(l)) {
          if (id) {
            if (!['fixed', 'wont-fix', 'stale', 'superseded', 'done', 'wont-do'].includes(status)) stillOpen.push(id);
            else if (status === 'done' && outcome !== null && /^(null|~|""|''|\{\s*\})?$/.test(outcome)) unchecked.push(id);
          }
          open = -1;
          continue;
        }
        let m = l.match(/^id:\s*([^\s#]+)/);
        if (m && !id) id = m[1];
        m = l.match(/^status:\s*([\w-]*)/);
        if (m && status === null) status = m[1];
        m = l.match(/^outcome_check:\s*(.*?)\s*(?:#.*)?$/);
        if (m && outcome === null) { outcome = m[1]; proposals = true; }
      }
      if (stillOpen.length) return refuse(`${stillOpen.join(', ')} ${stillOpen.length === 1 ? 'is' : 'are'} not closed in ${o.file}, so its header stays as it is`, `${stillOpen.length} entr${stillOpen.length === 1 ? 'y' : 'ies'} not closed`);
      if (unchecked.length) return refuse(`${unchecked.join(', ')} ${unchecked.length === 1 ? 'is' : 'are'} done with no outcome check yet (a waiver by the user is recorded in the header by hand)`, `${unchecked.length} done with no outcome check`);
      const day = localTime().slice(0, 10);
      const mark = proposals ? 'every proposal below is closed, and each one done has its outcome check' : 'every finding below is closed';
      L.splice(first, 0, `> **Closed, kept for records** (${day}): ${mark}.${cr(L[first])}`, `>${cr(L[first])}`);
      closeSaid = `header marked "Closed, kept for records" (${day})`;
    }
    if (L) fs.writeFileSync(file, L.join('\n'));
    if (ids.length) {
      say(`${ids.join(', ')}: status ${o.status} in ${o.file}${o.commit || o.note ? `; ${[o.commit ? `resolved_in ${o.commit}` : '', o.note ? 'the note' : ''].filter(Boolean).join(' and ')} set${said.length ? ' except as follows' : ''}` : ''}`);
      for (const x of said) say(`  ${x}`);
    }
    if (depSaid) say(`${depSaid} in ${o.file}`);
    if (closeSaid) say(`${closeSaid} in ${o.file}`);
    hash = sha256(file);
  }
  const plans = planVersions().map(([name, pf, version]) => (version ? `${name} ${version} ${sha256(pf).slice(0, 8)}` : `${name} absent`)).join(', ');
  const isClosed = ids.length && !['open', 'in-progress'].includes(o.status);
  const closed = isClosed ? `${ids.join(', ')} (${o.status})` : ids.length ? `none (${ids.join(', ')} set to ${o.status})` : 'none';
  const eol = old.includes('\r\n') ? '\r\n' : '\n';
  const line = `- ${localTime().slice(0, 16)} · target: ${t.name} · update · ${o.what.replace(/\s*·\s*/g, ', ').trim()} · closed: ${closed} · file: ${o.file} ${hash} · plans (${plans})`;
  fs.appendFileSync(ledger, `${old && !old.endsWith('\n') ? eol : ''}${line}${eol}`);
  say(`ledger line appended to ${ledger}:`);
  say(line);
  detail = `${ids.length ? `${ids.length} entr${ids.length === 1 ? 'y' : 'ies'} set to ${o.status}` : 'no entry changed'}${dep ? `; batch ${dep.batch} depends on ${dep.on.join(', ')}` : ''}${close ? '; header marked closed' : ''}; ledger line appended${said.length ? `; ${said.length} left for a hand edit` : ''}`;
  return 0;
}

// ---------- line endings in the containers' copy ----------
// Git for Windows sets core.autocrlf, so a clone made on Windows holds its text files with Windows line endings
// (CRLF), which a Linux checkout, CI's among them, never has: a test that reads a fixture byte for byte then fails in
// the container and nowhere else. So the copy the containers work on gets back the line endings the repository
// holds: each tracked file stored with LF and checked out with CRLF, or with both, has its CRLFs made LF, unless an
// attribute asks for CRLF. --host keeps the checkout as it is, since that is what the project meets on this computer.
// Returns the number of files changed. Tested on 2026-12-11 (README.md).
function linuxEndings(repo, work) {
  if (!fs.existsSync(path.join(repo, '.git'))) return 0;
  const r = git(repo, ['ls-files', '--eol', '-z']);
  if (r.status !== 0) return 0;
  let n = 0;
  for (const entry of r.stdout.split('\0')) {
    const tab = entry.indexOf('\t');
    const m = tab < 0 ? null : /^i\/(\S*)\s+w\/(\S*)\s+attr\/(.*)$/.exec(entry.slice(0, tab).trim());
    if (!m || m[1] !== 'lf' || !['crlf', 'mixed'].includes(m[2]) || /\beol=crlf\b/.test(m[3])) continue;
    const file = path.join(work, ...entry.slice(tab + 1).split('/'));
    try {
      if (!fs.lstatSync(file).isFile()) continue;
      const was = fs.readFileSync(file, 'latin1');
      const now = was.replace(/\r\n/g, '\n');
      if (now !== was) { fs.writeFileSync(file, now, 'latin1'); n++; }
    } catch { /* a file the copy lacks is left as it is */ }
  }
  return n;
}

// ---------- test-clone --host --check ----------
// What the steps of --host would start on this computer, found without running any of the project's code: for each
// program (the first word of each command, and Node for npm, PHP for Composer), whether the PATH the steps get holds
// it, that program's own --version, and the version the project asks for (package.json engines, composer.json
// require.php, pyproject.toml requires-python), with whether it is met. A fixing session runs it before it asks the
// user about --host (DEFECT_AUDIT.md section 10). Tested on 2026-12-11 (README.md).
const BUILTINS = new Set(['cd', 'set', 'echo', 'export', 'exit', 'true', 'false', 'call', 'rem', 'if', 'test', '[']);
const NO_PYTESTS = 'pytest found no test to run (its exit code 5)';
function hostProgram(name, env) {
  const key = (k) => Object.keys(env).find((x) => x.toUpperCase() === k);
  const win = process.platform === 'win32';
  const dirs = String(env[key('PATH')] || '').split(path.delimiter).map((d) => d.replace(/^"|"$/g, '')).filter(Boolean);
  // cmd.exe runs a bare name only with one of the PATHEXT endings, so a file without one is not looked for there.
  const exts = win && !path.extname(name) ? String(env[key('PATHEXT')] || '.COM;.EXE;.BAT;.CMD').split(';').filter(Boolean).map((e) => e.toLowerCase()) : [''];
  for (const d of dirs) for (const e of exts) {
    const p = path.join(d, name + e);
    try { if (fs.statSync(p).isFile()) { if (!win) fs.accessSync(p, fs.constants.X_OK); return p; } } catch { /* not here */ }
  }
  return null;
}
function hostVersion(file, env, cwd) {
  // A .cmd or .bat file runs only through the shell on Windows; it is given nothing but --version.
  const r = /\.(cmd|bat)$/i.test(file) ? run(`"${file}" --version`, [], { env, cwd, shell: true, timeout: 60000 })
    : run(file, ['--version'], { env, cwd, timeout: 60000 });
  const text = (r.stdout + r.stderr).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const line = text.find((l) => /\d+\.\d+/.test(l)) || text[0] || '';
  return { ok: r.status === 0, line: line.slice(0, 160), version: /\d+(\.\d+)+/.exec(line)?.[0] || null, status: r.status };
}
// Whether a version meets a requirement in the forms npm, Composer and Python write: comparators (>=, >, <=, <, =,
// ==, !=), ^, ~ and ~=, x and * wildcards, parts joined by spaces or commas (each must hold) and by || or | (one
// must). Any other form is not judged: null.
function meets(version, range, eco) {
  const V = String(version).split('.').map(Number);
  const cmp = (b) => { for (let i = 0; i < Math.max(V.length, b.length); i++) { const d = (V[i] || 0) - (b[i] || 0); if (d) return Math.sign(d); } return 0; };
  const pre = (b) => b.every((x, i) => V[i] === x);
  const one = (c) => {
    if (/^[*xX]$/.test(c)) return true;
    const m = /^(>=|<=|>|<|===|==|=|!=|\^|~=|~)?v?(\d+(?:\.\d+)*)((?:\.[xX*])*)$/.exec(c);
    if (!m) return null;
    const [, op = '', ver, wild] = m;
    const b = ver.split('.').map(Number);
    if (op === '>=') return cmp(b) >= 0;
    if (op === '>') return cmp(b) > 0 && !(wild && pre(b));
    if (op === '<=') return cmp(b) <= 0 || (!!wild && pre(b));
    if (op === '<') return cmp(b) < 0;
    if (op === '!=') return !pre(b);
    if (op === '^') { let i = b.findIndex((x) => x !== 0); if (i < 0) i = b.length - 1; return cmp(b) >= 0 && pre(b.slice(0, i + 1)); }
    // npm's ~1.2 keeps to 1.2.x; Composer's ~1.2 and Python's ~=1.2 keep to 1.x.
    if (op === '~' && eco === 'npm') return cmp(b) >= 0 && pre(b.slice(0, b.length >= 2 ? 2 : 1));
    if (op === '~' || op === '~=') return cmp(b) >= 0 && pre(b.slice(0, Math.max(1, b.length - 1)));
    return pre(b);
  };
  let any = false;
  for (const alt of String(range).replace(/@[A-Za-z]+/g, '').split(/\|\|?/)) {
    const parts = alt.trim().replace(/(>=|<=|>|<|===|==|=|!=|\^|~=|~)\s+/g, '$1').split(/\s*,\s*|\s+/).filter(Boolean);
    if (!parts.length) return null;
    const got = parts.map(one);
    if (got.includes(null)) return null;
    if (got.every(Boolean)) any = true;
  }
  return any;
}
function hostCheck(steps, repo, head, tmp) {
  const env = hostEnv();
  const win = process.platform === 'win32';
  const posix = (s) => win && (s.setups?.length || s.suite.startsWith('python'));
  const runs = steps.filter((s) => !posix(s));
  // The programs the steps start: the first word of each command they join with &&, ||, ; or |, past any NAME=value.
  const progs = new Map();
  const need = (name, dir) => { if (!progs.has(name)) progs.set(name, new Set()); progs.get(name).add(dir); };
  for (const s of runs) for (const part of s.command.split(/&&|\|\||[;|]/)) {
    const w = (part.trim().split(/\s+/).find((x) => !/^[A-Za-z_][A-Za-z0-9_]*=/.test(x)) || '').replace(/^["']|["']$/g, '');
    if (!w || BUILTINS.has(w.toLowerCase())) continue;
    if (/^(npm|npx)(\.cmd)?$/i.test(w)) need('node', s.dir);
    if (/^composer(\.bat)?$/i.test(w)) need('php', s.dir);
    need(w, s.dir);
  }
  const json = (dir, f) => { try { return JSON.parse(fs.readFileSync(path.join(repo, dir, f), 'utf8')); } catch { return null; } };
  const asks = (name, dir) => {
    const base = name.toLowerCase().replace(/\.(exe|cmd|bat|com)$/, '');
    const pkg = json(dir, 'package.json'), comp = json(dir, 'composer.json');
    let toml = '';
    try { toml = fs.readFileSync(path.join(repo, dir, 'pyproject.toml'), 'utf8'); } catch { /* none */ }
    const py = /^\s*requires-python\s*=\s*["']([^"']+)["']/m.exec(toml);
    if (base === 'node' && pkg?.engines?.node) return [String(pkg.engines.node), 'package.json engines.node', 'npm'];
    if (base === 'npm' && pkg?.engines?.npm) return [String(pkg.engines.npm), 'package.json engines.npm', 'npm'];
    if (base === 'php' && comp?.require?.php) return [String(comp.require.php), 'composer.json require.php', 'composer'];
    if (/^python3?$/.test(base) && py) return [py[1], 'pyproject.toml requires-python', 'python'];
    return null;
  };
  const problems = [];
  say(`test-clone --host --check: ${repo}${head ? ` at ${head.slice(0, 10)}` : ''}; nothing of the project's was run`);
  say(`this computer: ${os.type()} ${os.release()}, ${os.arch()}; the PATH the steps get`);
  for (const s of steps.filter(posix)) say(`${s.suite} ${s.phase}: would be skipped (its commands are written for a POSIX shell, which --host does not have on Windows)`);
  for (const [name, dirs] of progs) {
    if (/[\\/]/.test(name)) { say(`${name}: a path, not a program on the PATH; --check neither looks for it nor runs it`); continue; }
    const file = hostProgram(name, env);
    if (!file) { say(`${name}: NOT FOUND`); problems.push(`${name} not found`); continue; }
    const v = hostVersion(file, env, tmp);
    if (!v.ok) { say(`${name}: ${file}, but its --version exited ${v.status}${v.line ? `: ${v.line}` : ''}`); problems.push(`${name} did not run`); continue; }
    let line = `${name}: ${file}, ${v.line || 'no version printed'}`;
    for (const dir of [...dirs].sort()) {
      const a = asks(name, dir);
      if (!a) continue;
      const ok = v.version ? meets(v.version, a[0], a[2]) : null;
      line += `; the project asks for ${a[0]} (${dir === '.' ? '' : `${dir}/`}${a[1]}): ${ok === true ? 'met' : ok === false ? 'NOT MET' : 'not judged here; compare them by hand'}`;
      if (ok === false) problems.push(`${name} ${v.version} does not meet ${a[0]}`);
    }
    say(line);
  }
  if (!runs.some((s) => s.phase === 'test')) problems.push('no test step would run on this computer');
  say(problems.length ? `FAIL: ${problems.join('; ')}.` : 'PASS: every program the steps start is here, at a version the project accepts or does not name.');
  detail = `--host --check${head ? ` on ${head.slice(0, 10)}` : ''}: ${problems.length ? `failed: ${problems.join('; ')}` : `passed: ${[...progs.keys()].join(', ') || 'no program'}`}`;
  return problems.length ? 1 : 0;
}

// ---------- install commands that run unasked ----------
// --install runs with the network, so a free command there could send anything of the clone anywhere. Unasked, it is
// only what the script itself would start for a manifest, with package names after it where that makes sense: each
// part between && is one of the lines below, built of plain words (no quotes, variables, pipes or redirections). The
// options that keep a package's own scripts from running are added when they are missing. Any other install command
// goes through the entry that asks the user (ASKED, above).
const KNOWN_INSTALLS = 'npm ci; npm install [<package>[@<version>]…]; composer install; composer require [--dev] <vendor>/<package>[:<version>]…; '
  + 'python -m venv <folder>; [<folder>/bin/]pip install [<package>[==<version>]… | -r <file> | -e . | .]; joined by &&';
const INSTALL_PLAIN = /^[A-Za-z0-9 @/._~^=:+-]+$/;
const NPM_FLAGS = ['--ignore-scripts', '--no-save', '--save-dev', '-D', '--no-audit', '--no-fund', '--legacy-peer-deps', '--include=dev', '--no-package-lock'];
const NPM_SPEC = /^(@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*(@[A-Za-z0-9._^~-]+)?$/;
const COMPOSER_FLAGS = ['--no-interaction', '-n', '--no-progress', '--no-scripts', '--no-plugins', '--prefer-dist', '--no-dev', '--dev', '--optimize-autoloader', '-o', '--ignore-platform-reqs'];
const COMPOSER_SPEC = /^[a-z0-9]([_.-]?[a-z0-9]+)*\/[a-z0-9]([_.-]?[a-z0-9]+)*(:[A-Za-z0-9._^~-]+)?$/;
const PIP_FLAGS = ['-U', '--upgrade', '-q', '--quiet', '--no-cache-dir', '--prefer-binary'];
const PIP_SPEC = /^[A-Za-z0-9][A-Za-z0-9._-]*((==|~=)[A-Za-z0-9.]+)?$/;
const VENV_NAME = /^\.?[A-Za-z0-9_-]+$/;
function installPart(prog, rest) {
  const flags = rest.filter((a) => a.startsWith('-')), names = rest.filter((a) => !a.startsWith('-'));
  if (prog === 'npm' && ['ci', 'install', 'i'].includes(names[0])) {
    const specs = names.slice(1);
    if (!flags.every((f) => NPM_FLAGS.includes(f)) || !specs.every((x) => NPM_SPEC.test(x) && x.length <= 120) || (names[0] === 'ci' && specs.length)) return null;
    return ['npm', names[0], ...specs, ...new Set([...flags, '--ignore-scripts'])].join(' ');
  }
  if (prog === 'composer' && ['install', 'require'].includes(names[0])) {
    const specs = names.slice(1);
    if (!flags.every((f) => COMPOSER_FLAGS.includes(f)) || !specs.every((x) => COMPOSER_SPEC.test(x) && x.length <= 120)) return null;
    if (names[0] === 'install' ? specs.length || flags.includes('--dev') : !specs.length) return null;
    return ['composer', names[0], ...specs, ...new Set([...flags, '--no-interaction', '--no-scripts', '--no-plugins'])].join(' ');
  }
  if (/^python3?$/.test(prog) && rest.length === 3 && rest[0] === '-m' && rest[1] === 'venv' && VENV_NAME.test(rest[2])) return [prog, ...rest].join(' ');
  // pip, as itself or as a module of python, from the image or from a virtual environment in the work folder.
  const m = /^(?:(\.?[A-Za-z0-9_-]+)\/bin\/)?(pip3?|python3?)$/.exec(prog);
  if (!m) return null;
  const args = /^pip/.test(m[2]) ? rest : rest[0] === '-m' && rest[1] === 'pip' ? rest.slice(2) : null;
  if (!args || args[0] !== 'install' || args.length < 2) return null;
  for (let i = 1; i < args.length; i++) {
    const a = args[i];
    if (a === '-r') { const f = args[++i] || ''; if (!/^[A-Za-z0-9_][A-Za-z0-9._/-]*$/.test(f) || f.split('/').includes('..')) return null; }
    else if (a === '-e') { if (args[++i] !== '.') return null; }
    else if (a.startsWith('-')) { if (!PIP_FLAGS.includes(a)) return null; }
    else if (a !== '.' && !(PIP_SPEC.test(a) && a.length <= 120)) return null;
  }
  return [prog, ...rest].join(' ');
}
// The command as it will run, or null for one that is not known.
function knownInstall(command) {
  const out = [];
  for (const part of String(command).split('&&').map((p) => p.trim())) {
    if (!part || !INSTALL_PLAIN.test(part)) return null;
    const [prog, ...rest] = part.split(/ +/);
    const one = installPart(prog, rest);
    if (!one) return null;
    out.push(one);
  }
  return out.length ? out.join(' && ') : null;
}

// ---------- TOOLS: the quick-tier checks on a throwaway clone ----------
// With testsOnly (the test-clone command) only part 4 runs, without the freshness lists, and nothing is kept: a
// fixing session's install, build and tests, on a copy of its clone as it stands, uncommitted changes included;
// in containers, or with --host on this computer.
function tools(argv, { testsOnly = false, prepare = null } = {}) {
  const started = Date.now();
  const usage = (msg) => {
    console.error((testsOnly ? `audit-tools: ${msg}\nUsage: node audit-tools.mjs test-clone <clone-path> [--install "<command>"] [--test "<command>" [--test-image <image>]] [--minutes <n>] [--host [--check]]`
      : `audit-tools: ${msg}\nUsage: node audit-tools.mjs <clone-path> --out <dir> [--tier quick] [--install "<command>"] [--test "<command>" [--test-image <image>]] [--no-tests] [--ca-file <file>]\n` +
      '       node audit-tools.mjs preflight | discover | integrity <target> | facts <target> | lock ... | clone ... | audit-files ... | finish ... | note "<text>"\n' +
      '       node audit-tools.mjs test-clone <clone-path> ... | merge-check <clone-path> --branch <branch> | record <target> ...\n' +
      '       node audit-tools.mjs help: every command, with its options').replaceAll('node audit-tools.mjs', CALL));
    log(testsOnly ? 'test-clone' : 'tools', '-', 'exit 2', `bad input: ${msg}`);
    process.exit(2);
  };
  const opts = { tier: 'quick', tests: true };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (testsOnly && ['--out', '--tier', '--no-tests', '--ca-file'].includes(a)) usage(`${a} is not an option of test-clone`);
    else if (a === '--out') opts.out = argv[++i];
    else if (a === '--tier') opts.tier = argv[++i];
    else if (a === '--install') opts.install = argv[++i];
    else if (a === '--test') opts.test = argv[++i];
    else if (a === '--test-image') opts.testImage = argv[++i];
    else if (a === '--minutes' && testsOnly) opts.minutes = argv[++i];
    else if (a === '--host' && testsOnly && !prepare) opts.host = true;
    else if (a === '--check' && testsOnly && !prepare) opts.check = true;
    else if (a === '--no-tests') opts.tests = false;
    else if (a === '--ca-file') opts.caFile = argv[++i] ?? '';
    else if (a.startsWith('--')) usage(`unknown option ${a}`);
    else positional.push(a);
  }
  if (positional.length !== 1) usage('give exactly one clone path');
  if (!testsOnly && !opts.out) usage('--out is required');
  if (opts.tier !== 'quick') usage('only --tier quick exists so far');
  if ((opts.testImage || opts.install) && !opts.test) usage('--install and --test-image go with --test; without --test each suite uses its own commands and its image from tools.json');
  if (opts.host && opts.testImage) usage('--test-image names the image of a container, and --host runs no container');
  if (opts.check && !opts.host) usage('--check goes with --host: it says whether this computer has the programs the steps would start');
  // What reaches past the sandbox runs only through the entry that asks the user (ASKED, above).
  const reach = [];
  if (opts.host && !opts.check) reach.push('--host runs the project\'s own commands on this computer, outside Docker');
  if (opts.install) {
    const known = knownInstall(opts.install);
    if (known) opts.install = known;
    else reach.push('--install names a command that is not one of the installs the script knows, and it would run with the network');
  }
  if (reach.length && !ASKED) usage(`${reach.join('; and ')}. That takes the user's yes each time: give the same command to ${ASK_CALL} in place of ${ROOT_INSTALL ? 'node _audit/tools/audit-tools.mjs' : 'audit-tools'}, `
    + `and Claude Code asks them (DEFECT_AUDIT.md 12.1).${opts.install && !knownInstall(opts.install) ? ` An install that runs unasked is made of: ${KNOWN_INSTALLS}.` : ''}`);
  if (!reach.length && ASKED) usage(`nothing in this call needs the user's yes, so ${ASK_CALL} does not run it: give it to ${ROOT_INSTALL ? 'node _audit/tools/audit-tools.mjs' : 'audit-tools'}`);
  if (opts.minutes !== undefined) {
    const m = Number(opts.minutes);
    if (!(m >= 1 && m <= 600)) usage(`--minutes takes a number of minutes from 1 to 600, not ${opts.minutes}`);
    deadline = started + Math.round(m * 60000);
  }
  // --test-image is an image's full name, or its key in tools.json. The run never pulls an image, so one that is not
  // here is refused before anything starts, where Docker would only say "No such image".
  if (opts.testImage && Object.hasOwn(IMAGES, opts.testImage)) opts.testImage = IMAGES[opts.testImage];
  if (opts.testImage && !imageInfo(opts.testImage) && docker(['version', '--format', '{{.Server.Version}}']).status === 0)
    usage(`the image ${opts.testImage} is not on this computer, and the run never pulls one; --test-image takes a key from tools.json (${SCRATCH_IMAGES.join(', ')}) or the full name of an image preflight lists as present`);
  const repo = path.resolve(positional[0]);
  // test-clone always works on a clone or copy the script made. So does a TOOLS run in a Claude Code session, and its
  // output goes where a clone may go, into a folder that is new, empty or an earlier run's. A CI job, or a person at
  // a terminal, runs the scanners on a checkout of their own.
  const inSession = !!process.env.CLAUDECODE;
  const kinds = testsOnly ? ['clone', 'copy'] : ['clone'];
  if ((testsOnly || inSession) && notClone(repo, kinds)) usage(notClone(repo, kinds));
  if (!testsOnly && !fs.existsSync(path.join(repo, '.git'))) usage(`${repo} is not a git repository (clone the target first)`);
  for (const [what, p] of testsOnly ? [['clone', repo]] : [['clone', repo], ['--out', path.resolve(opts.out)]]) {
    if (SYNCED.test(p)) usage(`the ${what} path is inside a synced folder (${p}); use a throwaway clone outside it`);
  }
  if (!testsOnly && inSession) {
    const o = path.resolve(opts.out);
    if (clonePlaceProblem(o)) usage(`the --out path, ${o}, is ${clonePlaceProblem(o)}; use the session scratchpad`);
    if (fs.existsSync(o) && (!isDir(o) || (fs.readdirSync(o).length && markState('out', o) !== 'ok'))) usage(`${o} holds something that no TOOLS run of this script wrote; give --out a new folder`);
  }
  // The certificate authority's file is read whole here, so that what the steps get is the file as it was checked.
  let caText = null;
  if (opts.caFile !== undefined) {
    const src = path.resolve(opts.caFile || '.');
    try { if (fs.statSync(src).isFile() && fs.statSync(src).size <= 1048576) caText = fs.readFileSync(src, 'utf8'); } catch { /* refused below */ }
    if (!caText || !caText.includes('-----BEGIN CERTIFICATE-----')) usage(`--ca-file takes a PEM file of certificates, 1 MB or less; ${src} is not one`);
    opts.caFile = src;
  }
  const tmp = tempFolder('tools');
  if (caText) { CA = path.join(tmp, 'ca.crt'); fs.writeFileSync(CA, caText, { mode: 0o644 }); fs.chmodSync(CA, 0o644); }
  // test-clone keeps no output: what it writes goes with the temporary folder.
  const out = testsOnly ? path.join(tmp, 'out') : path.resolve(opts.out);
  fs.mkdirSync(path.join(out, 'raw'), { recursive: true });

  let dockerOk = docker(['version', '--format', '{{.Server.Version}}']).status === 0;
  let noDocker = 'Docker is not running';
  if (dockerOk && !opts.host) {
    fs.writeFileSync(path.join(tmp, 'seen'), '');
    const hidden = unseen([[tmp, 'seen'], ...fs.readdirSync(repo).slice(0, 1).map((name) => [repo, name])]);
    if (hidden.length) {
      dockerOk = false;
      noDocker = `Docker can't see ${hidden.join(' and ')}`;
      console.error(`audit-tools: ${noDocker}, and gives a container an empty folder in its place, so no step that needs Docker was run. To change that: ${sharing(hidden)}`);
    }
  }
  const ran = [];
  const findings = [];
  const add = (f) => findings.push(f);
  const record = (name, fields) => ran.push({ name, ...fields });
  const steps_unrun = [];
  const allSteps = [];
  let lfRestored = 0;
  // With -z, git gives each name as it is; without it, a name with a letter outside ASCII comes quoted and escaped.
  const files = git(repo, ['ls-files', '-z']).stdout.split('\0').filter(Boolean);
  // The project's own files that would make a scanner leave findings out. The scans below run without the first three
  // kinds; the list goes into run.json, so that triage can see what the project wanted left out and judge it.
  const SUPPRESSION = { '.gitleaksignore': 'gitleaks', '.gitleaks.toml': 'gitleaks', 'osv-scanner.toml': 'osv-scanner', '.semgrepignore': 'semgrep' };
  const suppression = files.filter((f) => Object.hasOwn(SUPPRESSION, path.posix.basename(f)))
    .map((f) => ({ file: f, tool: SUPPRESSION[path.posix.basename(f)], applied: path.posix.basename(f) === '.semgrepignore' }));
  const head = git(repo, ['rev-parse', 'HEAD']).stdout.trim();

  // ---------- 1. git fsck --full (repository integrity) ----------
  if (!testsOnly) {
    const r = git(repo, ['fsck', '--full', '--no-progress']);
    const version = firstLine(run('git', ['--version']).stdout);
    const problems = (r.stdout + r.stderr).split(/\r?\n/).filter((l) => /^(error|fatal|missing|broken|corrupt|bad)/i.test(l.trim())).sort();
    fs.writeFileSync(path.join(out, 'raw', 'git-fsck.json'), JSON.stringify({ exit: r.status, problems }, null, 2) + '\n');
    record('git fsck', { version, exit: r.status, ms: r.ms, ran: r.status !== null });
    for (const p of problems) add({ check: 'INT-01', track: 'INT', severity: 'high', location: '.git', summary: `git fsck: ${p}`, rule: 'git-fsck', recommendation: 'Restore the repository from a good copy before auditing further (section 3.1).' });
  }

  // ---------- 2. gitleaks, history and working tree, redacted ----------
  for (const [mode, label] of testsOnly ? [] : [['git', 'history'], ['dir', 'tree']]) {
    const name = `gitleaks-${label}`;
    if (!dockerOk) { record(name, { ran: false, reason: noDocker }); continue; }
    const report = path.join(tmp, `${name}.json`);
    // The project's own gitleaks files and comments could hide a secret from the scan (tested 2026-12-17: an
    // allowlist, an ignore file and an allow comment took three of four findings away). So the scan gets gitleaks'
    // default rules in a variable, which comes before a .gitleaks.toml in the folder; an ignore path where no ignore
    // file lies; an empty file over the project's own .gitleaksignore, which gitleaks would read as well; and the
    // option that makes it pass over `gitleaks:allow` comments.
    const blank = path.join(tmp, 'blank');
    fs.writeFileSync(blank, '');
    const ownIgnore = (() => { try { return fs.lstatSync(path.join(repo, '.gitleaksignore')).isFile(); } catch { return false; } })();
    const r = docker(['run', '--rm', '--pull', 'never', '--network', 'none', ...KEPT_IN, '-e', 'GITLEAKS_CONFIG_TOML',
      ...mount(repo, '/repo'), ...(ownIgnore ? mount(blank, '/repo/.gitleaksignore') : []), ...mount(tmp, '/out', false), IMAGES.gitleaks,
      mode, '/repo', '--redact', '--no-banner', '--exit-code', '0', '--ignore-gitleaks-allow', '--gitleaks-ignore-path', '/out', '--report-format', 'json', '--report-path', `/out/${name}.json`],
    { env: { ...process.env, GITLEAKS_CONFIG_TOML: 'title = "audit-tools"\n[extend]\nuseDefault = true\n' } });
    const ok = r.status === 0 && fs.existsSync(report);
    const version = dockerOk ? firstLine(docker(['run', '--rm', '--pull', 'never', IMAGES.gitleaks, 'version']).stdout) : '';
    record(name, { image: IMAGES.gitleaks, digest: imageInfo(IMAGES.gitleaks), version, exit: r.status, ms: r.ms, ran: ok, reason: ok ? undefined : firstLine(r.stderr) });
    if (!ok) continue;
    // Keep only where and what: never Secret, Match, Line or commit message.
    const rows = JSON.parse(fs.readFileSync(report, 'utf8') || '[]').map((x) => ({
      file: String(x.File || '').replace(/^\/repo\//, ''), line: x.StartLine, rule: x.RuleID, commit: x.Commit || null, fingerprint: String(x.Fingerprint || '').replace(/^\/repo\//, ''),
    })).sort((a, b) => `${a.file}:${a.line}:${a.rule}:${a.commit}`.localeCompare(`${b.file}:${b.line}:${b.rule}:${b.commit}`));
    fs.rmSync(report, { force: true });
    fs.writeFileSync(path.join(out, 'raw', `${name}.json`), JSON.stringify(rows, null, 2) + '\n');
    for (const x of rows) add({ check: 'SEC-01', track: 'SEC', severity: 'high', location: `${x.file}:${x.line}`, rule: `gitleaks:${x.rule}`,
      summary: `gitleaks (${label}) found a possible ${x.rule} secret${x.commit ? ` in commit ${x.commit.slice(0, 10)}` : ''}; value redacted.`,
      recommendation: 'If real: rotate the secret, then remove it from the code (and history if pushed anywhere).', fingerprint: x.fingerprint });
  }

  // ---------- 3. OSV-Scanner on every lockfile ----------
  if (!testsOnly) {
    const name = 'osv-scanner';
    if (!dockerOk) record(name, { ran: false, reason: noDocker });
    else {
      // Network on: it needs the vulnerability database. 0 = clean, 1 = vulnerabilities, 128 = no lockfile found.
      // An osv-scanner.toml in the project can name advisories to leave out; an empty settings file is given in its place.
      const blank = path.join(tmp, 'osv-scanner.toml');
      fs.writeFileSync(blank, '');
      const r = online(() => dockerNet(['--rm', '--pull', 'never', ...mount(repo, '/repo'), ...mount(blank, '/audit-osv/osv-scanner.toml'), IMAGES.osv,
        'scan', 'source', '-r', '--config', '/audit-osv/osv-scanner.toml', '--format', 'json', '/repo']), (x) => x.stderr);
      const version = firstLine(docker(['run', '--rm', '--pull', 'never', IMAGES.osv, '--version']).stdout);
      const ok = [0, 1, 128].includes(r.status);
      record(name, { image: IMAGES.osv, digest: imageInfo(IMAGES.osv), version, exit: r.status, ms: r.ms, ran: ok, retried: r.retried,
        reason: ok ? (r.status === 128 ? 'no lockfile found' : undefined) : r.timedOut ? `it passed ${LIMIT} twice` : firstLine(r.stderr) });
      let rows = [];
      if (ok && r.stdout.trim().startsWith('{')) {
        const j = JSON.parse(r.stdout);
        for (const res of j.results || []) {
          const lock = path.posix.relative('/repo', res.source?.path || '/repo');
          for (const p of res.packages || []) {
            // What triage needs from each advisory, so it has no need to fetch it: its summary and the fixed versions.
            const known = new Map((p.vulnerabilities || []).map((v) => [v.id, {
              id: v.id,
              summary: String(v.summary || '').replace(/\s+/g, ' ').slice(0, 200),
              fixed: [...new Set((v.affected || []).filter((a) => !a.package?.name || a.package.name === p.package?.name)
                .flatMap((a) => (a.ranges || []).flatMap((g) => (g.events || []).map((e) => e.fixed).filter(Boolean))))].sort(),
            }]));
            for (const g of p.groups || []) {
              const ids = [...(g.ids || [])].sort();
              const sev = Number(g.max_severity);
              rows.push({ lockfile: lock, package: p.package?.name, version: p.package?.version, ecosystem: p.package?.ecosystem, ids, max_severity: Number.isFinite(sev) ? sev : null,
                advisories: ids.map((id) => known.get(id)).filter(Boolean) });
            }
          }
        }
      }
      rows.sort((a, b) => `${a.lockfile}:${a.package}:${a.ids[0]}`.localeCompare(`${b.lockfile}:${b.package}:${b.ids[0]}`));
      fs.writeFileSync(path.join(out, 'raw', `${name}.json`), JSON.stringify(rows, null, 2) + '\n');
      for (const x of rows) add({ check: 'SEC-02', track: 'SEC', location: x.lockfile, rule: `osv:${x.ids[0]}`,
        severity: x.max_severity == null ? 'medium' : x.max_severity >= 9 ? 'critical' : x.max_severity >= 7 ? 'high' : x.max_severity >= 4 ? 'medium' : 'low',
        summary: `${x.package} ${x.version} (${x.ecosystem}) is affected by ${x.ids.join(', ')}.`,
        recommendation: 'Check whether the vulnerable code is reachable; upgrade to a fixed version.' });
    }
  }

  // ---------- 4. a clean install and build, then the project's own tests, once ----------
  {
    // Installs come first, with the network on and their install scripts off, so that nothing of the project's runs
    // while the network can be reached. Everything after them (builds, setup recipes, tests) runs with no network.
    const steps = allSteps;
    // Browser and end-to-end tests the run leaves unrun, since the images hold no browser: a suite a setup recipe
    // took out, and any manifest script for such tests, which the run never calls. Listed in run.json for triage.
    const unrun = steps_unrun;
    const BROWSER_SCRIPT = /(^|[:_.-])(e2e|browser|playwright|cypress|dusk)($|[:_.-])/i;
    const BROWSER_COMMAND = /\b(playwright|cypress|puppeteer|dusk)\b/i;
    const step = (suite, phase, image, command, extra = {}) => steps.push({ suite, phase, image, net: phase === 'install' || phase === 'outdated', command, dir: '.', ...extra });
    if (opts.test) {
      const image = opts.testImage || IMAGES.node;
      if (opts.install) step('custom', 'install', image, opts.install);
      step('custom', 'test', image, opts.test, { setups: [] });
    } else {
      // A manifest counts at the top of the clone or up to three folders below it (a monorepo's packages), wherever it
      // is tracked, except under folders that hold other people's code, build output or test material.
      const MANIFESTS = ['package.json', 'composer.json', 'pyproject.toml', 'pytest.ini', 'setup.py', 'requirements.txt'];
      // requirements.txt alone is a Python project only where tests lie beside it: documentation tools keep one too.
      const PY_TEST = /(^|\/)(test_[^/]*\.py|[^/]*_test\.py|conftest\.py)$/;
      // What `npm init` writes as the test script: it only prints that there is no test, and fails.
      const NO_TEST = /^\s*echo\s+\\?["']?Error: no test specified\\?["']?\s*&&\s*exit\s+1\s*$/;
      const NOT_A_PACKAGE = /(^|\/)(node_modules|vendor|dist|build|target|\.venv|venv|fixtures?|testdata|stubs|examples?)\//;
      const dirs = [...new Set(files.filter((f) => MANIFESTS.includes(path.posix.basename(f)) && !NOT_A_PACKAGE.test(f) && f.split('/').length <= 4)
        .map((f) => path.posix.dirname(f)))].sort((x, y) => (y === '.') - (x === '.') || x.localeCompare(y));
      const packs = dirs.map((dir) => {
        // A name ending in a slash stands for a folder: it is there when any tracked file is under it.
        const has = (f) => { const at = dir === '.' ? f : `${dir}/${f}`; return f.endsWith('/') ? files.some((x) => x.startsWith(at)) : files.includes(at); };
        const json = (f) => { try { return JSON.parse(fs.readFileSync(path.join(repo, dir, f), 'utf8')); } catch { return {}; } };
        const label = (kind) => (dir === '.' ? kind : `${kind} (${dir})`);
        return { dir, has, label,
          node: has('package.json') ? json('package.json').scripts || {} : null,
          php: has('composer.json') ? json('composer.json').scripts || {} : null,
          python: has('pyproject.toml') || has('pytest.ini') || has('setup.py')
            || (has('requirements.txt') && files.some((f) => (dir === '.' || f.startsWith(`${dir}/`)) && PY_TEST.test(f) && !NOT_A_PACKAGE.test(f))) };
      });
      const test = (p, kind, image, command, runtime) => {
        const setups = SETUPS.filter((s) => s.suite === kind && (s.when || []).every(p.has));
        for (const s of setups.filter((x) => x.leaves_out)) unrun.push({ suite: p.label(kind), folder: p.dir, what: s.leaves_out, how: `setup recipe: ${s.name}` });
        step(p.label(kind), 'test', image, [...setups.map((s) => s.command), command].join(' && '), { runtime, setups: setups.map((s) => s.name), dir: p.dir });
      };
      // A front end kept beside a PHP application often calls PHP from its build, so its steps use the PHP image,
      // which holds Node as well.
      for (const p of packs) p.nodeImage = p.php ? IMAGES.php : IMAGES.node;
      for (const p of packs) for (const [kind, scripts] of [['node', p.node], ['php', p.php]]) {
        for (const [name, command] of Object.entries(scripts || {})) {
          const text = [command].flat().join(' && ');
          if (name !== 'test' && name !== 'build' && (BROWSER_SCRIPT.test(name) || BROWSER_COMMAND.test(text)))
            unrun.push({ suite: p.label(kind), folder: p.dir, what: `script ${name}`, how: 'the run calls only the test script' });
        }
      }
      for (const p of packs) {
        const at = { dir: p.dir };
        // npm reads its own two lock files and no other: with a yarn, pnpm or bun lock file alone, what gets installed
        // is the newest that package.json allows, not what the project pinned. The step says so (lockfile_not_used).
        const locked = p.has('package-lock.json') || p.has('npm-shrinkwrap.json');
        const others = locked ? [] : ['yarn.lock', 'pnpm-lock.yaml', 'bun.lock', 'bun.lockb'].filter(p.has);
        if (p.node) step(p.label('node'), 'install', p.nodeImage, locked ? 'npm ci --ignore-scripts' : 'npm install --ignore-scripts',
          { ...at, lockfile_not_used: others.length ? others.join(', ') : undefined });
        if (p.php) step(p.label('php'), 'install', IMAGES.php, 'composer install --no-interaction --no-progress --no-scripts --no-plugins', at);
        if (p.python) step(p.label('python'), 'install', IMAGES.python, 'python -m venv .audit-venv && .audit-venv/bin/pip install pytest && ' +
          'if [ -f requirements.txt ]; then .audit-venv/bin/pip install -r requirements.txt; fi && ' +
          'if [ -f pyproject.toml ] || [ -f setup.py ]; then .audit-venv/bin/pip install -e .; fi', at);
      }
      // Dependency freshness (DEBT-06), read from the registries after the installs and before anything of the
      // project's runs: these commands read the lockfile and what was installed, and run none of it.
      for (const p of testsOnly ? [] : packs) {
        if (p.node && p.has('package-lock.json')) step(p.label('node'), 'outdated', p.nodeImage, 'npm outdated --json', { dir: p.dir, eco: 'npm' });
        if (p.php && p.has('composer.lock')) step(p.label('php'), 'outdated', IMAGES.php,
          'composer outdated --direct --locked --format=json --no-interaction --no-plugins --no-scripts', { dir: p.dir, eco: 'Packagist' });
        if (p.python) step(p.label('python'), 'outdated', IMAGES.python, '.audit-venv/bin/pip list --outdated --format=json --disable-pip-version-check',
          { dir: p.dir, eco: 'PyPI', declared: ['requirements.txt', 'pyproject.toml'].filter(p.has).map((f) => path.join(repo, p.dir, f)) });
      }
      for (const p of packs) {
        const at = { dir: p.dir };
        if (p.node?.build) step(p.label('node'), 'build', p.nodeImage, 'npm run build', at);
        if (p.php) step(p.label('php'), 'build', IMAGES.php, 'composer dump-autoload --no-interaction', at);
      }
      for (const p of packs) {
        if (p.node?.test && !NO_TEST.test(String(p.node.test))) test(p, 'node', p.nodeImage, 'npm test', ['node', '--version']);
        if (p.php?.test) test(p, 'php', IMAGES.php, 'composer test', ['php', '-r', 'echo PHP_VERSION;']);
        if (p.python) test(p, 'python', IMAGES.python, '.audit-venv/bin/python -m pytest -q', ['python', '--version']);
      }
    }
    // serve wants the install and the build only, in a copy that stays.
    if (prepare) for (let i = steps.length - 1; i >= 0; i--) if (steps[i].phase === 'test') steps.splice(i, 1);
    if (opts.check) { const c = hostCheck(steps, repo, head, tmp); try { removeTree(tmp); } catch { /* named by preflight */ } return c; }
    const why = !opts.tests ? '--no-tests' : !steps.length ? 'no manifest names an install, a build or a test; pass --test "<command>"' : null;
    if (why) for (const n of ['install-build', 'outdated', 'tests']) record(n, { ran: false, skipped: true, reason: why });
    else if (!dockerOk && !opts.host) for (const n of ['install-build', 'outdated', 'tests']) record(n, { ran: false, reason: noDocker });
    else {
      // A copy, so the steps can write without touching the clone the scanners read.
      const work = prepare ? prepare.work : path.join(tmp, 'work');
      fs.cpSync(repo, work, { recursive: true, verbatimSymlinks: true });
      // The containers get the line endings a Linux checkout has; --host keeps this computer's (linuxEndings, above).
      if (!opts.host) lfRestored = linuxEndings(repo, work);
      const tail = (r) => mask((r.stdout + r.stderr).split(/\r?\n/).slice(testsOnly ? -200 : -60).join('\n'));
      const broken = new Map();
      for (const s of steps) {
        if (broken.has(s.suite)) { s.skipped = broken.get(s.suite); continue; }
        // Composer stops a script after 300 seconds unless told otherwise; a slow machine is not a failing test.
        // pip gives up on a connection that stays silent after two more tries, not five: the step is run again anyway.
        const rest = ['--rm', '--pull', 'never', '-e', 'COMPOSER_PROCESS_TIMEOUT=0', '-e', 'PIP_RETRIES=2', '-e', 'PIP_DISABLE_PIP_VERSION_CHECK=1',
          ...mount(work, '/work', false), '-w', s.dir === '.' ? '/work' : `/work/${s.dir}`, s.image, 'sh', '-c', s.command];
        // With --host the step runs on this computer, where the network can't be taken away. On Windows a step written
        // for a POSIX shell (a setup recipe, Python's install and tests) can't run there, and is skipped with that reason.
        if (opts.host && process.platform === 'win32' && (s.setups?.length || s.suite.startsWith('python'))) {
          s.skipped = 'its commands are written for a POSIX shell, which --host does not have on Windows';
          broken.set(s.suite, s.skipped);
          continue;
        }
        const at = s.dir === '.' ? work : path.join(work, ...s.dir.split('/'));
        const go = (net) => (opts.host ? hostTimed(s.command, at, net ? NET_MINUTES : OFF_MINUTES, path.join(tmp, `host-${++hostRuns}.log`))
          : net ? dockerNet(rest) : dockerTimed(['--network', 'none', ...rest], OFF_MINUTES));
        // Before a second attempt at an install that passed the limit: the folder the first attempt was filling goes,
        // unless the project tracks files there.
        const reset = s.phase !== 'install' ? null : () => {
          for (const f of INSTALL_FOLDERS[s.suite.split(' ')[0]] || []) {
            const rel = s.dir === '.' ? f : `${s.dir}/${f}`;
            if (files.some((x) => x.startsWith(`${rel}/`)) || !fs.existsSync(path.join(work, ...rel.split('/')))) continue;
            try { removeTree(path.join(work, ...rel.split('/'))); (s.cleared ||= []).push(rel); } catch { /* the second attempt will say what is wrong */ }
          }
        };
        let r = s.net ? online(() => go(true), undefined, reset) : go(false);
        let ms = r.ms;
        if (r.retried) Object.assign(s, { retried: r.retried, first_tail: tail(r.first) });
        // A build that cannot run without the network is run once more with it, and reported as needing it.
        if (s.phase === 'build' && r.status !== 0 && r.status !== null && !opts.host) {
          Object.assign(s, { offline_exit: r.status, offline_tail: tail(r), net: true });
          r = online(() => go(true));
          ms += r.ms;
          if (r.retried) Object.assign(s, { retried: r.retried, first_tail: tail(r.first) });
        }
        if (s.phase === 'outdated') s.stdout = r.stdout;
        Object.assign(s, { exit: r.status, ms, ran: r.status !== null && !r.error, timed_out: r.timedOut || undefined, output_tail: tail(r), left_running: r.leftRunning,
          late: r.capped ? `reached the --minutes ${opts.minutes} limit` : r.timedOut ? (s.net ? `passed ${LIMIT} twice` : `passed ${OFF_LIMIT}`) : undefined });
        if (s.phase === 'install' && r.status !== 0) broken.set(s.suite, r.capped ? `its install reached the --minutes ${opts.minutes} limit` : r.timedOut ? `its install passed ${LIMIT}` : 'its install failed');
        // pytest exits 5 when it found no test to run: a project without tests, not a failing one.
        if (s.phase === 'test' && s.suite.startsWith('python') && r.status === 5 && !opts.test) s.skipped = NO_PYTESTS;
        if (s.phase === 'test' && s.runtime) s.version = firstLine((opts.host ? run(s.runtime[0], s.runtime.slice(1), { env: hostEnv() })
          : docker(['run', '--rm', '--pull', 'never', '--network', 'none', s.image, ...s.runtime])).stdout);
      }
      const view = (s) => ({ suite: s.suite, folder: s.dir, phase: s.phase, lockfile_not_used: s.lockfile_not_used, image: opts.host ? 'this computer' : s.image,
        digest: opts.host ? undefined : imageInfo(s.image), network: opts.host || s.net,
        failed_without_network: s.offline_exit === undefined ? undefined : true, setups: s.setups, runtime: s.version,
        command: s.command, exit: s.exit ?? null, ms: s.ms, skipped: s.skipped, retried: s.retried, timed_out: s.timed_out,
        removed_before_second_attempt: s.cleared });
      const failedOf = (list) => list.filter((s) => !s.skipped && s.exit !== 0);
      // A step stopped for good at a limit was not run: it is named as the reason, and is no finding about the project.
      const late = (list) => { const l = list.filter((s) => s.timed_out); return l.length ? l.map((s) => `the ${s.suite} ${s.phase} step ${s.late}`).join('; ') : undefined; };
      const noInstall = (list) => (list.every((s) => s.skipped === NO_PYTESTS) ? NO_PYTESTS
        : list.some((s) => /POSIX shell/.test(s.skipped || '')) ? 'its commands are written for a POSIX shell, which --host does not have on Windows'
        : list.some((s) => /--minutes/.test(s.skipped || '')) ? `the install it needs reached the --minutes ${opts.minutes} limit`
        : list.some((s) => /limit$/.test(s.skipped || '')) ? `the install it needs passed ${LIMIT} twice` : 'the install it needs failed');
      // Dependency freshness: what each registry answered, reduced to name, versions and how far behind.
      {
        const list = steps.filter((s) => s.phase === 'outdated');
        const done = list.filter((s) => !s.skipped);
        const parts = (v) => (String(v ?? '').match(/\d+/g) || []).map(Number);
        const behind = (cur, latest) => { const a = parts(cur), b = parts(latest); return a[0] !== b[0] ? 'major' : a[1] !== b[1] ? 'minor' : 'patch'; };
        const norm = (n) => String(n).toLowerCase().replace(/[-_.]+/g, '-');
        const rows = [];
        for (const s of done) {
          let j = null;
          try { j = JSON.parse(s.stdout.slice(s.stdout.search(/[\[{]/))); } catch {}
          // A registry that could not be reached answers with an error, in JSON too (npm: {"error": …}, exit 1, which
          // is also its exit code for "some are behind"). That is no list, and must not read as "nothing is behind".
          const shape = !j ? false : s.eco === 'npm' ? !Array.isArray(j) && !Object.hasOwn(j, 'error') && [0, 1].includes(s.exit)
            : s.eco === 'Packagist' ? s.exit === 0 && (Array.isArray(j.locked) || Array.isArray(j.installed)) : s.exit === 0 && Array.isArray(j);
          if (j && !shape) { s.why = clean(j.error?.summary || j.error?.code || `exit ${s.exit}, and no list of the expected form`, 160); j = null; }
          s.ran = !!j;
          if (!j) continue;
          let found = [];
          if (s.eco === 'npm') found = Object.entries(j).map(([name, x]) => ({ package: name, current: x.current || x.wanted, latest: x.latest }));
          else if (s.eco === 'Packagist') found = (j.locked || j.installed || []).map((x) => ({ package: x.name, current: x.version, latest: x.latest }));
          else {
            // pip lists everything installed; only what the project names itself is kept, where it names anything.
            const text = (s.declared || []).map((f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } }).join('\n').toLowerCase().replace(/[-_.]+/g, '-');
            found = j.map((x) => ({ package: x.name, current: x.version, latest: x.latest_version }))
              .filter((x) => !text.trim() || new RegExp(`(^|[^a-z0-9-])${norm(x.package).replace(/[^a-z0-9-]/g, '')}([^a-z0-9-]|$)`, 'm').test(text));
          }
          s.rows = found.filter((x) => x.current && x.latest && x.current !== x.latest)
            .map((x) => ({ folder: s.dir, ecosystem: s.eco, ...x, behind: behind(x.current, x.latest) }))
            .sort((a, b) => a.package.localeCompare(b.package));
          rows.push(...s.rows);
        }
        if (!list.length) record('outdated', { ran: false, skipped: true, reason: 'no lockfile or installed set to compare' });
        else if (!done.length) record('outdated', { ran: false, skipped: true, reason: noInstall(list) });
        else {
          const failed = done.filter((s) => !s.ran);
          record('outdated', { steps: list.map(view), exit: failed.length ? failed[0].exit : 0, ms: done.reduce((n, s) => n + s.ms, 0), ran: !failed.length,
            reason: late(done) || (failed.length ? `no list came back for ${failed.map((s) => `${s.suite}${s.why ? ` (${s.why})` : ''}`).join(', ')}` : undefined) });
          fs.writeFileSync(path.join(out, 'raw', 'outdated.json'), JSON.stringify(rows, null, 2) + '\n');
          for (const s of done.filter((x) => x.ran)) {
            const majors = s.rows.filter((x) => x.behind === 'major');
            if (majors.length) add({ check: 'DEBT-06', track: 'DEBT', severity: 'low', location: `(dependencies: ${s.suite})`, rule: 'outdated',
              summary: `${majors.length} ${s.eco} ${majors.length === 1 ? 'dependency is' : 'dependencies are'} a major version behind: ${majors.map((x) => `${x.package} ${x.current} (latest ${x.latest})`).join(', ')}. raw/outdated.json lists all ${s.rows.length} that are behind.`,
              recommendation: 'Triage: weigh each major update against what it would break; minor and patch updates are in the raw list only.' });
          }
        }
      }
      for (const [name, list, check, file] of [['install-build', steps.filter((s) => s.phase !== 'test' && s.phase !== 'outdated'), 'BUG-01', 'install-build.json'],
        ['tests', steps.filter((s) => s.phase === 'test'), 'BUG-02', 'tests.json']]) {
        const done = list.filter((s) => !s.skipped);
        if (!list.length) { record(name, { ran: false, skipped: true, reason: name !== 'tests' ? 'nothing to install or build' : prepare ? 'serve installs and builds only; test-clone runs the tests' : 'no test command found in a manifest; pass --test "<command>"' }); continue; }
        if (!done.length) { record(name, { ran: false, skipped: true, reason: noInstall(list) }); continue; }
        const failed = failedOf(list);
        record(name, { steps: list.map(view), exit: failed.length ? failed[0].exit : 0, ms: done.reduce((n, s) => n + s.ms, 0), ran: done.every((s) => s.ran), reason: late(done) });
        fs.writeFileSync(path.join(out, 'raw', file), JSON.stringify({ exit: failed.length ? failed[0].exit : 0,
          steps: list.map((s) => ({ suite: s.suite, folder: s.dir, phase: s.phase, lockfile_not_used: s.lockfile_not_used, network: s.net, failed_without_network: s.offline_exit === undefined ? undefined : true,
            setups: s.setups, command: s.command, exit: s.exit ?? null, skipped: s.skipped, retried: s.retried, timed_out: s.timed_out,
            removed_before_second_attempt: s.cleared,
            output_tail: s.phase === 'test' || s.phase === 'install' || (!s.skipped && s.exit !== 0) ? s.output_tail : undefined,
            output_tail_first_attempt: s.first_tail, output_tail_without_network: s.offline_tail })) }, null, 2) + '\n');
        for (const s of failed.filter((x) => !x.timed_out)) add(check === 'BUG-01'
          ? { check, track: 'BUG', severity: 'medium', location: `(${s.phase}: ${s.suite})`, rule: 'install-build',
            summary: `The ${s.suite} ${s.phase} step exited ${s.exit}${s.offline_exit === undefined ? '' : ', with the network and without it'}; see raw/install-build.json.`,
            recommendation: s.phase === 'install' ? 'Fix the install first: nothing after it could run for this suite.' : 'Read the build output before trusting the tests that follow it.' }
          : { check, track: 'BUG', severity: 'medium', location: `(test suite: ${s.suite})`, rule: 'tests',
            summary: `The ${s.suite} test command exited ${s.exit}; see raw/tests.json.`,
            recommendation: 'Read the failing tests before trusting other results. The tests run with no network, so one that needs it fails here.' });
        // A build that passed only once it had the network is reported too: what it fetches is not in the repository.
        for (const s of done.filter((x) => x.offline_exit !== undefined && x.exit === 0)) add({ check: 'BUG-01', track: 'BUG', severity: 'low',
          location: `(build: ${s.suite})`, rule: 'build-network',
          summary: `The ${s.suite} build needs the network: it failed without it and passed with it; raw/install-build.json shows what it could not reach.`,
          recommendation: 'See what the build fetches, and whether that can be kept in the repository or installed with the dependencies instead.' });
      }
    }
  }

  {
    const t = ran.find((x) => x.name === 'tests');
    if (t && steps_unrun.length) t.browser_tests_not_run = steps_unrun;
  }

  // ---------- 5. Semgrep, rulesets for the languages present ----------
  if (!testsOnly) {
    const name = 'semgrep';
    const ext = new Set(files.map((f) => path.extname(f).toLowerCase()));
    const configs = [];
    if (['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.html'].some((e) => ext.has(e))) configs.push('p/javascript', 'p/typescript', 'p/nodejs', 'p/xss');
    if (ext.has('.php')) configs.push('p/php');
    if (ext.has('.py')) configs.push('p/python');
    if (['.kt', '.java'].some((e) => ext.has(e))) configs.push('p/kotlin', 'p/java');
    // Source files in a language none of these rulesets reads: no static scan looked at them, and a run that says
    // nothing about it would read as if one had. run.json names them, for triage to carry into "Checks skipped".
    const COVERED = ['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.html', '.php', '.py', '.kt', '.java'];
    const SOURCE = ['.go', '.rb', '.rs', '.cs', '.c', '.h', '.cc', '.cpp', '.hpp', '.swift', '.scala', '.sh', '.bash', '.zsh', '.ps1', '.psm1', '.bat', '.cmd', '.sql', '.vue', '.svelte',
      '.dart', '.ex', '.exs', '.lua', '.pl', '.pm', '.r', '.m', '.mm', '.tf', '.groovy', '.clj', '.erl', '.hs', '.elm', '.sol', '.zig', '.jl', '.vb', '.fs', '.aspx', '.jsp', '.cshtml', '.razor', '.twig'];
    const uncovered = SOURCE.filter((e) => !COVERED.includes(e) && ext.has(e))
      .map((e) => ({ extension: e, files: files.filter((f) => path.extname(f).toLowerCase() === e).length })).sort((a, b) => b.files - a.files);
    if (!dockerOk) record(name, { ran: false, reason: noDocker, not_covered: uncovered.length ? uncovered : undefined });
    else if (!configs.length) record(name, { ran: false, skipped: true, reason: 'no language with a ruleset here', not_covered: uncovered.length ? uncovered : undefined });
    else {
      // --disable-nosem: a `nosemgrep` comment in the project's code does not take a finding away.
      const r = online(() => dockerNet(['--rm', '--pull', 'never', ...mount(repo, '/src'), IMAGES.semgrep, 'semgrep', 'scan', '--metrics=off', '--disable-nosem', '--json', '--quiet',
        ...configs.flatMap((c) => ['--config', c]), '/src']), (x) => x.stderr);
      const version = firstLine(docker(['run', '--rm', '--pull', 'never', IMAGES.semgrep, 'semgrep', '--version']).stdout);
      let j = null;
      try { j = JSON.parse(r.stdout); } catch {}
      const ok = !!j;
      record(name, { image: IMAGES.semgrep, digest: imageInfo(IMAGES.semgrep), version, configs, not_covered: uncovered.length ? uncovered : undefined, exit: r.status, ms: r.ms, ran: ok, retried: r.retried,
        parse_errors: j ? (j.errors || []).length : undefined, reason: ok ? undefined : r.timedOut ? `it passed ${LIMIT} twice`
          : firstLine(r.stderr) || (r.stdout.trim() ? `its output was not JSON (exit ${r.status})`
          // Tested: with semgrep.dev out of reach, Semgrep exits 2 and prints nothing, even with --json.
          // Tested on 2026-12-07: so it does when its proxy's certificate authority is not trusted (--ca-file).
          : `exit ${r.status} with no output, as when semgrep.dev, where its rule sets come from, cannot be reached, or, in a cloud VM, `
            + 'when the certificate authority of its proxy was not given with --ca-file') });
      if (ok) {
        // Source lines are dropped: they can hold secrets.
        const rows = (j.results || []).map((x) => ({ file: path.posix.relative('/src', x.path), line: x.start?.line, rule: x.check_id,
          severity: x.extra?.severity, message: String(x.extra?.message || '').replace(/\s+/g, ' ').slice(0, 300) }))
          .sort((a, b) => `${a.file}:${String(a.line).padStart(6, '0')}:${a.rule}`.localeCompare(`${b.file}:${String(b.line).padStart(6, '0')}:${b.rule}`));
        fs.writeFileSync(path.join(out, 'raw', `${name}.json`), JSON.stringify({ results: rows, errors: (j.errors || []).map((e) => ({ type: e.type, path: e.path ? path.posix.relative('/src', e.path) : null, message: String(e.message || '').slice(0, 200) })) }, null, 2) + '\n');
        for (const x of rows) add({ check: 'SEC-03', track: 'SEC', location: `${x.file}:${x.line}`, rule: `semgrep:${x.rule}`,
          severity: x.severity === 'ERROR' ? 'medium' : x.severity === 'WARNING' ? 'low' : 'info', summary: x.message,
          recommendation: 'Triage: confirm the pattern is reachable with untrusted input before fixing.' });
      }
    }
  }

  // ---------- findings.yaml and run.json ----------
  const q = (s) => JSON.stringify(String(s ?? '')); // a YAML double-quoted scalar is a JSON string
  findings.sort((a, b) => `${a.check}|${a.location}|${a.rule}`.localeCompare(`${b.check}|${b.location}|${b.rule}`));
  const counters = {};
  const yaml = findings.map((f) => {
    const n = (counters[f.check] = (counters[f.check] || 0) + 1);
    return [
      `- id: ${f.check}-T${n}`, `  track: ${f.track}`, `  check: ${f.check}`,
      `  severity: ${f.severity}            # provisional: set in triage`, '  confidence: plausible', '  status: open',
      `  location: ${q(f.location)}`, `  summary: ${q(f.summary)}`, `  recommendation: ${q(f.recommendation)}`,
      `  notes: ${q(`tool rule ${f.rule}${f.fingerprint ? `; fingerprint ${f.fingerprint}` : ''}`)}`,
    ].join('\n');
  }).join('\n');
  fs.writeFileSync(path.join(out, 'findings.yaml'),
    `# audit-tools ${opts.tier} tier on ${head}. Every finding is plausible until triaged.\n${yaml ? yaml + '\n' : '[]\n'}`);
  const missing = ran.filter((t) => !t.ran && !t.skipped).map((t) => `${t.name}: ${t.reason || 'failed'}`);
  fs.writeFileSync(path.join(out, 'run.json'), JSON.stringify({
    commit: head, tier: opts.tier, node: process.version, docker: dockerOk, network_step_minutes: NET_MINUTES, offline_step_minutes: OFF_MINUTES, ca_file: opts.caFile,
    files_given_lf: lfRestored || undefined, suppression_files: suppression.length ? suppression : undefined, tools: ran, unavailable: missing, findings: findings.length,
  }, null, 2) + '\n');
  // The output folder's mark, by which finish knows it for a thing this script made (the marks, above).
  if (!testsOnly) { try { writeMark('out', out, ['tools output', localTime()]); } catch { /* without a mark, finish deletes it only from the session's own scratchpad */ } }
  // The results are written; a work copy that can't be deleted must not fail the run, but it is said and logged.
  let left = '';
  try { removeTree(tmp); }
  catch (e) {
    left = `; the temporary folder ${tmp} could not be deleted`;
    console.error(`audit-tools: could not delete the temporary folder ${tmp} (${e.code || e.message}); delete it by hand.` +
      (opts.host ? ' With --host, a process the tests started detached and left running may hold it: stop that process first.' : ''));
  }
  // --test replaces each manifest's install as well as its tests, so a test that needs packages fails without
  // --install for a reason that is not the code's.
  const NO_INSTALL = opts.test && !opts.install
    ? 'install: not run (--test was given without --install, and --test replaces each manifest\'s install; if the tests need packages, pass --install "<command>" too)' : '';
  if (testsOnly) {
    // What a fixing session needs: each step's result, and the end of the output of the tests and of a failed step.
    const rows = ran.filter((t) => t.name === 'install-build' || t.name === 'tests');
    const done = rows.some((t) => t.steps) ? allSteps : [];
    say(`${prepare ? 'install and build' : 'test-clone'}: ${repo}${head ? ` at ${head.slice(0, 10)}, with any uncommitted change` : ''}`);
    if (opts.host) say(`on this computer (${os.type()} ${os.release()}, ${os.arch()}), outside Docker: the steps had the network and ran as you`);
    if (lfRestored) say(`line endings: ${lfRestored} file${lfRestored === 1 ? '' : 's'} that git checked out here with Windows line endings (CRLF) had LF in the containers' copy, as a Linux checkout has them`);
    if (NO_INSTALL && !prepare) say(NO_INSTALL);
    for (const s of done) {
      say(`${s.suite} ${s.phase}: ${s.skipped ? `skipped (${s.skipped})` : s.timed_out ? `stopped (it ${s.late})` : `exit ${s.exit}`}${s.retried ? ` (${s.retried})` : ''}` +
        `${s.left_running ? `; it left ${s.left_running} running, which were stopped` : ''}`);
      if (!s.skipped && (s.phase === 'test' || s.exit !== 0)) { say(`----- the end of its output: ${s.command}`); say(s.output_tail.trimEnd()); say('-----'); }
    }
    for (const t of rows.filter((x) => !x.steps)) say(`${t.name}: ${t.skipped && done.length ? 'nothing to do' : 'not run'} (${t.reason})`);
    for (const s of done.filter((x) => x.lockfile_not_used)) say(`${s.suite} install: npm does not read ${s.lockfile_not_used}, so the versions installed are the newest package.json allows, not the ones the project pinned`);
    const tests = done.filter((s) => s.phase === 'test');
    const bad = done.filter((s) => s.skipped || s.exit !== 0);
    if (prepare) return bad.length || !dockerOk ? 1 : 0;
    const ok = tests.length > 0 && !bad.length;
    // A test step that found no test (pytest's exit 5) ran no test either.
    const none = !done.length || !tests.some((s) => !s.skipped || s.skipped !== NO_PYTESTS) || !tests.length;
    say(ok ? `PASS: ${tests.length} test step${tests.length === 1 ? '' : 's'} passed.` : none ? 'FAIL: no test was run.'
      : `FAIL: ${bad.map((s) => `${s.suite} ${s.phase}`).join(', ')}.`);
    detail = (ok ? `passed: ${tests.length} test step(s)` : none ? 'no test was run' : `failed: ${bad.map((s) => `${s.suite} ${s.phase}`).join(', ')}`) +
      `${head ? ` on ${head.slice(0, 10)}` : ''}${opts.host ? ', on this computer' : ''}${lfRestored ? `; ${lfRestored} file(s) given LF` : ''}${left}`;
    return ok ? 0 : 1;
  }
  // The run log keeps what run.json held once the scratch folder is gone: one line per tool, then the total.
  const name = path.basename(repo);
  for (const t of ran) log('tools', name, t.name, t.ran ? `exit ${t.exit}` : t.skipped ? 'skipped' : t.exit != null ? `failed, exit ${t.exit}` : 'not run', t.ms == null ? '-' : `${t.ms} ms`,
    [t.reason, ...new Set([t.retried, ...(t.steps || []).map((s) => s.retried)].filter(Boolean)),
      t.browser_tests_not_run ? `browser tests not run: ${t.browser_tests_not_run.map((u) => `${u.suite} ${u.what}`).join(', ')}` : ''].filter(Boolean).join('; '));
  const total = `${findings.length} finding${findings.length === 1 ? '' : 's'} on ${head.slice(0, 10)}; ${ran.filter((t) => t.ran).length} of ${ran.length} tools ran`;
  log('tools', name, `exit ${missing.length ? 1 : 0}`, `${Date.now() - started} ms`, total + (lfRestored ? `; ${lfRestored} file(s) given LF in the containers' copy` : '') + left);
  console.log(`audit-tools: ${total}${missing.length ? ` (not run: ${missing.join('; ')})` : ''}. Output: ${out}`);
  if (NO_INSTALL) console.log(`audit-tools: ${NO_INSTALL}.`);
  if (lfRestored) console.log(`audit-tools: ${lfRestored} file${lfRestored === 1 ? '' : 's'} checked out with Windows line endings had LF in the containers' copy, as a Linux checkout has them (run.json: files_given_lf).`);
  if (steps_unrun.length) console.log(`audit-tools: browser tests not run (the images hold no browser): ${steps_unrun.map((u) => `${u.suite} ${u.what}`).join(', ')}. run.json lists them.`);
  for (const s of allSteps.filter((x) => x.lockfile_not_used)) console.log(`audit-tools: ${s.suite}: npm does not read ${s.lockfile_not_used}, so what was installed and tested is the newest package.json allows, not what the project pinned (run.json: lockfile_not_used).`);
  const gaps = ran.find((t) => t.name === 'semgrep')?.not_covered;
  if (gaps) console.log(`audit-tools: no Semgrep ruleset read ${gaps.map((g) => `${g.extension} (${g.files} file${g.files === 1 ? '' : 's'})`).join(', ')}; run.json lists them (semgrep: not_covered), for "Checks skipped".`);
  if (suppression.length) console.log(`audit-tools: the project has files that tell a scanner what to leave out: ${suppression.map((x) => `${x.file} (${x.tool}, ${x.applied ? 'applied' : 'not applied'})`).join(', ')}. run.json lists them (suppression_files).`);
  return missing.length ? 1 : 0;
}

// ---------- write (the audit folder's files, from a draft; ground rule 1) ----------
// A session's file tools ask before each write outside its scratchpad. This command is the one plain call for the
// writes ground rule 1's table lists in an audit folder, made only under the session's own lock: a file is drafted
// in the scratchpad and put in place whole, a file already there is replaced or deleted only when --replaces gives
// its present SHA-256 (so a draft made from an older copy is refused), and the ledger only ever gains a line.
const RESULT_NAME = /^AUDIT-\d{4}-\d{2}-\d{2}_\d{4}-[A-Za-z0-9][A-Za-z0-9._-]*\.md$/;
const MOCKUP_NAME = /^mockups\/[A-Za-z0-9][A-Za-z0-9._-]*\.(html|svg|png|jpe?g|webp|css|md)$/;
const WRITE_MAX = 8 * 1024 * 1024;
// What the findings in a result file add up to, by severity. A session counts its own findings wrong now and then, so
// write says the real numbers before the ledger line is due.
function severityCounts(text) {
  const n = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  for (const [, block] of text.matchAll(/^```ya?ml[ \t]*\r?\n([\s\S]*?)^```/gm)) {
    const severity = (block.match(/^severity:[ \t]*([a-z]+)/m) || [])[1];
    if (/^id:[ \t]*[^\s#]/m.test(block) && Object.hasOwn(n, severity)) n[severity]++;
  }
  return Object.entries(n).filter(([, c]) => c).map(([s, c]) => `${c} ${s}`).join(', ');
}
function writeCmd(args) {
  const o = parse(args, ['docs', 'session', 'as', 'from', 'replaces', 'delete', 'ledger-line']);
  const t = target(o._[0], { auditFolder: true });
  const af = auditFolder(t, o.docs);
  const folder = t.own ? af : af.path;
  if (!o.session) fail('--session is required: the audit folder is written only under this session\'s lock');
  const line = o['ledger-line'];
  const forms = [o.as !== undefined || o.from !== undefined, o.delete !== undefined, line !== undefined].filter(Boolean).length;
  if (forms !== 1) fail('give one of: --as <name> --from <file> (put a file), --delete <name> (delete a result file), --ledger-line "<line>" (append to the ledger)');
  if (o.replaces !== undefined && !/^[0-9a-f]{8,64}$/i.test(o.replaces)) fail('--replaces is the SHA-256 of the file now in place (from audit-files), or its first 8 characters or more');
  const nameOk = (n, forDelete) => {
    if (t.own) return /^(portfolio_runs|file_runs)\//.test(n) && RESULT_NAME.test(n.replace(/^[a-z_]+\//, ''));
    return RESULT_NAME.test(n) || MOCKUP_NAME.test(n) || (!forDelete && (n === 'PROFILE.md' || n === 'LATER_PROJECTS.md'));
  };
  const names = t.own ? 'portfolio_runs/AUDIT-<date>_<time>-….md or file_runs/AUDIT-<date>_<time>-….md'
    : 'AUDIT-<date>_<time>-<scope>.md, PROFILE.md, LATER_PROJECTS.md or mockups/<file>';
  const lockFile = path.join(folder, LOCK);
  const owner = fs.existsSync(lockFile) ? (fs.readFileSync(lockFile, 'utf8').match(/^session:\s*(.*)$/m) || [])[1] || '' : null;
  if (owner === null || sessionId(owner) !== sessionId(o.session)) {
    say(owner === null ? `NO LOCK at ${lockFile}: take it first (the lock command); nothing was written.` : 'LOCKED by another session; nothing was written (section 12.8).');
    detail = owner === null ? 'no lock held' : 'LOCKED by another session';
    return 3;
  }
  const refuse = (why, short) => { say(`FAIL: ${why}; nothing was written.`); detail = `FAIL: ${short}`; return 1; };
  if (line !== undefined) {
    if (o.replaces !== undefined) fail('--replaces goes with --as or --delete');
    if (/[\r\n]/.test(line) || line.length > 4000) fail('--ledger-line is one line, up to 4000 characters');
    const m = line.match(/^- (\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}) · \S/);
    if (!m) fail('--ledger-line starts "- YYYY-MM-DD HH:MM · ", the finish time, then the rest of the line (section 9.5)');
    const at = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]).getTime();
    if (!(Math.abs(Date.now() - at) < 24 * 3600000)) fail('--ledger-line carries the finish time, which is now: its date and time are more than a day from this machine\'s clock');
    if (at - Date.now() > 2 * 60000) fail(`--ledger-line carries the finish time, and ${m[4]}:${m[5]} is still to come: it is ${localTime()} now`);
    const ledger = path.join(folder, LEDGER);
    if (isFile(ledger)) {
      const old = fs.readFileSync(ledger, 'utf8');
      const eol = old.includes('\r\n') ? '\r\n' : '\n';
      fs.appendFileSync(ledger, `${old && !old.endsWith('\n') ? eol : ''}${line}${eol}`);
      say(`ledger line appended to ${ledger}:`);
    } else {
      if (t.own) return refuse(`there is no ${LEDGER} in ${folder}`, 'no root ledger');
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(ledger, `# Audit ledger: ${t.name}\n\nOne line per run that runs checks, and per session that edits a result file (DEFECT_AUDIT.md 9.5). Finish times.\nNo titles, locations or descriptions. Never deleted.\n\n${line}\n`, { flag: 'wx' });
      say(`ledger started at ${ledger}, with the line:`);
    }
    say(line);
    say(`${sha256(ledger)}  ${LEDGER}`);
    detail = 'ledger line appended';
    return 0;
  }
  const name = String(o.delete !== undefined ? o.delete : o.as || '').replace(/\\/g, '/');
  if (!nameOk(name, o.delete !== undefined)) fail(`${o.delete !== undefined ? '--delete' : '--as'} names a file of the audit folder: ${o.delete !== undefined && !t.own ? 'AUDIT-<date>_<time>-<scope>.md or mockups/<file>' : names}`);
  const dest = path.join(folder, ...name.split('/'));
  const there = isFile(dest) ? sha256(dest) : null;
  if (fs.existsSync(dest) && there === null) return refuse(`${dest} is not a file`, 'not a file');
  const matches = there !== null && o.replaces !== undefined && there.startsWith(o.replaces.toLowerCase());
  if (o.delete !== undefined) {
    if (there === null) return refuse(`${name} is not in ${folder}`, 'no such file');
    if (!matches) return refuse(`${name} is ${there} now, which is not the file --replaces names${o.replaces === undefined ? ' (--replaces is required to delete)' : ''}`, 'the file in place is not the one named');
    fs.unlinkSync(dest);
    say(`deleted ${name} (it was ${there}) from ${folder}`);
    if (SYNCED.test(dest)) say('It is in a synced folder: remind the user to remove it for good from the sync provider\'s deleted files (section 12.5).');
    say(`now: ${localTime()}`);
    detail = `deleted ${name}`;
    return 0;
  }
  if (!o.from) fail('--from is required with --as: the draft to put in place');
  const src = path.resolve(o.from);
  if (!isFile(src)) fail(`${src} is not a file`);
  if (path.resolve(src).toLowerCase() === path.resolve(dest).toLowerCase()) fail('--from is the draft, not the file in the audit folder');
  // A draft is written in a session's scratchpad. Taken from anywhere, this command would copy any file of the
  // computer into a folder the session reads unasked. The place is judged with links followed.
  if (!scratchPlace(src)?.inside) fail(`--from takes a draft in a session's scratchpad (a folder named scratchpad below ${temps().join(' or ')}), not ${src}`);
  const data = fs.readFileSync(src);
  if (data.length > WRITE_MAX) fail(`${src} is over ${WRITE_MAX / 1048576} MB`);
  if (!data.length) fail(`${src} is empty`);
  if (!/\.(png|jpe?g|webp)$/.test(name) && data.includes(0)) fail(`${src} is not a text file`);
  if (there !== null && !matches) return refuse(`${name} is already in ${folder} with the hash ${there}${o.replaces === undefined ? '. To replace it, read it as it is now and pass --replaces with that hash' : ', which is not the file --replaces names. Read it as it is now, carry its changes into the draft, and pass its hash'}`, 'the file in place is not the one named');
  if (there === null && o.replaces !== undefined) return refuse(`${name} is not in ${folder}, so there is nothing for --replaces to name`, 'nothing to replace');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, data);
  const now = sha256(dest);
  say(`${there === null ? 'wrote' : 'replaced'} ${name} in ${folder}${there === null ? '' : ` (it was ${there})`}`);
  say(`${now}  ${data.length}  ${name}`);
  const counts = RESULT_NAME.test(path.basename(name)) ? severityCounts(data.toString('utf8')) : '';
  if (counts) say(`The findings in it, by severity: ${counts}. Its summary and the ledger line have to say the same; if they don't, correct them.`);
  say(`now: ${localTime()}`); // a ledger line, which starts with the time, usually comes next
  detail = `${there === null ? 'wrote' : 'replaced'} ${name}${counts ? ` (${counts})` : ''}`;
  return 0;
}

// ---------- git (a git step with no shell: in a clone the script made, or reading a target) ----------
// A session's own git command asks every time: Claude Code will not run git in another folder unasked. This is the
// one plain call for those steps. Git is started directly, with no shell. In a clone the script made, the commands
// below may read, and may write inside the clone; on a target, only the ones that read. Whatever could make git
// start another program, read a file outside the repository or reach the network is switched off or refused:
// hooks, an editor, a pager, signing, an external diff or merge strategy, a command run by rebase, a path outside
// the repository, any transport but local files, each program the repository's own settings name (programSettings,
// above: a target may hold such settings, which it is not refused for) and, in a clone, any setting in its
// .git/config that the clone command and git's own branch tracking do not write.
const GIT_READ = ['status', 'log', 'diff', 'show', 'branch', 'rev-parse', 'rev-list', 'ls-files', 'ls-tree', 'cat-file', 'merge-base',
  'for-each-ref', 'describe', 'check-ignore', 'name-rev', 'shortlog', 'stash', 'remote', 'grep', 'tag', 'count-objects'];
const GIT_WRITE = ['switch', 'checkout', 'add', 'commit', 'merge', 'rebase', 'restore', 'reset', 'rm', 'mv', 'cherry-pick', 'revert', 'fetch'];
// git fsck reads the whole object store, and writes only with --lost-found, into the clone's own .git. It runs in a
// clone the script made, whose settings are checked below (a clone holds no fsck.* setting, such as a skip list that
// git would read from any file); the plan has a session run it there when the tool run can't (DEFECT_AUDIT.md 4.3).
// A target is checked by the integrity command (section 3.1), which runs it read-only there.
const GIT_CLONE_ONLY = ['fsck'];
// Long options refused everywhere, in any spelling git would accept (it takes any prefix that names one option).
const GIT_REFUSED = ['--exec', '--output', '--ext-diff', '--textconv', '--no-index', '--upload-pack', '--receive-pack', '--template',
  '--pathspec-from-file', '--recurse-submodules', '--file', '--gpg-sign', '--strategy', '--open-files-in-pager'];
const GIT_CONFIG_KEYS = { core: ['repositoryformatversion', 'filemode', 'bare', 'logallrefupdates', 'symlinks', 'ignorecase', 'precomposeunicode'],
  remote: ['url', 'fetch'], branch: ['remote', 'merge', 'rebase'], user: ['name', 'email'] };
const samePath = (a, b) => { const n = (x) => path.resolve(String(x)).replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase(); return n(a) === n(b); };
// What in a clone's .git/config the clone command and branch tracking did not write, or null.
function cloneConfigProblem(dir) {
  if (!isDir(path.join(dir, '.git'))) return 'its .git is not a folder';
  const origin = (fs.readFileSync(path.join(dir, '.git', 'audit-tools-clone'), 'utf8').split(/\r?\n/)[0] || '').trim();
  let text;
  try { text = fs.readFileSync(path.join(dir, '.git', 'config'), 'utf8'); } catch { return 'its .git/config cannot be read'; }
  let section = null;
  for (const raw of text.split(/\r?\n/)) {
    const l = raw.trim();
    if (!l || l.startsWith('#') || l.startsWith(';')) continue;
    let m = l.match(/^\[([A-Za-z][A-Za-z0-9-]*)(?: "((?:[^"\\]|\\.)*)")?\]$/);
    if (m) {
      section = [m[1].toLowerCase(), m[2]];
      const ok = section[0] === 'core' || section[0] === 'user' ? section[1] === undefined : section[0] === 'remote' ? section[1] === 'origin' : section[0] === 'branch' && section[1] !== undefined;
      if (!ok) return `its .git/config has the section ${l}, which the clone command did not write`;
      continue;
    }
    m = l.match(/^([A-Za-z][A-Za-z0-9-]*)\s*=\s*(.*)$/);
    if (!m || !section || l.endsWith('\\')) return `its .git/config has the line "${l.slice(0, 60)}", which the clone command did not write`;
    const key = m[1].toLowerCase();
    if (!GIT_CONFIG_KEYS[section[0]].includes(key)) return `its .git/config sets ${section[0]}.${key}, which the clone command did not write`;
    if (section[0] === 'core' && key === 'bare' && m[2].trim() !== 'false') return 'its .git/config says it is a bare repository';
    if (section[0] === 'remote' && key === 'url') {
      let url = m[2].trim();
      if (/^".*"$/.test(url)) url = url.slice(1, -1);
      url = url.replace(/\\\\/g, '\\');
      if (!origin || !samePath(url, origin)) return 'its origin is no longer the target it was cloned from';
    }
  }
  return null;
}
function gitCmd(args) {
  const [where, sub, ...rest] = args;
  const usage = `Usage: ${CALL} git <clone-path or target> <git command> [arguments]`;
  if (!where || !sub) fail(`give the clone or the target, then the git command\n${usage}`);
  const asPath = path.resolve(where);
  const marked = markState('clone', asPath);
  if (marked === 'old' || marked === 'bad') fail(notClone(asPath, ['clone']));
  const inClone = marked === 'ok';
  let dir = asPath;
  if (inClone) {
    if (clonePlaceProblem(asPath)) fail(`${asPath} is inside the root or a synced folder, where no clone belongs (ground rule 2)`);
    const bad = cloneConfigProblem(asPath);
    if (bad) fail(`${asPath}: ${bad}. Nothing was run; make a fresh clone, or ask the user to run the command themselves`);
  } else {
    const t = target(where);
    if (!t.git) fail(`${t.dir} is not a git repository, nor a clone this script made`);
    dir = t.dir;
  }
  const allowed = inClone ? [...GIT_READ, ...GIT_CLONE_ONLY, ...GIT_WRITE] : GIT_READ;
  if (!allowed.includes(sub)) {
    fail(GIT_WRITE.includes(sub) ? `git ${sub} changes a repository, and ${dir} is a target: this command only reads a target (ground rule 1)`
      : GIT_CLONE_ONLY.includes(sub) ? `git ${sub} runs here only in a clone this script made. A target is checked with ${CALL} integrity ${where}, which runs git fsck on it read-only (section 3.1)`
      : `git ${sub} is not one of this command's git commands (${allowed.join(', ')}). ${/^-/.test(sub) ? 'Options go after the git command. ' : ''}Any other git command is the session's own, which asks the user`);
  }
  // Everything before a lone "--" is an option or a revision; after it, a path. Both are checked.
  const cut = rest.indexOf('--');
  const opts = cut < 0 ? rest : rest.slice(0, cut);
  const no = (why) => fail(`git ${sub}: ${why}. Nothing was run`);
  for (const a of opts) {
    if (!a.startsWith('--') || a === '--') continue;
    const name = a.split('=')[0];
    if (name.length < 3) continue;
    const hit = GIT_REFUSED.find((r) => r.startsWith(name));
    if (hit && !(hit === '--file' && !['commit', 'merge', 'grep'].includes(sub)) && !(hit === '--open-files-in-pager' && sub !== 'grep'))
      no(`the option ${name}${hit === name ? '' : ` (git reads it as ${hit})`} is refused: it can run a program, read or write a file outside the repository, or reach another repository`);
  }
  const shortHas = (letters) => opts.some((a) => /^-[A-Za-z]+$/.test(a) && [...letters].some((c) => a.includes(c)));
  if (sub === 'rebase' && shortHas('xi')) no('-x runs a command and -i opens an editor; neither is run here');
  if (['merge', 'rebase'].includes(sub) && opts.some((a) => /^-s/.test(a))) no('-s names a merge strategy, which is a program; use -X for an option of the default one');
  if (['commit', 'merge', 'rebase', 'cherry-pick', 'revert'].includes(sub) && opts.some((a) => /^-S/.test(a))) no('-S signs with a program outside the repository');
  if (sub === 'commit' && opts.some((a) => /^-t/.test(a))) no('-t names a template file');
  if (['commit', 'merge'].includes(sub) && opts.some((a) => /^-F./.test(a))) no('write -F and the file as two arguments, the file inside the clone');
  // No argument may point outside the repository: git diff reads two outside files as if --no-index were given,
  // and -F puts a file's text in a commit message. The text after -m is a message, never a path.
  const message = (i) => i > 0 && ['commit', 'merge', 'stash'].includes(sub) && ['-m', '--message'].includes(rest[i - 1]) && (cut < 0 || i < cut);
  // git grep: -O opens the matching files in a program, and -f reads the patterns from a file. The pattern itself
  // is text, never a path, so the path rule below leaves it alone: it is the value of each -e, or with no -e the
  // first argument that is not an option, a bracket or an option's number.
  const patterns = new Set();
  if (sub === 'grep') {
    if (opts.some((a) => /^-[A-Za-z0-9]*O/.test(a))) no('-O opens the matching files in a program');
    if (opts.some((a) => /^-[A-Za-z0-9]*f/.test(a))) no('-f reads the patterns from a file; give each pattern with -e');
    opts.forEach((a, i) => { if (a === '-e' && i + 1 < opts.length) patterns.add(i + 1); });
    if (!patterns.size) {
      const numbered = ['-A', '-B', '-C', '-m', '--max-depth', '--max-count', '--threads', '--context', '--after-context', '--before-context'];
      const i = opts.findIndex((a, k) => !a.startsWith('-') && !['(', ')'].includes(a) && !(k > 0 && numbered.includes(opts[k - 1]) && /^\d+$/.test(a)));
      if (i >= 0) patterns.add(i);
    }
  }
  // Git Bash rewrites an argument that starts with a slash into a Windows path, which would then match nothing.
  for (const i of patterns) {
    if (/^[A-Za-z]:/.test(rest[i]) && ['/', path.win32.sep].includes(rest[i][2]))
      no(`the pattern arrived as a path (${rest[i].slice(0, 60)}): the shell rewrites a pattern that starts with a slash. Start it another way, for example [/]api for /api`);
  }
  rest.forEach((a, i) => {
    if (a.startsWith('-') || message(i) || patterns.has(i)) return;
    if (/^([A-Za-z]:|[\\/]|~)/.test(a) || /(^|[\\/])\.\.([\\/]|$)/.test(a))
      no(`the argument ${a.slice(0, 80)} is not a path inside the repository; name files from its top folder (a value that belongs to an option is written with it, as in --grep=… or -S…)`);
  });
  if (sub === 'fetch') {
    const others = rest.filter((a) => !['-q', '--quiet', '-p', '--prune', '--tags', '--no-tags', '-f', '--force'].includes(a));
    if (others.some((a) => a.startsWith('-')) || (others.length && others[0] !== 'origin')) no('only "fetch" and "fetch origin [<refspec>…]" are run here: the clone\'s origin is the target it was cloned from');
  }
  // git tag makes, moves, deletes or signs a tag unless it lists, so here it only lists, in a clone as on a target.
  if (sub === 'tag') {
    const lists = ['--list', '--contains', '--no-contains', '--merged', '--no-merged', '--points-at'];
    const plain = ['--sort', '--format', '--column', '--no-column', '--ignore-case', '--omit-empty', '--color', '--no-color'];
    const listing = !rest.length || opts.some((a) => lists.includes(a.split('=')[0]) || /^-(l|n\d*)$/.test(a));
    const bad = opts.find((a) => a.startsWith('-') && a !== '--' && !/^-(l|i|n\d*)$/.test(a) && ![...lists, ...plain].includes(a.split('=')[0]));
    if (bad) no(`${bad.split('=')[0]} is not run here: tags are only listed`);
    if (!listing && rest.some((a) => !a.startsWith('-'))) no('a tag name goes with -l, --list, --contains, --merged, --no-merged or --points-at; a bare name would make a tag');
  }
  if (sub === 'remote' && !(rest.length === 0 || (rest.length === 1 && rest[0] === '-v') || (rest.length === 2 && rest[0] === 'get-url'))) no('only "remote", "remote -v" and "remote get-url <name>" are run here');
  if (!inClone) {
    if (sub === 'stash' && !['list', 'show'].includes(rest[0])) no('on a target only "stash list" and "stash show" are run');
    if (sub === 'branch') {
      const lists = ['--list', '-l', '--contains', '--no-contains', '--merged', '--no-merged', '--points-at'];
      const listing = opts.some((a) => lists.includes(a.split('=')[0]));
      const writes = ['-d', '-D', '-m', '-M', '-c', '-C', '-f', '-u', '-t', '--delete', '--move', '--copy', '--force', '--set-upstream-to', '--unset-upstream',
        '--edit-description', '--track', '--no-track', '--create-reflog'];
      if (opts.some((a) => writes.includes(a.split('=')[0]) || (/^-[A-Za-z]+$/.test(a) && /[dDmMcCfut]/.test(a) && !/^-(v|vv|a|r|l|q|i)+$/.test(a)))) no('on a target, branches are only listed');
      if (!listing && rest.some((a) => !a.startsWith('-'))) no('on a target, a branch name goes with --list, --contains, --merged, --no-merged or --points-at; a bare name would make a branch');
    }
  }
  // The fixed settings, the repository's own program settings switched off and the cleaned variables come from the
  // one place every git command of the script goes through (host git, above). A command that prints a diff also
  // gets the two options that keep an outside diff program and a text converter out; `stash show` prints one too,
  // and takes them after `show`.
  const quiet = ['--no-ext-diff', '--no-textconv'];
  const words = ['diff', 'log', 'show'].includes(sub) ? [sub, ...quiet, ...rest] : sub === 'grep' ? [sub, '--no-textconv', ...rest]
    : sub === 'stash' && rest[0] === 'show' ? [sub, 'show', ...quiet, ...rest.slice(1)] : [sub, ...rest];
  const r = gitRun(dir, [...(inClone ? [] : ['--no-optional-locks']), ...words], { env: inClone ? {} : { GIT_OPTIONAL_LOCKS: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  if (r.error && r.status === null) console.error(`audit-tools: git could not be started (${r.error.code || r.error.message})`);
  else if (sub === 'grep' && r.status === 1 && !r.stdout && !r.stderr) console.error('audit-tools: git grep found no match (exit 1)');
  else if (r.status !== 0) console.error(`audit-tools: git ${sub} exited ${r.status}`);
  // The run log holds no finding details, so it keeps the git command and its option names, never a message or a path.
  const shown = opts.filter((a) => a.startsWith('-')).map((a) => (a.startsWith('--') ? a.split('=')[0] : a.slice(0, 2))).slice(0, 6).join(' ');
  detail = `${inClone ? 'in the clone' : 'on the target, reading only'}: git ${sub}${shown ? ` ${shown}` : ''}; git exited ${r.status}${sub === 'grep' && r.status === 1 && !r.stdout && !r.stderr ? ' (no match)' : ''}`;
  return r.status === 0 ? 0 : 1;
}

// ---------- help (the command list at the top of this file) ----------
// Agents new to the script ask it for help before anything else, so the list it prints is the header above,
// read from this file: the two cannot drift apart. It reads nothing else and writes nothing, not even a log line.
function help() {
  const lines = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split(/\r?\n/);
  const end = lines.findIndex((l) => l.startsWith('// TOOLS:'));
  console.log(lines.slice(1, end).map((l) => l.replace(/^\/\/ ?/, '')).join('\n').trimEnd());
  return 0;
}

// ---------- dispatch ----------
const COMMANDS = { preflight, session, discover, integrity, facts, lock, clone, 'audit-files': auditFiles, finish, note,
  'test-clone': (args) => tools(args, { testsOnly: true }), 'merge-check': mergeCheck, record: recordCmd,
  serve, 'serve-run': serveRun, 'serve-stop': serveStop, relock, write: writeCmd, git: gitCmd, 'scratch-run': scratchRun };
const argv = process.argv.slice(2);
let code;
// The TOOLS run itself writes only to the folder it is given and needs no root, so a CI job can run it from a copy of
// the plugin. A Claude Code session can't: there it is a step of an audit.
const ciScan = !COMMANDS[argv[0]] && argv.includes('--out') && !process.env.CLAUDECODE;
if (['help', '--help', '-h'].includes(argv[0])) code = help();
else if (!['preflight', 'session'].includes(argv[0]) && !ciScan && startProblem()) {
  console.error(`audit-tools: ${startProblem()}. Nothing was run.\n${howToStart()}`);
  code = 2;
} else if (ASKED && COMMANDS[argv[0]] && !['test-clone', 'serve'].includes(argv[0])) {
  console.error(`audit-tools: ${ASK_CALL} asks the user before each call, and runs only what needs their yes: test-clone --host, and test-clone, serve or a TOOLS run with an --install `
    + `the script does not know. Give ${argv[0]} to ${ROOT_INSTALL ? 'node _audit/tools/audit-tools.mjs' : 'audit-tools'}. Nothing was run.`);
  code = 2;
} else if (COMMANDS[argv[0]]) {
  const t0 = Date.now();
  current.command = argv[0];
  current.target = argv[1] && !argv[1].startsWith('--') && argv[0] !== 'note' ? path.basename(argv[1]) : '-';
  code = COMMANDS[argv[0]](argv.slice(1));
  if (argv[0] !== 'note') log(current.command, current.target, `exit ${code}`, `${Date.now() - t0} ms`, detail);
} else code = tools(argv);
process.exit(code);
