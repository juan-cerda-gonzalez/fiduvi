const fs = require('fs');
const { resolveActiveChange, describeResolutionError } = require('./change-context');
const { appendReviewSection } = require('./review-findings');

// Shared CLI behind record-review.js and resolve-review.js.
//
// Input: a JSON array of findings, or { "findings": [...] }, from stdin or `--file <path>`.
// `--change <name>` picks the OpenSpec change; otherwise it is resolved like the hooks do.
//
// record-review.js records findings exactly as a review reported them and rejects `outcome`.
// Its sections are additive (see review-findings.js): they can add blocking findings but never
// clear earlier ones, so it is safe to allow without a prompt. Marking findings as fixed/skipped
// resolves Gate C, so that goes through resolve-review.js (`allowOutcomes`), which is never
// allow-listed.
const CHANGE_NAME_PATTERN = /^[A-Za-z0-9][\w-]*(?:\.[\w-]+)*$/;

function readArgument(argv, flag) {
  const index = argv.indexOf(flag);
  return index === -1 ? undefined : argv[index + 1];
}

function runRecordCli({ commandName, allowOutcomes, argv = process.argv, projectRoot = process.cwd() }) {
  const fail = (message) => {
    process.stderr.write(`${commandName}: ${message}\n`);
    process.exit(1);
  };

  const record = (input) => {
    let parsed;
    try {
      // Windows PowerShell prepends a UTF-8 BOM when piping text to a native command.
      parsed = JSON.parse(input.replace(/^﻿/, ''));
    } catch {
      fail('input must be a JSON array of findings or { "findings": [...] }.');
    }

    const findings = Array.isArray(parsed) ? parsed : parsed && parsed.findings;
    if (!Array.isArray(findings) || findings.some((finding) => typeof finding !== 'object' || finding === null)) {
      fail('findings must be an array of objects (use [] for a review with no findings).');
    }
    if (!allowOutcomes && findings.some((finding) => finding.outcome !== undefined)) {
      fail('findings with `outcome` resolve Gate C: record them with resolve-review.js, which needs explicit user approval.');
    }

    // An explicit --change is used as given; otherwise the change is resolved like the hooks do.
    let changeName = readArgument(argv, '--change');
    // A plain change folder name only: this command is allow-listed, so a path such as
    // "../../mobile" must not write a findings file outside openspec/changes.
    if (changeName !== undefined && !CHANGE_NAME_PATTERN.test(changeName)) {
      fail(`invalid change name "${changeName}": use the folder name of an OpenSpec change.`);
    }
    if (!changeName) {
      const resolution = resolveActiveChange(projectRoot);
      if (!resolution.name) {
        fail(`${describeResolutionError(resolution)}; pass --change <name>.`);
      }
      changeName = resolution.name;
    }

    // A finding without a verdict counts as CONFIRMED: an unverified review still blocks Gate C.
    const filePath = appendReviewSection(projectRoot, changeName, findings, {
      source: allowOutcomes ? 'resolve-review' : 'record-review',
      defaultVerdict: 'CONFIRMED',
    });
    console.log(`Recorded ${findings.length} finding(s) to ${filePath}`);
  };

  const filePath = readArgument(argv, '--file');
  if (filePath) {
    let content;
    try {
      content = fs.readFileSync(filePath, 'utf8');
    } catch {
      fail(`cannot read ${filePath}.`);
    }
    record(content);
    return;
  }

  let input = '';
  process.stdin.on('data', (chunk) => { input += chunk; });
  process.stdin.on('end', () => record(input));
}

module.exports = { runRecordCli };
