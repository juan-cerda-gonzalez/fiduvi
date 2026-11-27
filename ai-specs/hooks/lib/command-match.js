// The hook `if` filter in .claude/settings.json is best-effort: Claude Code runs the
// hook anyway when it cannot determine which commands a Bash input runs (heredocs,
// loops, substitutions). Gates therefore re-check the command themselves.
const GIT_COMMIT_OR_PUSH_PATTERN =
  /(?:^|[\s;&|(`])git(?:\s+-{1,2}[\w-]+(?:\s+[^\s-][^\s]*)?)*\s+(?:commit|push)(?=\s|$|;|&|\|)/;

function isGitCommitOrPush(command) {
  return typeof command === 'string' && GIT_COMMIT_OR_PUSH_PATTERN.test(command);
}

// `OPENSPEC_CHANGE=<name> git ...` (Bash) or `$env:OPENSPEC_CHANGE='<name>'; git ...`
// (PowerShell) picks the change when the branch touches several. Only a prefix at the very
// start of the command counts, so the text of a commit message cannot select a change.
function readChangeFromCommand(command) {
  const match = command.match(/^\s*(?:\$env:)?OPENSPEC_CHANGE\s*=\s*['"]?([\w.-]+)['"]?(?=[\s;])/);
  return match ? match[1] : undefined;
}

module.exports = { isGitCommitOrPush, readChangeFromCommand };
