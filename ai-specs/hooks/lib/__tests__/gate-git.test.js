const test = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const GATE_GIT_PATH = path.resolve(__dirname, '..', '..', 'gate-git.js');

function runGate(command) {
  const emptyProject = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-git-'));
  return spawnSync('node', [GATE_GIT_PATH], {
    cwd: emptyProject,
    input: JSON.stringify({ tool_name: 'Bash', tool_input: { command } }),
    encoding: 'utf8',
  });
}

test('ignores Bash commands that are not git commit or git push', () => {
  const result = runGate('for s in a b; do diff -r x/$s y/$s; done');
  assert.strictEqual(result.status, 0);
  assert.strictEqual(result.stdout.trim(), '');
});

test('still gates git commit', () => {
  const result = runGate('git commit -m "feat: add pet"');
  assert.strictEqual(result.status, 0);
  assert.strictEqual(JSON.parse(result.stdout).decision, 'block');
});

test('still gates git push inside a compound command', () => {
  const result = runGate('npm test && git push origin main');
  assert.strictEqual(JSON.parse(result.stdout).decision, 'block');
});
