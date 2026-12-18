// `lock` on a target whose .git is a file: a linked work tree keeps its git folder in the main one.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { git, makeRoot, project, SESSION, tool } from './helpers.mjs';

test('lock works on a linked work tree, and the lock goes again with finish', () => {
  const r = makeRoot();
  const main = project(r, 'main', { 'a.txt': 'a\n' });
  git(main, 'worktree', 'add', '-q', path.join(r.root, 'linked'), '-b', 'w');
  const l = tool(r, ['lock', 'linked', '--docs', 'docs', '--run', 't', '--session', SESSION]);
  assert.equal(l.status, 0, l.out);
  assert.match(l.out, /exclude entry added/);
  assert.ok(fs.existsSync(path.join(r.root, 'linked', 'docs', 'audit', 'AUDIT_RUN.lock')));
  assert.equal(git(path.join(r.root, 'linked'), 'status', '--porcelain').trim(), '', 'the audit folder is ignored');
  const f = tool(r, ['finish', 'linked', '--docs', 'docs', '--session', SESSION]);
  assert.match(f.out, /lock removed/, f.out);
});
