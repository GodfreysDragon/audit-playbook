#!/usr/bin/env node
// Starts an audit from a plugin install (DEFECT_AUDIT.md, Two installs, and section 12.1). Run it in a terminal, in the
// root: the ordinary folder that holds your projects. A start also prints the command to use next time, which stays the
// same when the plugin is updated; this file's own folder does not.
//
//   node start.mjs "<request>"      start an audit, for example: node start.mjs "R-QUICK on my-app"
//   node start.mjs --continue       go back to the last session started in this folder
//   node start.mjs --resume [<id>]  go back to an earlier session: from a list, or by its ID
//   node start.mjs --check          say what this computer still needs for an audit, and start nothing
//   node start.mjs --help           this list
//
//   --read <folder>                 let the session read a project outside the root without asking (may repeat; a
//                                   folder on a network path still asks)
//   --yes                           on the first start in a root, make its records folder without asking
//   --dry-run                       print the command that would start the session, and start nothing
//
// A plugin can't bring tool limits of its own, so this script starts Claude Code with them. audit-settings.json holds
// them. The other flags keep out what that file can't: the settings, connectors, skills, agents, plugins and CLAUDE.md
// files of the folder the session is started in and the projects below it, and the Chrome extension. One rule lets the
// session read the plan's files, which lie outside the root. The audit's own script runs only in a session started this
// way: it looks for AUDIT_PLAYBOOK_ROOT, set here, and for AUDIT_PLAYBOOK_LIMITS, which a start hook in that settings
// file sets to the session's ID, so that another session started from this one doesn't pass for it.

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
  console.error(`The audit needs Node.js 22 or later, and this is ${process.version}: https://nodejs.org`);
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
// What a Claude Code session leaves in the programs it starts. A session started with these counts as part of that one
// and keeps no transcript, so there would be nothing to go back to with --continue.
const SESSION_MARKS = /^(CLAUDECODE|CLAUDE_(PID|EFFORT|JOB_DIR)|CLAUDE_CODE_(CHILD_|SESSION_|MESSAGING_|STARTER_|ENTRYPOINT|EXECPATH).*)$/;

const say = (s = '') => console.log(s);
const stop = (msg) => { console.error(msg); process.exit(1); };
const run = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8', windowsHide: true });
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
      + (LASTING && isFile(LASTING) ? `Start the current one with:\n  node "${LASTING}" "<your request>"` : 'Type /audit in Claude Code: it prints the command that starts the current one.');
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

// What the scans need and this computer lacks, each with the way to get it. Nothing is downloaded or built here, and a
// session can start without it.
function missing() {
  const out = [];
  const pre = run(process.execPath, [path.join(PLAN, 'tools', 'audit-tools.mjs'), 'preflight']).stdout;
  if (/^docker: not running/m.test(pre)) return ['Docker, installed and running (Docker Desktop on Windows and macOS). Its images are checked once it runs'];
  for (const m of pre.matchAll(/^image \S+: (\S+) MISSING(?:; it is built here, by hand: (.+))?$/gm)) out.push(m[2] || `docker pull ${m[1]}`);
  return out;
}

// The records folder: the ledger, the run lock, the logs and the reports that belong to no single project. It is the
// root's own, outside the plugin's folder, which an update replaces.
function makeRecords(root, yes) {
  const dir = path.join(root, RECORDS);
  if (!isDir(dir)) {
    if (!yes) {
      const folders = fs.readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith('.'));
      const repos = folders.filter((e) => fs.existsSync(path.join(root, e.name, '.git'))).length;
      process.stdout.write(`First audit here. ${root} holds ${folders.length} folder(s), ${repos} of them git repositories.\n`
        + `Use it as your projects folder? The audit keeps its own records there, in a new folder named ${RECORDS}. [y/N] `);
      const buf = Buffer.alloc(64);
      let n = 0;
      try { n = fs.readSync(0, buf); } catch { /* no answer is a no */ }
      if (!/^y(es)?$/i.test(buf.toString('utf8', 0, n).trim())) stop('Nothing was made or started.');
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
  say(`Next time, start with: node "${LASTING}" "<your request>"`);
}

// Read(//c/path/**) for C:\path, Read(//home/me/path/**) elsewhere. A character that means something else in a rule, such
// as a bracket or a comma, is written as ?, which stands for any one character.
const readRule = (dir) => {
  const p = WIN ? dir.replace(/\\/g, '/').replace(/^([A-Za-z]):/, (m, d) => `/${d.toLowerCase()}`) : dir;
  return `Read(/${p.replace(/\/+$/, '').replace(/[^\p{L}\p{M}\p{N} ._/-]/gu, (c) => '?'.repeat(c.length))}/**)`;
};
// Reading a folder through a link takes a rule for the path as typed and one for where it leads.
const readRules = (dirs) => [...new Set(dirs.map((d) => path.resolve(d)).flatMap((d) => [d, trueName(d)]).map(readRule))];

function main() {
  const o = options(process.argv.slice(2));
  if (o.help) return help();
  const claude = findClaude();
  if (o.check) {
    const need = [claudeProblem(claude), gitProblem(), ...missing()].filter(Boolean);
    say(need.length ? `This computer still needs:\n${need.map((x) => `  ${x}`).join('\n')}` : 'This computer has everything an audit needs.');
    process.exit(need.length ? 1 : 0);
  }
  const root = trueName(process.cwd());
  const bad = rootProblem(root);
  if (bad) stop(bad);
  for (const d of o.read) if (!isDir(d)) stop(`--read ${d} is not a folder`);
  if (!claude) stop(claudeProblem(claude));

  const args = o.resume ? ['--resume', ...(o.resume === true ? [] : [o.resume])] : o.continue ? ['--continue'] : [`/audit-playbook:audit ${o.request.join(' ')}`.trim()];
  args.push('--settings', path.join(PLAN, 'audit-settings.json'), '--setting-sources', 'user', '--strict-mcp-config', '--no-chrome', '--plugin-dir', PLAN);
  args.push('--allowedTools', ...readRules([PLAN, ...o.read])); // the plan files lie outside the root
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !SESSION_MARKS.test(k) && !k.startsWith('AUDIT_PLAYBOOK_')));
  const added = { AUDIT_PLAYBOOK_ROOT: root, AUDIT_PLAYBOOK_PLAN: PLAN, ...(WIN && gitBash() ? { CLAUDE_CODE_GIT_BASH_PATH: gitBash() } : {}) };
  Object.assign(env, added);
  if (o['dry-run']) {
    say(`In ${root}, with these variables:`);
    for (const [k, v] of Object.entries(added)) say(`  ${k}=${v}`);
    say('the command and its arguments, one a line:');
    for (const a of [claude, ...args]) say(`  ${a}`);
    return;
  }

  // Asked this way because process.stdin, once touched, no longer waits for an answer on macOS and Linux (makeRecords).
  if (!tty.isatty(0) || !tty.isatty(1)) stop('Run this in a terminal window of your own: an audit asks you questions as it goes.');
  const lacks = claudeProblem(claude) || gitProblem();
  if (lacks) stop(lacks);
  const need = missing();
  if (need.length) say(`An audit will need these before it runs its scans:\n${need.map((x) => `  ${x}`).join('\n')}`);
  makeRecords(root, o.yes);
  makeLasting();
  process.on('SIGINT', () => {}); // Ctrl+C is for the session
  const child = spawn(claude, args, { cwd: root, env, stdio: 'inherit' });
  child.on('error', (e) => stop(`Claude Code could not be started: ${e.message}`));
  child.on('exit', (code) => process.exit(code ?? 1));
}
main();
