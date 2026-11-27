const { runRecordCli } = require('./lib/record-review-cli');

// Records a /code-review run exactly as it was reported, for reviews that never call
// ReportFindings (background/forked reviews, or reviews that found nothing), so the
// PostToolUse hook never fires. Gate C only reads openspec/changes/<name>/review-findings.md.
//
// Usage:
//   echo '<findings JSON>' | node ai-specs/hooks/record-review.js [--change <name>]
//   node ai-specs/hooks/record-review.js --file <findings.json> [--change <name>]
// Input: a JSON array of findings, or { "findings": [...] }. Use [] for a clean review.
// Findings with `outcome` are rejected: use resolve-review.js (needs user approval).
runRecordCli({ commandName: 'record-review', allowOutcomes: false });
