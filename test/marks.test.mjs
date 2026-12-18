// A folder counts as a clone, a copy or tool output of the script only by a mark the script itself wrote for that
// folder. A file that merely has a mark's name, as a project could bring along, must get nothing run or deleted.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { clone, makeRoot, project, SESSION, tool } from './helpers.mjs';

const finish = (r, ...remove) => tool(r, ['finish', 'p', '--docs', 'docs', '--session', SESSION, ...remove.flatMap((d) => ['--remove', d])]);

test('a real clone is tested, and deleted by finish', () => {
  const r = makeRoot();
  project(r, 'p', { 'package.json': '{"scripts":{"test":"node -e 0"}}' });
  const c = clone(r, 'p');
  assert.match(tool(r, ['test-clone', c, '--host', '--check']).out, /^npm:/m);
  const f = finish(r, c);
  assert.match(f.out, /removed: /, f.out);
  assert.ok(!fs.existsSync(c));
});

test('a folder that only carries a mark file is neither run nor deleted', () => {
  const r = makeRoot();
  project(r, 'p', { 'a.txt': 'a\n' });
  const real = clone(r, 'p');
  const realMark = fs.readFileSync(path.join(real, '.git', 'audit-tools-clone'), 'utf8');
  for (const [name, mark] of [['old-form', 'somewhere\n2026-01-01 00:00 +0000\n'], ['made-up', 'somewhere\n2026-01-01 00:00 +0000\n' + '0'.repeat(64) + '\n'], ['copied', realMark]]) {
    const d = path.join(r.out, name);
    fs.mkdirSync(d);
    fs.writeFileSync(path.join(d, 'keep.txt'), 'the user\'s file');
    fs.writeFileSync(path.join(d, '.audit-tools-copy'), mark);
    const t = tool(r, ['test-clone', d, '--host', '--check']);
    assert.equal(t.status, 2, `${name}: ${t.out}`);
    assert.match(t.out, /older version|did not write for this folder/, name);
    const f = finish(r, d);
    assert.match(f.out, /REFUSED/, `${name}: ${f.out}`);
    assert.ok(fs.existsSync(path.join(d, 'keep.txt')), `${name}: the folder is still there`);
  }
});

test('a clone that was moved no longer counts, and a folder with tool output file names is not deleted', () => {
  const r = makeRoot();
  project(r, 'p', { 'a.txt': 'a\n' });
  const c = clone(r, 'p');
  const moved = path.join(r.out, 'moved');
  fs.renameSync(c, moved);
  assert.equal(tool(r, ['git', moved, 'status']).status, 2);
  const looks = path.join(r.out, 'looks-like-output');
  fs.mkdirSync(looks);
  for (const f of ['run.json', 'findings.yaml', 'keep.txt']) fs.writeFileSync(path.join(looks, f), '{}');
  assert.match(finish(r, looks).out, /REFUSED/);
  assert.ok(fs.existsSync(path.join(looks, 'keep.txt')));
});

test('nothing inside the root is deleted, whatever it carries', () => {
  const r = makeRoot();
  project(r, 'p', { 'a.txt': 'a\n' });
  const c = clone(r, 'p');
  const inRoot = path.join(r.root, 'other');
  fs.mkdirSync(inRoot);
  fs.copyFileSync(path.join(c, '.git', 'audit-tools-clone'), path.join(inRoot, '.audit-tools-copy'));
  const f = finish(r, inRoot);
  assert.match(f.out, /REFUSED: .* is inside the root/, f.out);
  assert.ok(fs.existsSync(inRoot));
});

test('a file of the session\'s own scratchpad is deleted without a mark', () => {
  const r = makeRoot();
  project(r, 'p', { 'a.txt': 'a\n' });
  const pad = path.join(r.base, SESSION, 'scratchpad');
  fs.mkdirSync(path.join(pad, 'work'), { recursive: true });
  const f = finish(r, path.join(pad, 'work'));
  assert.match(f.out, /removed: /, f.out);
  const other = path.join(r.base, 'another-session', 'scratchpad', 'work');
  fs.mkdirSync(other, { recursive: true });
  assert.match(finish(r, other).out, /REFUSED/);
});
