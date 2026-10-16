const test = require('node:test');
const assert = require('node:assert');
const { isGitCommitOrPush } = require('../command-match');

test('matches plain git commit and git push', () => {
  assert.strictEqual(isGitCommitOrPush('git commit -m "feat: add pet"'), true);
  assert.strictEqual(isGitCommitOrPush('git push origin main'), true);
});

test('matches inside compound commands', () => {
  assert.strictEqual(isGitCommitOrPush('npm test && git commit -m "x"'), true);
  assert.strictEqual(isGitCommitOrPush('cd mobile; git push'), true);
});

test('matches git with global options before the subcommand', () => {
  assert.strictEqual(isGitCommitOrPush('git -C mobile commit -m "x"'), true);
  assert.strictEqual(isGitCommitOrPush('git --no-pager push'), true);
});

test('does not match other git subcommands', () => {
  assert.strictEqual(isGitCommitOrPush('git status --short'), false);
  assert.strictEqual(isGitCommitOrPush('git diff --stat'), false);
  assert.strictEqual(isGitCommitOrPush('git log --oneline'), false);
});

test('does not match commands that only contain similar words', () => {
  assert.strictEqual(isGitCommitOrPush('mkdir -p ai-specs/hooks/lib/__tests__'), false);
  assert.strictEqual(isGitCommitOrPush('for s in a b; do diff -r x/$s y/$s; done'), false);
  assert.strictEqual(isGitCommitOrPush('cat > file.js <<EOF\nconst commits = 1;\nEOF'), false);
  assert.strictEqual(isGitCommitOrPush('digit commit'), false);
});

test('returns false for empty or non-string input', () => {
  assert.strictEqual(isGitCommitOrPush(''), false);
  assert.strictEqual(isGitCommitOrPush(undefined), false);
});
