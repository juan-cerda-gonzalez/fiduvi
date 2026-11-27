const { runBuildTest } = require('./lib/run-build-test');
const { resolveActiveChange, describeResolutionError } = require('./lib/change-context');
const { getUnresolvedFromLatestSection } = require('./lib/review-findings');

// UserPromptSubmit hook. Only acts when the prompt is an /archive invocation.
// Gate B: blocks if the build, typecheck or tests of any existing project (backend/, mobile/) fail.
// Gate C: blocks if code review was never run, or left unresolved CONFIRMED
// findings, for the change being archived.
let input = '';
process.stdin.on('data', (chunk) => { input += chunk; });
process.stdin.on('end', () => {
  let payload;
  try {
    payload = JSON.parse(input);
  } catch {
    process.exit(0);
  }

  const prompt = (payload.prompt || '').trim();
  const match = prompt.match(/^\/archive\s*(\S+)?/);
  if (!match) {
    process.exit(0);
  }

  const projectRoot = process.cwd();
  const buildResult = runBuildTest(projectRoot);
  if (!buildResult.ok) {
    console.log(JSON.stringify({
      decision: 'block',
      reason: `Gate B failed: build, typecheck or tests are not green. Fix them before archiving.\n\n${buildResult.summary}`,
    }));
    process.exit(0);
  }

  if (process.env.SKIP_GATE_C === '1') {
    console.log(JSON.stringify({
      systemMessage: 'Gate C skipped via SKIP_GATE_C=1. Unresolved code-review findings, if any, were not checked.',
    }));
    process.exit(0);
  }

  // Fail closed: without a known change Gate C cannot be checked, so archiving waits.
  const resolution = resolveActiveChange(projectRoot, match[1]);
  const changeName = resolution.name;
  if (!changeName && resolution.error !== 'no-changes') {
    console.log(JSON.stringify({
      decision: 'block',
      reason: `Gate C could not be checked: ${describeResolutionError(resolution)}. Run /archive <change-name> with one of the active changes.`,
    }));
    process.exit(0);
  }

  if (changeName) {
    const unresolved = getUnresolvedFromLatestSection(projectRoot, changeName);
    if (unresolved === null) {
      console.log(JSON.stringify({
        decision: 'block',
        reason: `Gate C failed: no /code-review findings recorded for change "${changeName}". Run /code-review before archiving. If it already ran in the background or found nothing, record it with: echo '[]' | node ai-specs/hooks/record-review.js --change ${changeName}`,
      }));
      process.exit(0);
    }
    if (unresolved.length > 0) {
      console.log(JSON.stringify({
        decision: 'block',
        reason: `Gate C failed: unresolved CONFIRMED code-review findings for change "${changeName}":\n\n${unresolved.join('\n')}\n\nFix them, or explicitly accept the risk and ask to bypass Gate C.`,
      }));
      process.exit(0);
    }
  }

  process.exit(0);
});
