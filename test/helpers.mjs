// What the tests share. Each test works in a root of its own in the temp folder, laid out as a root install: the
// script and its settings in <root>/_audit/tools, projects beside it, and clones in a folder outside the root. No test
// starts a container or uses the network, so they run anywhere Node.js and git are: node --test test/
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOOLS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'tools');
export const SESSION = 'test-session-0001';

// Each test file runs in a process of its own, so its roots are removed when that process ends (AUDIT_TEST_KEEP=1
// keeps them, to look at a failure).
const made = [];
process.on('exit', () => {
  if (process.env.AUDIT_TEST_KEEP !== '1') for (const d of made) fs.rmSync(d, { recursive: true, force: true, maxRetries: 3 });
});

export function makeRoot() {
  const base = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'audit-test-')));
  made.push(base);
  const root = path.join(base, 'root'), out = path.join(base, 'out');
  fs.mkdirSync(path.join(root, '_audit', 'tools'), { recursive: true });
  fs.mkdirSync(out);
  for (const f of ['audit-tools.mjs', 'audit-ask.mjs', 'tools.json']) fs.copyFileSync(path.join(TOOLS, f), path.join(root, '_audit', 'tools', f));
  return { base, root, out };
}

// One call of the script (or, with ask, of its asking entry), as a person at a terminal would make it: the variables
// of a Claude Code session, of the audit's launcher and of git are taken out, and a test adds the ones it is about.
export function tool(r, args, { ask = false, env = {} } = {}) {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CLAUDECODE$|CLAUDE_CODE_|AUDIT_PLAYBOOK_|GIT_|AI_AGENT$)/i.test(k)));
  const p = spawnSync(process.execPath, [path.join(r.root, '_audit', 'tools', ask ? 'audit-ask.mjs' : 'audit-tools.mjs'), ...args],
    { cwd: r.root, encoding: 'utf8', env: { ...clean, ...env } });
  return { status: p.status, out: p.stdout + p.stderr };
}

export function git(dir, ...args) {
  const p = spawnSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'core.autocrlf=false', '-c', 'commit.gpgsign=false', ...args], { encoding: 'utf8' });
  assert.equal(p.status, 0, `git ${args.join(' ')}: ${p.stdout}${p.stderr}`);
  return p.stdout;
}

// A project under the root with the given files, committed (git: false leaves it a plain folder).
export function project(r, name, files, { git: asRepo = true } = {}) {
  const dir = path.join(r.root, name);
  for (const [f, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.writeFileSync(path.join(dir, f), text);
  }
  if (asRepo) { fs.mkdirSync(dir, { recursive: true }); git(dir, 'init', '-q'); git(dir, 'add', '-A'); git(dir, 'commit', '-q', '--allow-empty', '-m', 'first'); }
  return dir;
}

// The script's own clone of a project, outside the root.
export function clone(r, name, as = `${name}-clone`) {
  const dest = path.join(r.out, as);
  const c = tool(r, ['clone', name, '--to', dest]);
  assert.equal(c.status, 0, c.out);
  return dest;
}
