const { runRecordCli } = require('./lib/record-review-cli');

// Records a re-review in which findings carry `outcome` (fixed, skipped, no_change_needed).
// Resolved findings stop blocking Gate C, so this script must never be allow-listed in
// .claude/settings.json: every run needs explicit user approval.
//
// Usage:
//   echo '<findings JSON>' | node ai-specs/hooks/resolve-review.js [--change <name>]
//   node ai-specs/hooks/resolve-review.js --file <findings.json> [--change <name>]
runRecordCli({ commandName: 'resolve-review', allowOutcomes: true });
