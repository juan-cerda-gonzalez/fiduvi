// The hook `if` filter in .claude/settings.json is best-effort: Claude Code runs the
// hook anyway when it cannot determine which commands a Bash input runs (heredocs,
// loops, substitutions). Gates therefore re-check the command themselves.
const GIT_COMMIT_OR_PUSH_PATTERN =
  /(?:^|[\s;&|(`])git(?:\s+-{1,2}[\w-]+(?:\s+[^\s-][^\s]*)?)*\s+(?:commit|push)(?=\s|$|;|&|\|)/;

function isGitCommitOrPush(command) {
  return typeof command === 'string' && GIT_COMMIT_OR_PUSH_PATTERN.test(command);
}

module.exports = { isGitCommitOrPush };
