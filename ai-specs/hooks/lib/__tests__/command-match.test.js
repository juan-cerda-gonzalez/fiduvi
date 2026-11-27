const test = require('node:test');
const assert = require('node:assert');
const { isGitCommitOrPush, readChangeFromCommand } = require('../command-match');

test('reads the change from a Bash or PowerShell prefix at the start of the command', () => {
  assert.strictEqual(readChangeFromCommand('OPENSPEC_CHANGE=alpha git commit -m "x"'), 'alpha');
  assert.strictEqual(readChangeFromCommand("$env:OPENSPEC_CHANGE='beta'; git push"), 'beta');
});

test('ignores OPENSPEC_CHANGE inside a commit message', () => {
  assert.strictEqual(readChangeFromCommand('git commit -m "docs: explain OPENSPEC_CHANGE=foo usage"'), undefined);
  assert.strictEqual(readChangeFromCommand('git commit -m "x" && echo OPENSPEC_CHANGE=foo'), undefined);
});

test('matches commits made with PowerShell here-strings', () => {
  assert.strictEqual(isGitCommitOrPush("git commit -m @'\nmessage\n'@"), true);
});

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
