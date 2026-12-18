// The two things that reach past the sandbox run only through the asking entry, audit-ask.mjs, which no permission
// rule allows: a project's own commands on this computer, and an install command the script does not know.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { clone, makeRoot, project, tool } from './helpers.mjs';

function withClone() {
  const r = makeRoot();
  const ran = path.join(r.base, 'ran.txt');
  // Built here, so that no file of this repository holds a text of a token's shape.
  const token = ['gh', 'p_', 'a1B2c3D4e5F6'.repeat(3)].join('');
  project(r, 'p', { 'mark.js': `require('fs').writeFileSync(${JSON.stringify(ran)}, 'x'); console.log('token ${token} at https://user:secret@example.invalid/x');\n` });
  return { r, ran, token, c: clone(r, 'p') };
}

test('a test run on this computer is refused by the plain entry and runs through the asking one', () => {
  const { r, ran, token, c } = withClone();
  const plain = tool(r, ['test-clone', c, '--host', '--test', 'node mark.js']);
  assert.equal(plain.status, 2, plain.out);
  assert.match(plain.out, /audit-ask/);
  assert.ok(!fs.existsSync(ran), 'nothing of the project ran');
  const detected = tool(r, ['test-clone', c, '--host']);
  assert.equal(detected.status, 2, detected.out);
  const asked = tool(r, ['test-clone', c, '--host', '--test', 'node mark.js'], { ask: true });
  assert.equal(asked.status, 0, asked.out);
  assert.ok(fs.existsSync(ran), 'the test ran');
  assert.match(asked.out, /PASS: 1 test step passed/);
  // What the test printed is shown with the token and the password taken out.
  assert.ok(!asked.out.includes(token) && !asked.out.includes('user:secret'), asked.out);
  assert.match(asked.out, /token <token removed> at https:\/\/<removed>@example\.invalid/);
});

test('--host --check runs nothing of the project and needs no asking', () => {
  const { r, ran, c } = withClone();
  const t = tool(r, ['test-clone', c, '--host', '--check', '--test', 'node mark.js']);
  assert.match(t.out, /nothing of the project's was run/, t.out);
  assert.ok(!fs.existsSync(ran));
  assert.equal(tool(r, ['test-clone', c, '--host', '--check'], { ask: true }).status, 2, 'the asking entry runs only what needs asking');
});

test('the asking entry runs nothing that needs no asking', () => {
  const { r, c } = withClone();
  for (const args of [['preflight'], ['integrity', 'p'], ['git', c, 'status'], ['finish', 'p', '--docs', 'docs', '--session', 'test-session-0001', '--remove', c]]) {
    const t = tool(r, args, { ask: true });
    assert.equal(t.status, 2, `${args[0]}: ${t.out}`);
    assert.match(t.out, /Nothing was run/, args[0]);
  }
  assert.ok(fs.existsSync(c));
});

const KNOWN = ['npm ci', 'npm install', 'npm install --no-save supertest@7 @types/node', 'npm ci && npm install fast-check', 'composer install',
  'composer require --dev phpunit/phpunit:^11', 'python -m venv .audit-venv && .audit-venv/bin/pip install -r requirements.txt pytest==8.3', 'pip install -e .',
  'python3 -m pip install hypothesis'];
const UNKNOWN = ['npm ci; curl http://example.invalid', 'npm install $(cat /etc/passwd)', 'npm install https://example.invalid/x.tgz', 'npm install user/repo',
  'npm ci --registry=http://example.invalid', 'pip install --index-url http://example.invalid six', 'npm install x | sh', 'FOO=1 npm ci', 'npm ci && sh -c id',
  'pip install -r ../x.txt', 'npm run build', 'npm install "a b"', 'npm ci x', 'composer require', 'curl http://example.invalid', 'npm install `id`', 'npm install x > /tmp/y'];

test('an install the script knows runs unasked; any other is refused by the plain entry', () => {
  const { r, c } = withClone();
  // Each side refuses before anything is started: the asking entry a command that needs no asking, the plain one a
  // command that does.
  for (const cmd of KNOWN) {
    const t = tool(r, ['test-clone', c, '--install', cmd, '--test', 'true'], { ask: true });
    assert.match(t.out, /nothing in this call needs the user's yes/, `${cmd}: ${t.out}`);
  }
  for (const cmd of UNKNOWN) {
    const t = tool(r, ['test-clone', c, '--install', cmd, '--test', 'true']);
    assert.equal(t.status, 2, `${cmd}: ${t.out}`);
    assert.match(t.out, /not one of the installs the script knows/, cmd);
  }
});

test('help names both entries', () => {
  const r = makeRoot();
  const h = tool(r, ['help']);
  assert.equal(h.status, 0);
  assert.match(h.out, /audit-ask\.mjs test-clone/);
});
