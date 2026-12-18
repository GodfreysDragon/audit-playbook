// Git starts the programs that a repository's own settings name: a filter runs when `git status` reads a file whose
// time changed. A folder that was copied or unpacked brings such settings along, so the script's git commands must
// start none of them.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { clone, git, makeRoot, project, tool } from './helpers.mjs';

// A project whose settings name a filter and an outside diff program. Each leaves a file behind when git starts it.
function rigged() {
  const r = makeRoot();
  const ran = path.join(r.base, 'ran.txt').replace(/\\/g, '/');
  const p = project(r, 'p', { 'a.txt': 'a\n', '.gitattributes': '*.txt filter=mark\n' });
  const leave = (word) => `sh -c 'echo ${word} >> "${ran}"; cat'`;
  git(p, 'config', 'filter.mark.clean', leave('clean'));
  git(p, 'config', 'filter.mark.smudge', leave('smudge'));
  git(p, 'config', 'filter.mark.required', 'true');
  git(p, 'config', 'diff.external', `sh -c 'echo diff >> "${ran}"'`);
  fs.rmSync(ran, { force: true }); // the commit above ran the filter once
  // Same content, a later time: git can tell that nothing changed only by running the file through the filter.
  const touch = () => { const t = new Date(Date.now() + 60000 * (touch.n = (touch.n || 0) + 1)); fs.utimesSync(path.join(p, 'a.txt'), t, t); };
  touch();
  return { r, p, ran, touch };
}

test('the fixture works: plain git starts the filter', () => {
  const { p, ran } = rigged();
  spawnSync('git', ['-C', p, 'status', '--porcelain'], { encoding: 'utf8' });
  assert.ok(fs.existsSync(ran), 'plain git status ran the clean filter');
});

test('integrity, facts and the git command start no program the repository names', () => {
  const { r, p, ran, touch } = rigged();
  const i = tool(r, ['integrity', 'p']);
  assert.equal(i.status, 0, i.out);
  assert.match(i.out, /part 2, git status: ok/);
  assert.match(i.out, /part 2, settings: 3 settings of this repository name a program/);
  assert.match(i.out, /filter\.mark\.clean/);
  touch();
  assert.equal(tool(r, ['facts', 'p']).status, 0);
  touch();
  assert.equal(tool(r, ['git', 'p', 'status']).status, 0);
  fs.writeFileSync(path.join(p, 'a.txt'), 'b\n');
  const d = tool(r, ['git', 'p', 'diff']);
  assert.equal(d.status, 0, d.out);
  assert.match(d.out, /^\+b$/m);
  touch();
  assert.equal(tool(r, ['clone', 'p', '--to', path.join(r.out, 'c')]).status, 0);
  assert.ok(!fs.existsSync(ran), `a program ran: ${fs.existsSync(ran) ? fs.readFileSync(ran, 'utf8') : ''}`);
});

test('a repository without such settings gets no line about them', () => {
  const r = makeRoot();
  project(r, 'p', { 'a.txt': 'a\n' });
  const i = tool(r, ['integrity', 'p']);
  assert.equal(i.status, 0, i.out);
  assert.doesNotMatch(i.out, /part 2, settings/);
});

test('a setting written into a clone later stops the git command and merge-check', () => {
  const r = makeRoot();
  project(r, 'p', { 'a.txt': 'a\n' });
  const c = clone(r, 'p');
  assert.equal(tool(r, ['git', c, 'status']).status, 0);
  fs.appendFileSync(path.join(c, '.git', 'config'), '[merge "x"]\n\tdriver = true\n');
  const g = tool(r, ['git', c, 'status']);
  assert.equal(g.status, 2, g.out);
  assert.match(g.out, /which the clone command did not write/);
  const m = tool(r, ['merge-check', c, '--branch', 'main']);
  assert.equal(m.status, 2, m.out);
  assert.match(m.out, /which the clone command did not write/);
});
