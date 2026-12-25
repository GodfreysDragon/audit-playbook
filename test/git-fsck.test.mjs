// When the tool run can't, the plan has the session check its clone with git fsck by hand (DEFECT_AUDIT.md 4.3),
// through the script's git command, which a session runs unasked. It runs there in a clone the script made; a target
// is checked by integrity (section 3.1), which runs git fsck on it read-only.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { clone, git, makeRoot, project, tool } from './helpers.mjs';

test('git fsck runs in a clone the script made, and fails when an object is missing', () => {
  const r = makeRoot();
  project(r, 'p', { 'a.txt': 'a\n' });
  const c = clone(r, 'p');
  const ok = tool(r, ['git', c, 'fsck', '--full']);
  assert.equal(ok.status, 0, ok.out);
  // Take the file's object away: git fsck must say so, and the call must fail with it.
  const blob = git(c, 'rev-parse', 'HEAD:a.txt').trim();
  const loose = path.join(c, '.git', 'objects', blob.slice(0, 2), blob.slice(2));
  assert.ok(fs.existsSync(loose), 'the clone keeps the object as a loose file');
  fs.chmodSync(loose, 0o666);
  fs.rmSync(loose);
  const bad = tool(r, ['git', c, 'fsck', '--full']);
  assert.notEqual(bad.status, 0, bad.out);
  assert.match(bad.out, new RegExp(`missing blob ${blob}`), bad.out);
});

test('on a target, git fsck is refused and the refusal names integrity', () => {
  const r = makeRoot();
  project(r, 'p', { 'a.txt': 'a\n' });
  const t = tool(r, ['git', 'p', 'fsck', '--full']);
  assert.equal(t.status, 2, t.out);
  assert.match(t.out, /integrity p/, t.out);
  assert.ok(!fs.existsSync(path.join(r.root, 'p', '.git', 'lost-found')), 'nothing was written into the target');
});
