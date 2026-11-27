const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { handle } = require('../../require-review-record');
const { appendReviewSection } = require('../review-findings');

const CHANGE = 'demo-change';
const resolved = () => ({ name: CHANGE, names: [CHANGE], error: null });

// A project folder plus a subagent transcript started at `startedAt`, optionally a forked skill.
function createSubagent({ skillName = 'code-review', startedAt = new Date().toISOString() } = {}) {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'review-stop-'));
  const transcriptPath = path.join(projectRoot, 'agent-abc.jsonl');
  fs.writeFileSync(transcriptPath, `${JSON.stringify({ type: 'user', timestamp: startedAt })}\n`);
  if (skillName) {
    fs.writeFileSync(path.join(projectRoot, 'agent-abc.forked-skill.json'), JSON.stringify({ skillName }));
  }
  return { projectRoot, transcriptPath };
}

function stopPayload({ projectRoot, transcriptPath }, stopHookActive = false) {
  return {
    hook_event_name: 'SubagentStop',
    cwd: projectRoot,
    agent_transcript_path: transcriptPath,
    stop_hook_active: stopHookActive,
  };
}

test('blocks a code review that stops without recording, with recording instructions', () => {
  const subagent = createSubagent();
  const output = handle(stopPayload(subagent), { resolveChange: resolved });
  assert.strictEqual(output.decision, 'block');
  assert.match(output.reason, /record-review\.js --file <that-json-file> --change demo-change/);
  assert.match(output.reason, /Do not add `outcome`/);
});

test('lets a code review stop once it recorded during the review', () => {
  const subagent = createSubagent({ startedAt: new Date(Date.now() - 60000).toISOString() });
  appendReviewSection(subagent.projectRoot, CHANGE, []);
  assert.strictEqual(handle(stopPayload(subagent), { resolveChange: resolved }), null);
});

test('still blocks when the only recorded review is older than this review', () => {
  const subagent = createSubagent({ startedAt: new Date(Date.now() + 60000).toISOString() });
  appendReviewSection(subagent.projectRoot, CHANGE, []);
  assert.strictEqual(handle(stopPayload(subagent), { resolveChange: resolved }).decision, 'block');
});

test('never blocks twice in a row: warns instead', () => {
  const output = handle(stopPayload(createSubagent(), true), { resolveChange: resolved });
  assert.strictEqual(output.decision, undefined);
  assert.match(output.systemMessage, /NOT recorded/);
});

test('ignores subagents that are not a code review', () => {
  assert.strictEqual(handle(stopPayload(createSubagent({ skillName: 'other' })), { resolveChange: resolved }), null);
  assert.strictEqual(handle(stopPayload(createSubagent({ skillName: null })), { resolveChange: resolved }), null);
});

test('ignores other hook events', () => {
  const payload = { ...stopPayload(createSubagent()), hook_event_name: 'Stop' };
  assert.strictEqual(handle(payload, { resolveChange: resolved }), null);
});

test('does not block when no active change relates to the branch', () => {
  const unrelated = () => ({ name: null, names: ['a', 'b'], error: 'no-related-change' });
  assert.strictEqual(handle(stopPayload(createSubagent()), { resolveChange: unrelated }), null);
});

test('blocks with the candidate changes when the change is ambiguous', () => {
  const ambiguous = () => ({ name: null, names: ['a', 'b'], error: 'ambiguous' });
  const output = handle(stopPayload(createSubagent()), { resolveChange: ambiguous });
  assert.strictEqual(output.decision, 'block');
  assert.match(output.reason, /--change <name>/);
  assert.match(output.reason, /a, b/);
});

test('blocks when the review start time cannot be read, even if an older review exists', () => {
  const subagent = createSubagent();
  fs.writeFileSync(subagent.transcriptPath, `${JSON.stringify({ type: 'summary' })}\n`);
  appendReviewSection(subagent.projectRoot, CHANGE, []);
  assert.strictEqual(handle(stopPayload(subagent), { resolveChange: resolved }).decision, 'block');
});
