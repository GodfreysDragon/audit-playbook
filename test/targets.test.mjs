// What the script takes as a target, and where a draft may come from. With any path allowed, a session could copy
// any folder of the computer into its scratchpad, or any file into a folder it reads unasked.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { makeRoot, project, SESSION, tool } from './helpers.mjs';

test('a folder outside the root is a target only when the audit was started with it', () => {
  const r = makeRoot();
  const outside = path.join(r.base, 'elsewhere');
  fs.mkdirSync(outside);
  fs.writeFileSync(path.join(outside, 'a.txt'), 'a');
  for (const args of [['integrity', outside], ['facts', outside], ['clone', outside, '--to', path.join(r.out, 'c')], ['git', outside, 'status']]) {
    const t = tool(r, args);
    assert.equal(t.status, 2, `${args[0]}: ${t.out}`);
    assert.match(t.out, /neither under the root/, args[0]);
  }
  assert.ok(!fs.existsSync(path.join(r.out, 'c')));
  const env = { AUDIT_PLAYBOOK_READ: [path.join(r.base, 'not-there'), outside].join(path.delimiter) };
  assert.equal(tool(r, ['integrity', outside], { env }).status, 0);
  assert.equal(tool(r, ['clone', outside, '--to', path.join(r.out, 'c')], { env }).status, 0);
  assert.equal(tool(r, ['integrity', path.dirname(outside)], { env }).status, 2, 'the folder above it is not named');
});

test('the audit\'s own folders are never targets', () => {
  const r = makeRoot();
  for (const name of ['_audit', '.', '_audit/tools']) assert.equal(tool(r, ['integrity', name]).status, 2, name);
});

test('write takes a draft from a scratchpad and from nowhere else', () => {
  const r = makeRoot();
  project(r, 'p', { 'a.txt': 'a\n' });
  assert.equal(tool(r, ['lock', 'p', '--docs', 'docs', '--run', 't', '--session', SESSION]).status, 0);
  const write = (from) => tool(r, ['write', 'p', '--docs', 'docs', '--session', SESSION, '--as', 'PROFILE.md', '--from', from]);
  const loose = path.join(r.out, 'draft.md');
  fs.writeFileSync(loose, '# profile\n');
  const no = write(loose);
  assert.equal(no.status, 2, no.out);
  assert.match(no.out, /scratchpad/);
  assert.equal(write(path.join(r.root, 'p', 'a.txt')).status, 2, 'a file of the project is no draft');
  const pad = path.join(r.base, SESSION, 'scratchpad');
  fs.mkdirSync(pad, { recursive: true });
  fs.writeFileSync(path.join(pad, 'draft.md'), '# profile\n');
  const yes = write(path.join(pad, 'draft.md'));
  assert.equal(yes.status, 0, yes.out);
  assert.equal(fs.readFileSync(path.join(r.root, 'p', 'docs', 'audit', 'PROFILE.md'), 'utf8'), '# profile\n');
});

test('in a session, the scanners run only on a clone the script made, and write only outside the root', () => {
  const r = makeRoot();
  const p = project(r, 'p', { 'a.txt': 'a\n' });
  const env = { CLAUDECODE: '1' };
  const onTarget = tool(r, [p, '--out', path.join(r.out, 'o')], { env });
  assert.equal(onTarget.status, 2, onTarget.out);
  assert.match(onTarget.out, /not a clone this script made/);
  const c = path.join(r.out, 'c');
  assert.equal(tool(r, ['clone', 'p', '--to', c]).status, 0);
  const intoRoot = tool(r, [c, '--out', path.join(r.root, 'p', 'out')], { env });
  assert.equal(intoRoot.status, 2, intoRoot.out);
  assert.match(intoRoot.out, /inside the root/);
  const full = path.join(r.out, 'full');
  fs.mkdirSync(full);
  fs.writeFileSync(path.join(full, 'keep.txt'), 'x');
  const intoFull = tool(r, [c, '--out', full], { env });
  assert.equal(intoFull.status, 2, intoFull.out);
  assert.match(intoFull.out, /give --out a new folder/);
});
