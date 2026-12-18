// How the script finds a project's install and test steps. `test-clone --host --check` lists what the steps would
// start, and runs nothing of the project's.
import assert from 'node:assert/strict';
import test from 'node:test';
import { clone, makeRoot, project, tool } from './helpers.mjs';

function check(files) {
  const r = makeRoot();
  project(r, 'p', files);
  return tool(r, ['test-clone', clone(r, 'p'), '--host', '--check']).out;
}

test('a Python project that has only requirements.txt and tests is found', () => {
  const out = check({ 'requirements.txt': 'six\n', 'tests/test_a.py': 'def test_a():\n    pass\n' });
  // On Windows the Python steps are written for a POSIX shell, so --host names them as skipped.
  assert.match(out, /^python(3?:| (install|test): would be skipped)/m, out);
});

test('requirements.txt without tests beside it is not taken for a Python project', () => {
  const out = check({ 'requirements.txt': 'mkdocs\n', 'index.md': '# docs\n' });
  assert.doesNotMatch(out, /^python/m, out);
  assert.match(out, /no test step would run/, out);
});

test("npm init's placeholder test script is not a test suite", () => {
  const out = check({ 'package.json': '{"scripts":{"test":"echo \\"Error: no test specified\\" && exit 1"}}' });
  assert.match(out, /no test step would run/, out);
});

test('a real npm test script is a test suite', () => {
  const out = check({ 'package.json': '{"scripts":{"test":"node --test"}}' });
  assert.doesNotMatch(out, /no test step would run/, out);
});

test('a manifest under a folder whose name has a letter outside ASCII is found', () => {
  const out = check({ 'é/package.json': '{"scripts":{"test":"node -e 0"}}' });
  assert.match(out, /^npm:/m, out);
});
