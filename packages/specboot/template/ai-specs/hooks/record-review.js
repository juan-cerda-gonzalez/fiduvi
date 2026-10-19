const { resolveActiveChange } = require('./lib/change-context');
const { appendReviewSection } = require('./lib/review-findings');

// CLI counterpart of record-review-findings.js, for /code-review runs that finish in the
// background (or find nothing) and therefore never call ReportFindings, so the PostToolUse
// hook never fires. Gate C only reads openspec/changes/<name>/review-findings.md.
//
// Usage: echo '<findings JSON>' | node ai-specs/hooks/record-review.js [--change <name>]
// Input: a JSON array of findings, or { "findings": [...] }. Use [] for a clean review.
function fail(message) {
  process.stderr.write(`record-review: ${message}\n`);
  process.exit(1);
}

const changeFlagIndex = process.argv.indexOf('--change');
const explicitChangeName = changeFlagIndex === -1 ? undefined : process.argv[changeFlagIndex + 1];

let input = '';
process.stdin.on('data', (chunk) => { input += chunk; });
process.stdin.on('end', () => {
  let parsed;
  try {
    // Windows PowerShell prepends a UTF-8 BOM when piping text to a native command.
    parsed = JSON.parse(input.replace(/^﻿/, ''));
  } catch {
    fail('stdin must be a JSON array of findings or { "findings": [...] }.');
  }

  const findings = Array.isArray(parsed) ? parsed : parsed && parsed.findings;
  if (!Array.isArray(findings) || findings.some((finding) => typeof finding !== 'object' || finding === null)) {
    fail('findings must be an array of objects (use [] for a review with no findings).');
  }

  const projectRoot = process.cwd();
  let changeName = explicitChangeName;
  if (!changeName) {
    const { name, names, error } = resolveActiveChange(projectRoot);
    if (!name) {
      fail(error === 'ambiguous'
        ? `multiple active changes (${names.join(', ')}); pass --change <name>.`
        : 'no active OpenSpec change found; pass --change <name>.');
    }
    changeName = name;
  }

  const filePath = appendReviewSection(projectRoot, changeName, findings);
  console.log(`Recorded ${findings.length} finding(s) to ${filePath}`);
});
