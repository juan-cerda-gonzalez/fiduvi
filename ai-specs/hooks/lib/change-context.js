const { execFileSync, execSync } = require('child_process');

// Resolves which OpenSpec change is "active" for hooks that need a change
// name but weren't given one explicitly (e.g. a bare `git commit`).
//
// Order:
// 1. An explicit name (argument, or the OPENSPEC_CHANGE environment variable).
// 2. The only active change.
// 3. With several active changes, the only one whose folder the current branch
//    touches (commits since the base branch, staged, unstaged or untracked files).
//
// Returns { name, names, error, source }. `name` is null when the change cannot be
// resolved; `error` is then one of:
// - 'openspec-unavailable': `openspec list --json` failed;
// - 'no-changes': there is no active change;
// - 'unknown-change': the explicit name is not an active change;
// - 'not-touched': with `requireTouched`, the explicit name is not a change the branch touches;
// - 'no-related-change': several active changes and the branch touches none of them;
// - 'ambiguous': the branch touches several active changes (`names` lists them).
const BASE_BRANCH_CANDIDATES = ['main', 'origin/main', 'master', 'origin/master'];
const CHANGE_PATH_PATTERN = /(?:^|\/)openspec\/changes\/([^/]+)\//;

function listActiveChanges(cwd) {
  const raw = execSync('openspec list --json', { encoding: 'utf8', cwd, stdio: ['ignore', 'pipe', 'ignore'] });
  const list = JSON.parse(raw);
  const changes = Array.isArray(list) ? list : (list.changes || []);
  return changes.map((change) => (typeof change === 'string' ? change : change.name || change.id));
}

function runGit(cwd, args) {
  try {
    return execFileSync('git', args, { encoding: 'utf8', cwd, stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
}

function findBaseCommit(cwd) {
  for (const candidate of BASE_BRANCH_CANDIDATES) {
    const base = runGit(cwd, ['merge-base', 'HEAD', candidate]);
    if (base) {
      return base.trim();
    }
  }
  return null;
}

// Paths changed on this branch: committed since the base branch plus the working tree.
function listBranchPaths(cwd) {
  const paths = [];
  const base = findBaseCommit(cwd);
  if (base) {
    const committed = runGit(cwd, ['diff', '--name-only', base, 'HEAD', '--', ':/openspec/changes']);
    if (committed) {
      paths.push(...committed.split('\n'));
    }
  }
  const status = runGit(cwd, ['status', '--porcelain', '--', ':/openspec/changes']);
  if (status) {
    // "XY path" or "XY old -> new" for renames.
    status.split('\n').forEach((line) => {
      line.slice(3).split(' -> ').forEach((statusPath) => paths.push(statusPath.replace(/^"|"$/g, '')));
    });
  }
  return paths.filter(Boolean);
}

function findChangesTouchedOnBranch(cwd, activeNames) {
  const touched = new Set();
  listBranchPaths(cwd).forEach((changedPath) => {
    const match = changedPath.replace(/\\/g, '/').match(CHANGE_PATH_PATTERN);
    if (match && match[1] !== 'archive' && activeNames.includes(match[1])) {
      touched.add(match[1]);
    }
  });
  return Array.from(touched);
}

// Options:
// - `listChanges` replaces the OpenSpec CLI call (tests);
// - `requireTouched`: an explicit name must be one of the changes the branch touches, when it
//   touches any (git gates: a commit cannot be checked against an unrelated, clean change).
function resolveActiveChange(cwd, explicitName = process.env.OPENSPEC_CHANGE, options = {}) {
  const listChanges = options.listChanges || listActiveChanges;
  let names;
  try {
    names = listChanges(cwd);
  } catch {
    // Without the CLI an explicit name cannot be verified, but it is still the user's choice.
    return explicitName
      ? { name: explicitName, names: [], error: null, source: 'explicit-unverified' }
      : { name: null, names: [], error: 'openspec-unavailable', source: null };
  }

  if (explicitName) {
    if (!names.includes(explicitName)) {
      return { name: null, names, error: 'unknown-change', source: null };
    }
    if (options.requireTouched) {
      const touched = findChangesTouchedOnBranch(cwd, names);
      if (touched.length > 0 && !touched.includes(explicitName)) {
        return { name: null, names: touched, error: 'not-touched', source: null };
      }
    }
    return { name: explicitName, names, error: null, source: 'explicit' };
  }
  if (names.length === 0) {
    return { name: null, names, error: 'no-changes', source: null };
  }
  if (names.length === 1) {
    return { name: names[0], names, error: null, source: 'only-active' };
  }

  const touched = findChangesTouchedOnBranch(cwd, names);
  if (touched.length === 1) {
    return { name: touched[0], names, error: null, source: 'branch' };
  }
  return touched.length === 0
    ? { name: null, names, error: 'no-related-change', source: null }
    : { name: null, names: touched, error: 'ambiguous', source: null };
}

// One line for hook messages explaining why no change could be resolved.
function describeResolutionError({ error, names }) {
  switch (error) {
    case 'ambiguous':
      return `this branch touches several active OpenSpec changes (${names.join(', ')})`;
    case 'no-related-change':
      return `there are several active OpenSpec changes (${names.join(', ')}) and this branch touches none of them`;
    case 'unknown-change':
      return `the requested change is not an active OpenSpec change (active: ${names.join(', ') || 'none'})`;
    case 'not-touched':
      return `the requested change is not one this branch touches (touched: ${names.join(', ')})`;
    case 'no-changes':
      return 'there is no active OpenSpec change';
    default:
      return 'the OpenSpec CLI is not available (`openspec list --json` failed)';
  }
}

module.exports = { resolveActiveChange, describeResolutionError, findChangesTouchedOnBranch };
