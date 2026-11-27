const test = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { getUnresolvedFromLatestSection, findingsFilePath } = require('../review-findings');

const RECORD_REVIEW_PATH = path.resolve(__dirname, '..', '..', 'record-review.js');
const RESOLVE_REVIEW_PATH = path.resolve(__dirname, '..', '..', 'resolve-review.js');

function runRecorder(findingsJson, changeName = 'demo-change', scriptPath = RECORD_REVIEW_PATH) {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'record-review-'));
  const result = spawnSync('node', [scriptPath, '--change', changeName], {
    cwd: projectRoot,
    input: findingsJson,
    encoding: 'utf8',
  });
  return { projectRoot, result, changeName };
}

test('records a review with no findings so Gate C can pass', () => {
  const { projectRoot, result, changeName } = runRecorder('[]');
  assert.strictEqual(result.status, 0);
  const content = fs.readFileSync(findingsFilePath(projectRoot, changeName), 'utf8');
  assert.match(content, /_No findings reported\._/);
  assert.deepStrictEqual(getUnresolvedFromLatestSection(projectRoot, changeName), []);
});

test('records CONFIRMED findings as unresolved', () => {
  const findings = [{ file: 'a.js', line: 3, summary: 'Bug', verdict: 'CONFIRMED' }];
  const { projectRoot, result, changeName } = runRecorder(JSON.stringify(findings));
  assert.strictEqual(result.status, 0);
  const unresolved = getUnresolvedFromLatestSection(projectRoot, changeName);
  assert.strictEqual(unresolved.length, 1);
  assert.match(unresolved[0], /Bug \(a\.js:3\)/);
});

test('records findings without a verdict as CONFIRMED so they block Gate C', () => {
  const { projectRoot, result, changeName } = runRecorder(JSON.stringify([{ file: 'a.js', summary: 'Bug' }]));
  assert.strictEqual(result.status, 0);
  assert.strictEqual(getUnresolvedFromLatestSection(projectRoot, changeName).length, 1);
});

test('an empty record-review run cannot clear findings recorded before it', () => {
  const first = runRecorder(JSON.stringify([{ file: 'a.js', summary: 'Bug', verdict: 'CONFIRMED' }]));
  const second = spawnSync('node', [RECORD_REVIEW_PATH, '--change', first.changeName], {
    cwd: first.projectRoot,
    input: '[]',
    encoding: 'utf8',
  });
  assert.strictEqual(second.status, 0);
  assert.strictEqual(getUnresolvedFromLatestSection(first.projectRoot, first.changeName).length, 1);
});

test('rejects findings with an outcome: resolving Gate C needs resolve-review.js', () => {
  const findings = [{ file: 'b.js', summary: 'Style', verdict: 'CONFIRMED', outcome: 'fixed' }];
  const { projectRoot, result, changeName } = runRecorder(JSON.stringify(findings));
  assert.notStrictEqual(result.status, 0);
  assert.match(result.stderr, /resolve-review\.js/);
  assert.strictEqual(fs.existsSync(findingsFilePath(projectRoot, changeName)), false);
});

test('resolve-review.js records outcomes and keeps only unresolved CONFIRMED findings blocking', () => {
  const findings = [
    { file: 'a.js', line: 3, summary: 'Bug', verdict: 'CONFIRMED' },
    { file: 'b.js', summary: 'Style', verdict: 'CONFIRMED', outcome: 'fixed' },
  ];
  const { projectRoot, result, changeName } = runRecorder(JSON.stringify(findings), 'demo-change', RESOLVE_REVIEW_PATH);
  assert.strictEqual(result.status, 0);
  const unresolved = getUnresolvedFromLatestSection(projectRoot, changeName);
  assert.strictEqual(unresolved.length, 1);
  assert.match(unresolved[0], /Bug \(a\.js:3\)/);
});

test('reads the findings from --file', () => {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'record-review-'));
  const findingsPath = path.join(projectRoot, 'findings.json');
  fs.writeFileSync(findingsPath, JSON.stringify([{ file: 'a.js', summary: 'Note', verdict: 'CONFIRMED' }]));
  const result = spawnSync('node', [RECORD_REVIEW_PATH, '--change', 'demo-change', '--file', findingsPath], {
    cwd: projectRoot,
    encoding: 'utf8',
  });
  assert.strictEqual(result.status, 0);
  assert.strictEqual(getUnresolvedFromLatestSection(projectRoot, 'demo-change').length, 1);
});

test('accepts an object with a findings array', () => {
  const { projectRoot, result, changeName } = runRecorder(
    JSON.stringify({ findings: [{ file: 'a.js', summary: 'Note', verdict: 'CONFIRMED' }] }),
  );
  assert.strictEqual(result.status, 0);
  assert.strictEqual(getUnresolvedFromLatestSection(projectRoot, changeName).length, 1);
});

test('accepts input that starts with a UTF-8 BOM (Windows PowerShell pipes)', () => {
  const { projectRoot, result, changeName } = runRecorder('﻿[]');
  assert.strictEqual(result.status, 0);
  assert.deepStrictEqual(getUnresolvedFromLatestSection(projectRoot, changeName), []);
});

test('rejects invalid input without creating a record', () => {
  const { projectRoot, result, changeName } = runRecorder('not json');
  assert.notStrictEqual(result.status, 0);
  assert.match(result.stderr, /findings/i);
  assert.strictEqual(fs.existsSync(findingsFilePath(projectRoot, changeName)), false);
});

test('rejects a --change that is not a plain change name (no path traversal)', () => {
  for (const changeName of ['../../mobile', 'a/b', '..', '.hidden']) {
    const { projectRoot, result } = runRecorder('[]', changeName);
    assert.notStrictEqual(result.status, 0, changeName);
    assert.match(result.stderr, /change name/);
    assert.strictEqual(fs.existsSync(path.join(projectRoot, 'openspec')), false);
  }
});
