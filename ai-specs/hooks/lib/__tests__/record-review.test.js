const test = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { getUnresolvedFromLatestSection, findingsFilePath } = require('../review-findings');

const RECORD_REVIEW_PATH = path.resolve(__dirname, '..', '..', 'record-review.js');

function runRecorder(findingsJson, changeName = 'demo-change') {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'record-review-'));
  const result = spawnSync('node', [RECORD_REVIEW_PATH, '--change', changeName], {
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

test('records findings and keeps CONFIRMED ones without outcome unresolved', () => {
  const findings = [
    { file: 'a.js', line: 3, summary: 'Bug', verdict: 'CONFIRMED' },
    { file: 'b.js', summary: 'Style', verdict: 'CONFIRMED', outcome: 'fixed' },
  ];
  const { projectRoot, result, changeName } = runRecorder(JSON.stringify(findings));
  assert.strictEqual(result.status, 0);
  const unresolved = getUnresolvedFromLatestSection(projectRoot, changeName);
  assert.strictEqual(unresolved.length, 1);
  assert.match(unresolved[0], /Bug \(a\.js:3\)/);
});

test('accepts an object with a findings array', () => {
  const { projectRoot, result, changeName } = runRecorder(
    JSON.stringify({ findings: [{ file: 'a.js', summary: 'Note' }] }),
  );
  assert.strictEqual(result.status, 0);
  assert.deepStrictEqual(getUnresolvedFromLatestSection(projectRoot, changeName), []);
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
