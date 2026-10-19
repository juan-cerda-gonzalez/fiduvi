const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { runBuildTest } = require('../run-build-test');

function createProject(scripts) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-'));
  fs.mkdirSync(path.join(root, 'mobile'));
  fs.writeFileSync(
    path.join(root, 'mobile', 'package.json'),
    JSON.stringify({ name: 'mobile', version: '1.0.0', scripts }),
  );
  return root;
}

test('passes when every required script exists and succeeds', () => {
  const root = createProject({ typecheck: 'node -e "0"', test: 'node -e "0"' });
  assert.deepStrictEqual(runBuildTest(root), { ok: true });
});

test('reports the missing script by name instead of a misleading npm error', () => {
  const root = createProject({ test: 'node -e "0"' });
  const result = runBuildTest(root);
  assert.strictEqual(result.ok, false);
  assert.strictEqual(
    result.summary,
    '[mobile/] package.json is missing the required script "typecheck".',
  );
});

test('reports a malformed package.json instead of throwing', () => {
  const root = createProject({});
  fs.writeFileSync(path.join(root, 'mobile', 'package.json'), '{ not valid json');
  const result = runBuildTest(root);
  assert.strictEqual(result.ok, false);
  assert.match(result.summary, /^\[mobile\/\] package\.json could not be read:/);
});

test('fails with the command output when a script fails', () => {
  const root = createProject({ typecheck: 'node -e "process.exit(1)"', test: 'node -e "0"' });
  const result = runBuildTest(root);
  assert.strictEqual(result.ok, false);
  assert.match(result.summary, /^\[mobile\/\]/);
});
