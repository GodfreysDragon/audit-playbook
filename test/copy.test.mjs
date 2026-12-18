// A relative link must stay relative in the copies the script makes, or it leads back into the target.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { clone, makeRoot, project, tool } from './helpers.mjs';

test('the copy of a folder that is no git repository keeps a relative link relative', { skip: process.platform === 'win32' && 'making a link needs a right that Windows gives few users' }, () => {
  const r = makeRoot();
  const p = project(r, 'p', { 'real.txt': 'x' }, { git: false });
  fs.symlinkSync('real.txt', path.join(p, 'link.txt'));
  assert.equal(fs.readlinkSync(path.join(clone(r, 'p'), 'link.txt')), 'real.txt');
});

test("a project's own entry named .audit-scratch that is a link is refused, and no copy is kept", { skip: process.platform === 'win32' && 'making a link needs a right that Windows gives few users' }, () => {
  const r = makeRoot();
  const p = project(r, 'p', { 'a.txt': 'x' }, { git: false });
  fs.symlinkSync(r.base, path.join(p, '.audit-scratch'));
  const dest = path.join(r.out, 'c');
  const c = tool(r, ['clone', 'p', '--to', dest]);
  assert.equal(c.status, 1, c.out);
  assert.match(c.out, /not a plain folder/);
  assert.ok(!fs.existsSync(dest));
});

test("a project's own file under the copy mark's name does not stand for the mark", () => {
  const r = makeRoot();
  project(r, 'p', { 'a.txt': 'x', '.audit-tools-copy': 'somewhere\n2026-01-01 00:00 +0000\n' }, { git: false });
  const dest = clone(r, 'p');
  assert.equal(fs.readFileSync(path.join(dest, '.audit-tools-copy'), 'utf8').trim().split('\n').length, 3, 'the script wrote its own mark');
});
