const { runBuildTest } = require('./lib/run-build-test');
const { resolveActiveChange, describeResolutionError } = require('./lib/change-context');
const { getUnresolvedFromLatestSection } = require('./lib/review-findings');
const { findMissingDocUpdates } = require('./lib/doc-sync');
const { isGitCommitOrPush, readChangeFromCommand } = require('./lib/command-match');

// PreToolUse hook for Bash(git commit *) and Bash(git push *).
// Gate B: blocks if the build, typecheck or tests of any existing project (backend/, mobile/) fail.
// Gate C: blocks if code review was never run, or left unresolved CONFIRMED
// findings, for the active OpenSpec change.
// Gate D: blocks if staged changes touch schema/entities/API/deps without
// staging the corresponding documentation file.
//
// The hook `if` filter is best-effort and also fires for Bash commands Claude Code
// cannot parse, so the command is re-checked here. If the payload cannot be read,
// the gate stays active (fail closed).
const projectRoot = process.cwd();

let input = '';
process.stdin.on('data', (chunk) => { input += chunk; });
process.stdin.on('end', () => {
  let command;
  try {
    command = JSON.parse(input).tool_input.command;
  } catch {
    command = undefined;
  }
  if (typeof command === 'string' && !isGitCommitOrPush(command)) {
    process.exit(0);
  }
  runGates(typeof command === 'string' ? command : '');
});

function runGates(command) {
  const buildResult = runBuildTest(projectRoot);
  if (!buildResult.ok) {
    console.log(JSON.stringify({
      decision: 'block',
      reason: `Gate B failed: build, typecheck or tests are not green. Fix them before committing/pushing.\n\n${buildResult.summary}`,
    }));
    process.exit(0);
  }

  if (process.env.SKIP_GATE_C === '1') {
    console.log(JSON.stringify({
      systemMessage: 'Gate C skipped via SKIP_GATE_C=1. Unresolved code-review findings, if any, were not checked.',
    }));
  } else {
    const resolution = resolveActiveChange(
      projectRoot,
      readChangeFromCommand(command) || process.env.OPENSPEC_CHANGE,
      { requireTouched: true },
    );
    const { name, error } = resolution;
    if (name) {
      const unresolved = getUnresolvedFromLatestSection(projectRoot, name);
      if (unresolved === null) {
        console.log(JSON.stringify({
          decision: 'block',
          reason: `Gate C failed: no /code-review findings recorded for change "${name}". Run /code-review before committing/pushing. If it already ran in the background, record exactly what it reported with: node ai-specs/hooks/record-review.js --change ${name} --file <findings.json> (use [] only for a review that found nothing)`,
        }));
        process.exit(0);
      }
      if (unresolved.length > 0) {
        console.log(JSON.stringify({
          decision: 'block',
          reason: `Gate C failed: unresolved CONFIRMED code-review findings for change "${name}":\n\n${unresolved.join('\n')}\n\nFix them, or explicitly accept the risk and ask to bypass Gate C.`,
        }));
        process.exit(0);
      }
    } else if (error === 'ambiguous' || error === 'unknown-change' || error === 'not-touched') {
      // Fail closed: the change set belongs to a change, but Gate C cannot tell which one.
      console.log(JSON.stringify({
        decision: 'block',
        reason: `Gate C could not be checked: ${describeResolutionError(resolution)}. Prefix the command with OPENSPEC_CHANGE=<change-name> (Bash) or $env:OPENSPEC_CHANGE='<change-name>'; (PowerShell).`,
      }));
      process.exit(0);
    }
    // 'no-changes', 'no-related-change' (the branch touches no active change) or
    // 'openspec-unavailable': nothing to gate against, proceed.
  }

  if (process.env.SKIP_GATE_D === '1') {
    console.log(JSON.stringify({
      systemMessage: 'Gate D skipped via SKIP_GATE_D=1. Documentation sync was not checked.',
    }));
    process.exit(0);
  }

  const missingDocs = findMissingDocUpdates(projectRoot);
  if (missingDocs.length > 0) {
    const details = missingDocs
      .map((m) => `- ${m.label}: staged files touch ${m.matchedFiles.join(', ')} but ${m.requiredDoc} was not staged`)
      .join('\n');
    console.log(JSON.stringify({
      decision: 'block',
      reason: `Gate D failed: documentation out of sync with staged changes.\n\n${details}\n\nUpdate and stage the required documentation (see docs/documentation-standards.md), or set SKIP_GATE_D=1 to bypass explicitly.`,
    }));
    process.exit(0);
  }

  process.exit(0);
}
