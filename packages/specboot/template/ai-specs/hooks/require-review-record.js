const fs = require('fs');
const { resolveActiveChange, describeResolutionError } = require('./lib/change-context');
const { getLatestReviewTime } = require('./lib/review-findings');

// SubagentStop hook. A /code-review that runs as a forked (background) skill never calls
// ReportFindings, so record-review-findings.js never records it and Gate C later blocks.
// When such a review is about to stop without having recorded anything for the change,
// this hook blocks the stop once and tells the reviewer how to record its findings.
//
// The review is recognised by the `agent-<id>.forked-skill.json` file that Claude Code
// writes next to the subagent transcript (`{ "skillName": "code-review" }`). Any other
// subagent, or a missing file, is ignored. The hook never blocks twice in a row
// (`stop_hook_active`), and never fails the subagent on its own errors.
const REVIEW_SKILL_NAME = 'code-review';

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function isCodeReview(transcriptPath) {
  const forkedSkill = readJson(transcriptPath.replace(/\.jsonl$/, '.forked-skill.json'));
  return Boolean(forkedSkill && forkedSkill.skillName === REVIEW_SKILL_NAME);
}

function readStartTime(transcriptPath) {
  try {
    const firstLine = fs.readFileSync(transcriptPath, 'utf8').split('\n', 1)[0];
    const started = new Date(JSON.parse(firstLine).timestamp);
    return Number.isNaN(started.getTime()) ? null : started;
  } catch {
    return null;
  }
}

function recordingInstructions(changeName) {
  const changeArgument = changeName ? ` --change ${changeName}` : ' --change <name>';
  return [
    'Before you finish, record this review so Gate C can check it (review-findings.md was not updated).',
    'Write the findings you reported, exactly as reported, as a JSON array of',
    '{ "file", "line", "summary", "category"?, "verdict"? } objects (use [] if you found nothing;',
    'a finding without a verdict is recorded as CONFIRMED, so it blocks Gate C until the user resolves it).',
    'Do not add `outcome` and do not invent, drop or soften findings.',
    `Then run: node ai-specs/hooks/record-review.js --file <that-json-file>${changeArgument}`,
    'Afterwards, finish with the same final report as before.',
  ].join('\n');
}

// `options.resolveChange` replaces the change resolution (tests).
function handle(payload, options = {}) {
  const resolveChange = options.resolveChange || resolveActiveChange;
  if (!payload || payload.hook_event_name !== 'SubagentStop' || !payload.agent_transcript_path) {
    return null;
  }
  if (!isCodeReview(payload.agent_transcript_path)) {
    return null;
  }

  const projectRoot = payload.cwd || process.cwd();
  const resolution = resolveChange(projectRoot);
  if (!resolution.name) {
    if (resolution.error === 'no-changes' || resolution.error === 'no-related-change') {
      return null; // Nothing to record against.
    }
    return payload.stop_hook_active
      ? { systemMessage: `Code review was NOT recorded: ${describeResolutionError(resolution)}.` }
      : { decision: 'block', reason: `${recordingInstructions(null)}\nThe change could not be chosen automatically: ${describeResolutionError(resolution)}.` };
  }

  const startedAt = readStartTime(payload.agent_transcript_path);
  const latestReview = getLatestReviewTime(projectRoot, resolution.name);
  // Without a start time an older section cannot be told apart from this review's: ask again.
  if (latestReview && startedAt && latestReview >= startedAt) {
    return null; // Already recorded during this review.
  }

  if (payload.stop_hook_active) {
    return {
      systemMessage: `Code review findings were NOT recorded for "${resolution.name}". Gate C will block until they are recorded with ai-specs/hooks/record-review.js.`,
    };
  }
  return { decision: 'block', reason: recordingInstructions(resolution.name) };
}

if (require.main === module) {
  let input = '';
  process.stdin.on('data', (chunk) => { input += chunk; });
  process.stdin.on('end', () => {
    let output = null;
    try {
      output = handle(JSON.parse(input));
    } catch {
      output = null;
    }
    if (output) {
      console.log(JSON.stringify(output));
    }
    process.exit(0);
  });
}

module.exports = { handle, isCodeReview };
