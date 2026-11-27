const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { resolveActiveChange, describeResolutionError } = require('../change-context');

const ACTIVE = ['alpha', 'beta', 'gamma'];
const listActive = () => ACTIVE;

function git(cwd, ...args) {
  execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'ignore'] });
}

function writeChangeFile(repo, changeName, fileName = 'tasks.md') {
  const folder = path.join(repo, 'openspec', 'changes', changeName);
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, fileName), `# ${changeName}\n`);
}

// A repository on `main` with the three changes committed, then switched to a feature branch.
function createRepository() {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'change-context-'));
  git(repo, 'init', '-q', '-b', 'main');
  git(repo, 'config', 'user.email', 'test@example.com');
  git(repo, 'config', 'user.name', 'Test');
  git(repo, 'config', 'commit.gpgsign', 'false');
  ACTIVE.forEach((name) => writeChangeFile(repo, name));
  git(repo, 'add', '.');
  git(repo, 'commit', '-q', '-m', 'base');
  git(repo, 'checkout', '-q', '-b', 'feature/x');
  return repo;
}

const resolve = (repo, explicit) => resolveActiveChange(repo, explicit, { listChanges: listActive });

test('uses an explicit active change', () => {
  const result = resolve(createRepository(), 'beta');
  assert.deepStrictEqual([result.name, result.source], ['beta', 'explicit']);
});

test('rejects an explicit change that is not active', () => {
  const result = resolve(createRepository(), 'delta');
  assert.deepStrictEqual([result.name, result.error], [null, 'unknown-change']);
});

test('with requireTouched, rejects an explicit change the branch does not touch', () => {
  const repo = createRepository();
  writeChangeFile(repo, 'alpha', 'design.md');
  const result = resolveActiveChange(repo, 'beta', { listChanges: listActive, requireTouched: true });
  assert.deepStrictEqual([result.name, result.error, result.names], [null, 'not-touched', ['alpha']]);
});

test('with requireTouched, accepts an explicit change the branch touches', () => {
  const repo = createRepository();
  writeChangeFile(repo, 'alpha', 'design.md');
  writeChangeFile(repo, 'beta', 'design.md');
  const result = resolveActiveChange(repo, 'beta', { listChanges: listActive, requireTouched: true });
  assert.strictEqual(result.name, 'beta');
});

test('uses an explicit name as given when the OpenSpec CLI is unavailable', () => {
  const result = resolveActiveChange(os.tmpdir(), 'beta', {
    listChanges: () => {
      throw new Error('openspec not found');
    },
  });
  assert.deepStrictEqual([result.name, result.source], ['beta', 'explicit-unverified']);
});

test('uses the only active change', () => {
  const result = resolveActiveChange(os.tmpdir(), undefined, { listChanges: () => ['solo'] });
  assert.deepStrictEqual([result.name, result.source], ['solo', 'only-active']);
});

test('reports no change when OpenSpec lists none', () => {
  const result = resolveActiveChange(os.tmpdir(), undefined, { listChanges: () => [] });
  assert.strictEqual(result.error, 'no-changes');
});

test('reports the OpenSpec CLI as unavailable when listing fails', () => {
  const result = resolveActiveChange(os.tmpdir(), undefined, {
    listChanges: () => {
      throw new Error('openspec not found');
    },
  });
  assert.strictEqual(result.error, 'openspec-unavailable');
});

test('picks the only change with uncommitted edits on the branch', () => {
  const repo = createRepository();
  fs.appendFileSync(path.join(repo, 'openspec', 'changes', 'beta', 'tasks.md'), '- [x] done\n');
  const result = resolve(repo);
  assert.deepStrictEqual([result.name, result.source], ['beta', 'branch']);
});

test('picks the only change with untracked files on the branch', () => {
  const repo = createRepository();
  writeChangeFile(repo, 'gamma', 'design.md');
  assert.strictEqual(resolve(repo).name, 'gamma');
});

test('picks the only change committed on the branch since main', () => {
  const repo = createRepository();
  writeChangeFile(repo, 'alpha', 'design.md');
  git(repo, 'add', '.');
  git(repo, 'commit', '-q', '-m', 'alpha design');
  assert.strictEqual(resolve(repo).name, 'alpha');
});

test('ignores archived changes', () => {
  const repo = createRepository();
  writeChangeFile(repo, 'beta', 'design.md');
  writeChangeFile(repo, path.join('archive', '2026-01-01-alpha'));
  assert.strictEqual(resolve(repo).name, 'beta');
});

test('reports ambiguity when the branch touches several active changes', () => {
  const repo = createRepository();
  writeChangeFile(repo, 'alpha', 'design.md');
  writeChangeFile(repo, 'beta', 'design.md');
  const result = resolve(repo);
  assert.strictEqual(result.error, 'ambiguous');
  assert.deepStrictEqual(result.names.sort(), ['alpha', 'beta']);
  assert.match(describeResolutionError(result), /alpha, beta/);
});

test('reports no related change when the branch touches none of the active changes', () => {
  const repo = createRepository();
  fs.writeFileSync(path.join(repo, 'README.md'), 'docs only\n');
  const result = resolve(repo);
  assert.strictEqual(result.error, 'no-related-change');
});
