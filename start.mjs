#!/usr/bin/env node
// Starts an audit from a plugin install (DEFECT_AUDIT.md, Two installs, and section 12.1). Run it in a terminal, in the
// root: the ordinary folder that holds your projects. A start also prints the command to use next time, which stays the
// same when the plugin is updated; this file's own folder does not.
//
//   node start.mjs "<request>"      start an audit, for example: node start.mjs "R-QUICK on my-app"
//   node start.mjs --continue       go back to the last session started in this folder
//   node start.mjs --resume [<id>]  go back to an earlier session: from a list, or by its ID
//   node start.mjs --check          say what this computer still needs for an audit, offer to download the Docker images
//                                   it lacks, and start no session
//   node start.mjs --help           this list
//
//   --read <folder>                 a project outside the root: the session reads it without asking, and the audit's
//                                   script takes it as a target (may repeat; a folder on a network path still asks)
//   --yes                           on the first start in a root, make its records folder without asking
//   --dry-run                       print the command that would start the session, and start nothing
//
// A plugin can't bring tool limits of its own, so this script starts Claude Code with them. audit-settings.json holds
// them. The other flags keep out what that file can't: the settings, connectors, skills, agents, plugins and CLAUDE.md
// files of the folder the session is started in and the projects below it, and the Chrome extension. Rules let the
// session read the plan's files, which lie outside the root, and use a scratch folder where it has none of its own.
// The audit's own script runs only in a session started this way: it looks for AUDIT_PLAYBOOK_ROOT, set here, and for
// AUDIT_PLAYBOOK_LIMITS, which a start hook in that settings file sets to the session's ID, so that another session
// started from this one doesn't pass for it. It runs on the Node.js that runs this script (AUDIT_PLAYBOOK_NODE), which
// may be a copy that only the audit uses (setup/node.sh).

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import tty from 'node:tty';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Windows looks for a program started by its bare name in the working folder before it looks on the path. That folder is
// the root here, so a git.exe or docker.exe lying there would run in place of the real one. This turns that off, for
// this script and for what it starts. Node heeds it from version 22 on, so an older one is refused.
process.env.NoDefaultCurrentDirectoryInExePath = '1';
if (Number(process.versions.node.split('.')[0]) < 22) {
  console.error(`The audit needs Node.js 22 or later, and this is ${process.version}. Type /audit in Claude Code, which can\ndownload one for the audit alone, or install it yourself: https://nodejs.org`);
  process.exit(1);
}

const PLAN = path.dirname(fileURLToPath(import.meta.url));
const WIN = process.platform === 'win32';
const RECORDS = '_audit';
const PLAN_FILE = 'DEFECT_AUDIT.md';
// Claude Code keeps an installed plugin in cache/<marketplace>/<plugin>/<version> below its plugins folder, a new folder
// for each update, and gives it data/<plugin>-<marketplace> for files that outlive one. The start command that stays the
// same is a small file there. It is not put in the root, which may be a synced folder: what runs on this computer before
// the plan's tamper check (section 12.4) should not come from a place that others can write to.
const LASTING = (() => {
  const m = PLAN.match(/^(.+)[\\/]cache[\\/]([^\\/]+)[\\/]([^\\/]+)[\\/][^\\/]+$/);
  return m && fs.existsSync(path.join(m[1], 'installed_plugins.json')) ? path.join(m[1], 'data', `${m[3]}-${m[2]}`.replace(/[^A-Za-z0-9_-]/g, '-'), 'start.mjs') : null;
})();
// The Claude Code version the tool limits were tested with, from the plugin's manifest. An older one may not know a
// setting or a flag that a limit depends on.
const NEEDS = JSON.parse(fs.readFileSync(path.join(PLAN, '.claude-plugin', 'plugin.json'), 'utf8')).engines['claude-code'].match(/\d+\.\d+\.\d+/)[0];
// How tools/tools.json marks a Docker image that is not for one kind of project only.
const EVERY = 'every audit';
// What a Claude Code session leaves in the programs it starts. A session started with these counts as part of that one
// and keeps no transcript, so there would be nothing to go back to with --continue.
const SESSION_MARKS = /^(CLAUDECODE|CLAUDE_(PID|EFFORT|JOB_DIR)|CLAUDE_CODE_(CHILD_|SESSION_|MESSAGING_|STARTER_|ENTRYPOINT|EXECPATH).*)$/;

const say = (s = '') => console.log(s);
const stop = (msg) => { console.error(msg); process.exit(1); };
const run = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8', windowsHide: true });
// Asked this way because process.stdin, once touched, no longer waits for an answer on macOS and Linux (ask, below).
const inTerminal = () => tty.isatty(0) && tty.isatty(1);
// A question with yes or no for an answer. Anything but a yes is a no.
function ask(question) {
  process.stdout.write(`${question} [y/N] `);
  const buf = Buffer.alloc(64);
  for (;;) {
    try { return /^y(es)?$/i.test(buf.toString('utf8', 0, fs.readSync(0, buf)).trim()); } catch (e) {
      if (e.code !== 'EAGAIN') return false;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100); // a terminal that doesn't wait for the answer: look again
    }
  }
}
// The command that starts this script again: `node` where the path holds one that is new enough, else this Node.js by
// its full name.
function again(file) {
  if (Number((run('node', ['--version']).stdout || '').match(/^v(\d+)/)?.[1]) >= 22) return `node "${file}" "<your request>"`;
  return `${WIN ? '& ' : ''}"${process.execPath}" "${file}" "<your request>"${WIN ? '\n(In Git Bash or the Command Prompt, leave out the & at the start.)' : ''}`;
}
const isFile = (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } };
const isDir = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
const PATHS = (process.env.PATH || '').split(path.delimiter).filter((d) => path.isAbsolute(d));
const inside = (dir, p) => { const rel = path.relative(dir, p); return !rel || (!rel.startsWith('..') && !path.isAbsolute(rel)); };
// One name for a folder however it was typed, since Claude's memory of a root, with the plan's reference hashes in it,
// goes by the folder's path. A network drive keeps its letter.
const trueName = (p) => { try { const r = fs.realpathSync.native(p); return r.startsWith('\\\\') ? p : r; } catch { return p; } };

function options(argv) {
  const o = { read: [], request: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const value = argv[i + 1] !== undefined && !argv[i + 1].startsWith('-') ? argv[i + 1] : null;
    if (a === '--read') { if (!value) stop('--read needs a folder'); o.read.push(value); i++; }
    else if (a === '--resume') { o.resume = value || true; if (value) i++; }
    else if (['--continue', '--check', '--yes', '--dry-run', '--help'].includes(a)) o[a.slice(2)] = true;
    else if (a.startsWith('-')) stop(`unknown option ${a}; node start.mjs --help lists them`);
    else o.request.push(a);
  }
  if ((o.resume || o.continue) && o.request.length) stop('--continue and --resume take no request: type it once the session is open');
  return o;
}

function help() {
  const lines = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split(/\r?\n/);
  say(lines.slice(1, lines.findIndex((l) => l.startsWith('// A plugin can\'t'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n').trimEnd());
}

// Why an audit can't start in this folder, or ''.
function rootProblem(root) {
  const start = (where) => `start Claude Code in ${where}, in a terminal, and type /audit <your request>.`;
  if (path.basename(PLAN) === RECORDS) return `The audit is installed in ${PLAN} itself: ${start(path.dirname(PLAN))}`;
  if (isFile(path.join(root, RECORDS, PLAN_FILE))) {
    return `${path.join(root, RECORDS)} holds a copy of the plan. If you installed the audit there yourself, ${start(root)}\n`
      + 'If you did not, someone else put it there: start nothing from that folder, and delete the copy before you run this again.';
  }
  if (path.basename(root) === RECORDS) return `${root} holds an audit's records. Go to the folder above it (cd ..) and run this again.`;
  if (inside(PLAN, root)) return `${root} is the audit's own folder. Go to the folder that holds your projects and run this again.`;
  if (fs.existsSync(path.join(PLAN, '.orphaned_at'))) {
    return 'This is an older version of the plugin, which Claude Code keeps for a while after an update. '
      + (LASTING && isFile(LASTING) ? `Start the current one with:\n  ${again(LASTING)}` : 'Type /audit in Claude Code: it prints the command that starts the current one.');
  }
  const repo = repository(root);
  if (repo) return `${repo} is a git repository. An audit starts in an ordinary folder that holds your projects, so that its records and\n`
    + `reports are never added to a repository. Go to the folder above it (cd ..) and run this again, with the project's\n`
    + 'name in the request, for example "R-QUICK on my-app".';
  return '';
}
// The git repository a folder belongs to. One further up that ignores the records folder (a home folder kept in git,
// for example) can't pick the records up, so it doesn't count.
function repository(root) {
  for (let d = root; ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, '.git'))) {
      // core.fsmonitor can name a program, and these are the settings of a folder that others may be able to write to.
      const ignored = d !== root && run('git', ['-c', 'core.fsmonitor=false', '-C', root, 'check-ignore', '-q', `${RECORDS}/AUDIT_LEDGER.md`]).status === 0;
      return ignored ? null : d;
    }
    if (d === path.dirname(d)) return null;
  }
}

// Claude Code's program, started without a shell: cmd.exe, which would run npm's claude.cmd, can read part of a
// request as a command.
function findClaude() {
  const home = os.homedir();
  const dirs = [...PATHS, path.join(home, '.local', 'bin'), path.join(home, '.claude', 'local')];
  const names = WIN ? ['claude.exe', path.join('node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe')] : ['claude'];
  for (const d of dirs) for (const n of names) if (isFile(path.join(d, n))) return path.join(d, n);
  return null;
}

// Git Bash, which the audit's commands run in on Windows. Claude Code looks for it beside the first git on the path, and
// misses it where that git is not the one in Git's cmd folder, as in a Git Bash window; so it is told where it is.
function gitBash() {
  if (process.env.CLAUDE_CODE_GIT_BASH_PATH) return process.env.CLAUDE_CODE_GIT_BASH_PATH;
  for (const d of PATHS.filter((x) => isFile(path.join(x, 'git.exe')))) {
    for (const up of ['..', '../..']) if (isFile(path.resolve(d, up, 'bin', 'bash.exe'))) return path.resolve(d, up, 'bin', 'bash.exe');
  }
  return null;
}

// Why this computer's Claude Code can't run an audit, or ''.
function claudeProblem(claude) {
  if (!claude) return 'Claude Code was not found. To install it: https://code.claude.com/docs/en/setup';
  const have = (run(claude, ['--version']).stdout || '').match(/\d+\.\d+\.\d+/)?.[0];
  if (!have) return `Claude Code did not say which version it is (${claude} --version).`;
  return have.localeCompare(NEEDS, 'en', { numeric: true }) < 0 ? `Claude Code ${have} is too old: the audit's tool limits need ${NEEDS} or later. To update it: claude update` : '';
}

function gitProblem() {
  if (run('git', ['--version']).status === 0 && (!WIN || gitBash())) return '';
  return WIN ? 'Git for Windows was not found. It also brings the Bash that the audit\'s commands run in: https://git-scm.com/downloads/win' : 'Git was not found: https://git-scm.com/downloads';
}

// What an audit's scans need and this computer lacks: Docker itself, or its sight of the folders the audit works in
// ('' when neither is lacking), and images. A session can start without them, and asks the user about it later.
function scanNeeds() {
  const { stdout: pre, stderr } = run(process.execPath, [path.join(PLAN, 'tools', 'audit-tools.mjs'), 'preflight']);
  if (!/^(PASS|FAIL)/m.test(pre)) stop(`The audit's own script failed, so nothing was checked or started. Its message:\n${stderr.trim()}`);
  const not = pre.match(/^docker: not (running|found)/m)?.[1];
  if (not) return { images: [], docker: not === 'running' ? 'Docker is installed but not running. Start Docker Desktop, or the Docker service on Linux. Its images are checked once it runs.'
    : 'Docker was not found. Its images are checked once it runs. To get it: https://docs.docker.com/get-docker/' };
  const images = [...pre.matchAll(/^image \S+: (\S+) MISSING(?: \(for (.+?), about ([\d.]+) GB\))?; (?:it is built here, by hand: (.+)|.*)$/gm)]
    .map(([, name, use = 'some projects', gb = 0, build]) => ({ name, use, gb: Number(gb), build, about: `(for ${use}${gb ? `, about ${gb} GB` : ''})` }));
  // Looked at only once an image is there.
  const hidden = [...pre.matchAll(/^folder (.+): NOT SEEN by Docker, (.+)$/gm)];
  return { docker: hidden.length ? `Docker can't see ${hidden.map((m) => m[1]).join(' and ')}, where the audit keeps its working files. To change that: ${hidden[0][2].replace(/^.*?; /, '')}` : '', images };
}
// Asks once about the images it is given, which are all for the same use, and downloads them on a yes. Returns the ones
// still missing.
function download(images) {
  if (!images.length || !inTerminal()) return images;
  const gb = images.reduce((sum, i) => sum + i.gb, 0);
  const what = images.length === 1 ? images[0].name : `the ${images.length} images`;
  if (!ask(`Download ${what} for ${images[0].use} now${gb ? ` (about ${gb.toFixed(1)} GB of disk)` : ''}?`)) return images;
  const left = images.filter((i) => spawnSync('docker', ['pull', i.name], { stdio: ['ignore', 'inherit', 'inherit'] }).status !== 0);
  say(left.length ? `Not downloaded: ${left.map((i) => i.name).join(', ')}` : 'Downloaded.');
  return left;
}

// The records folder: the ledger, the run lock, the logs and the reports that belong to no single project. It is the
// root's own, outside the plugin's folder, which an update replaces.
function makeRecords(root, yes) {
  const dir = path.join(root, RECORDS);
  if (!isDir(dir)) {
    if (!yes) {
      const folders = fs.readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith('.'));
      const repos = folders.filter((e) => fs.existsSync(path.join(root, e.name, '.git'))).length;
      say(`First audit here. ${root} holds ${folders.length} folder(s), ${repos} of them git repositories.`);
      if (!ask(`Use it as your projects folder? The audit keeps its own records there, in a new folder named ${RECORDS}.`)) stop('Nothing was made or started.');
    }
    fs.mkdirSync(dir);
  }
  const ledger = path.join(dir, 'AUDIT_LEDGER.md');
  if (!isFile(ledger)) { fs.copyFileSync(path.join(PLAN, 'setup', 'AUDIT_LEDGER.start.md'), ledger); say(`Made an empty ledger: ${ledger}`); }
}

// The start command that stays the same after an update (LASTING, above). A copy of the plugin run from a folder of its
// own needs none.
function makeLasting() {
  if (!LASTING) return;
  const text = fs.readFileSync(path.join(PLAN, 'setup', 'start-shortcut.mjs'));
  if (isFile(LASTING) && fs.readFileSync(LASTING).equals(text)) return;
  fs.mkdirSync(path.dirname(LASTING), { recursive: true });
  fs.writeFileSync(LASTING, text);
  say(`Next time, start with: ${again(LASTING)}`);
}

// Where a session keeps its scratch files when Claude Code gives it no scratchpad, as with
// CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC set. It is laid out like a scratchpad, in the same temp folder: this part is
// the root's, and `audit-tools session` names the session's own folder in it.
const scratchOf = (root) => path.join(trueName(path.resolve(process.env.CLAUDE_CODE_TMPDIR || (WIN ? os.tmpdir() : '/tmp'))),
  WIN ? 'claude' : `claude-${process.getuid()}`, `audit-${crypto.createHash('sha256').update(root).digest('hex').slice(0, 12)}`);

// Read(//c/path/**) for C:\path, Read(//home/me/path/**) elsewhere. A character that means something else in a rule, such
// as a bracket or a comma, is written as ?, which stands for any one character. Edit(…) covers every tool that writes.
const rule = (tool, dir) => {
  const p = WIN ? dir.replace(/\\/g, '/').replace(/^([A-Za-z]):/, (m, d) => `/${d.toLowerCase()}`) : dir;
  return `${tool}(/${p.replace(/\/+$/, '').replace(/[^\p{L}\p{M}\p{N} ._/-]/gu, (c) => '?'.repeat(c.length))}/**)`;
};
// The script by its full path. audit-settings.json allows it by its short name, which the /audit skill asks for, but now
// and then Claude calls it by its path all the same. Claude Code would then ask, and offer to allow every node command
// from then on. A path with a character that may mean something else in a rule gets none.
const scriptRules = () => {
  const own = path.join(PLAN, 'tools', 'audit-tools.mjs');
  const p = WIN ? own.replace(/\\/g, '/') : own;
  if (/[^\p{L}\p{M}\p{N} ._/:-]/u.test(p)) return [];
  const forms = WIN ? [p, p.replace(/^([A-Za-z]):/, (m, d) => `/${d.toLowerCase()}`)] : [p];
  return [...(WIN ? [`"${own}"`] : []), ...forms.flatMap((f) => [`"${f}"`, ...(f.includes(' ') ? [] : [f])])].map((f) => `Bash(node ${f} *)`);
};

// On Linux and macOS Claude Code leaves Grep and Glob out and has the model search through the shell, where a pattern with
// braces and a comma, as in {2,4}, asks first. Naming the tools brings both back. Allow rules for them would too, but with
// those a search anywhere on the computer runs unasked. This is the list in DEFECT_AUDIT.md 12.1, without PowerShell.
const TOOLS = ['Agent', 'AskUserQuestion', 'Bash', 'Edit', 'EndConversation', 'EnterPlanMode', 'EnterWorktree', 'ExitPlanMode',
  'ExitWorktree', 'Glob', 'Grep', 'Monitor', 'NotebookEdit', 'PushNotification', 'Read', 'ReportFindings', 'TaskStop',
  'ToolSearch', 'WebFetch', 'WebSearch', 'Workflow', 'Write'];

// Reading a folder through a link takes a rule for the path as typed and one for where it leads.
const readRules = (dirs) => [...new Set(dirs.map((d) => path.resolve(d)).flatMap((d) => [d, trueName(d)]).map((d) => rule('Read', d)))];

function main() {
  const o = options(process.argv.slice(2));
  if (o.help) return help();
  const claude = findClaude();
  if (o.check) {
    const { docker, images } = scanNeeds();
    const need = [claudeProblem(claude), gitProblem(), docker, ...images.map((i) => `${i.build || `docker pull ${i.name}`}  ${i.about}`)].filter(Boolean);
    if (need.length) say(`This computer still needs:\n${need.map((x) => `  ${x}`).join('\n')}`);
    // One question for the images every audit needs, and one for each of the others, which not everyone does.
    const pulls = images.filter((i) => !i.build);
    const groups = [pulls.filter((i) => i.use === EVERY), ...pulls.filter((i) => i.use !== EVERY).map((i) => [i])];
    const got = groups.reduce((n, group) => n + group.length - download(group).length, 0);
    if (got === need.length) say('This computer has everything an audit needs.');
    process.exit(got === need.length ? 0 : 1);
  }
  const root = trueName(process.cwd());
  const bad = rootProblem(root);
  if (bad) stop(bad);
  for (const d of o.read) if (!isDir(d)) stop(`--read ${d} is not a folder`);
  if (!claude) stop(claudeProblem(claude));

  const args = o.resume ? ['--resume', ...(o.resume === true ? [] : [o.resume])] : o.continue ? ['--continue'] : [`/audit-playbook:audit ${o.request.join(' ')}`.trim()];
  args.push('--settings', path.join(PLAN, 'audit-settings.json'), '--setting-sources', 'user', '--strict-mcp-config', '--no-chrome', '--plugin-dir', PLAN);
  if (!WIN) args.push('--tools', TOOLS.join(','));
  const scratch = scratchOf(root);
  args.push('--allowedTools', ...scriptRules(), ...readRules([PLAN, ...o.read, scratch]), rule('Edit', scratch)); // the plan files lie outside the root
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !SESSION_MARKS.test(k) && !k.startsWith('AUDIT_PLAYBOOK_')));
  // The start hook puts this folder on the Bash tool's path. Claude Code does that too, but not after a shell that takes
  // more than ten seconds to start, as on a busy computer.
  const bin = path.join(PLAN, 'bin').replace(/^([A-Za-z]):(?=\\)/, (_, d) => `/${d.toLowerCase()}`);
  const added = { AUDIT_PLAYBOOK_ROOT: root, AUDIT_PLAYBOOK_PLAN: PLAN, AUDIT_PLAYBOOK_BIN: WIN ? bin.replace(/\\/g, '/') : bin, AUDIT_PLAYBOOK_NODE: process.execPath, AUDIT_PLAYBOOK_SCRATCH: scratch,
    // The script takes a target only under the root or in one of these folders (audit-tools.mjs, READ_DIRS).
    ...(o.read.length ? { AUDIT_PLAYBOOK_READ: o.read.map((d) => path.resolve(d)).join(path.delimiter) } : {}), ...(WIN && gitBash() ? { CLAUDE_CODE_GIT_BASH_PATH: gitBash() } : {}) };
  Object.assign(env, added);
  if (o['dry-run']) {
    say(`In ${root}, with these variables:`);
    for (const [k, v] of Object.entries(added)) say(`  ${k}=${v}`);
    say('the command and its arguments, one a line:');
    for (const a of [claude, ...args]) say(`  ${a}`);
    return;
  }

  if (!inTerminal()) stop('Run this in a terminal window of your own: an audit asks you questions as it goes.');
  const lacks = claudeProblem(claude) || gitProblem();
  if (lacks) stop(lacks);
  makeRecords(root, o.yes);
  makeLasting();
  let { docker, images } = scanNeeds();
  // An image that only some projects need is not offered at each start: the audit asks about it when it needs it.
  const always = images.filter((i) => i.use === EVERY && !i.build);
  if (docker) say(docker);
  if (always.length) say(`This computer lacks Docker images that an audit needs:\n${always.map((i) => `  ${i.name}  ${i.about}`).join('\n')}`);
  const left = docker ? always : download(always);
  if (left.length < always.length && (docker = scanNeeds().docker)) say(docker);
  if (docker || left.length) say('The audit starts all the same, and asks about this before its scans.');
  process.on('SIGINT', () => {}); // Ctrl+C is for the session
  const child = spawn(claude, args, { cwd: root, env, stdio: 'inherit' });
  child.on('error', (e) => stop(`Claude Code could not be started: ${e.message}`));
  child.on('exit', (code) => process.exit(code ?? 1));
}
main();
