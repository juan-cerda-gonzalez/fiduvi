const fs = require('fs');
const path = require('path');

// Where a review section came from. Gate C trusts them differently:
// - 'report-findings': written by the PostToolUse hook when /code-review calls ReportFindings;
// - 'resolve-review': written by resolve-review.js, which always needs user approval;
// - 'record-review': written by record-review.js, which is allow-listed (no approval). Such a
//   section can only ADD findings: it never clears the unresolved findings recorded before it.
// Sections without a source (written before sources existed) count as 'report-findings'.
const SOURCES = ['report-findings', 'resolve-review', 'record-review'];
const ADDITIVE_SOURCE = 'record-review';
const SECTION_HEADER_PATTERN = /^## Review at (\S+)(?: — source: ([\w-]+))?/;

function findingsFilePath(projectRoot, changeName) {
  return path.join(projectRoot, 'openspec', 'changes', changeName, 'review-findings.md');
}

// Every value is written on one line: a newline in a finding could otherwise forge a
// "## Review at ... — source: resolve-review" header and clear earlier findings.
function oneLine(value) {
  return String(value).replace(/[\r\n]+/g, ' ');
}

function findingLine(finding, defaultVerdict) {
  const checked = finding.outcome ? 'x' : ' ';
  const verdict = oneLine(finding.verdict || defaultVerdict);
  const location = finding.file ? oneLine(`${finding.file}${finding.line ? ':' + finding.line : ''}`) : 'unknown location';
  const category = oneLine(finding.category || 'finding');
  const summary = oneLine(finding.short_summary || finding.summary || '(no summary)');
  const outcomeSuffix = finding.outcome ? ` — outcome: ${oneLine(finding.outcome)}` : '';
  return `- [${checked}] [${verdict}] ${category}: ${summary} (${location})${outcomeSuffix}`;
}

// Appends a new "## Review at <timestamp> — source: <source>" section. Each /code-review run
// gets its own section. `defaultVerdict` is used for findings without a verdict:
// record-review.js passes 'CONFIRMED' so an unverified background review still blocks.
function appendReviewSection(projectRoot, changeName, findings, options = {}) {
  const source = options.source || 'report-findings';
  if (!SOURCES.includes(source)) {
    throw new Error(`unknown review source: ${source}`);
  }
  const filePath = findingsFilePath(projectRoot, changeName);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });

  const header = fs.existsSync(filePath) ? '' : `# Review Findings — ${changeName}\n\n`;
  const timestamp = new Date().toISOString();
  const lines = findings.length > 0
    ? findings.map((finding) => findingLine(finding, options.defaultVerdict || 'UNVERIFIED')).join('\n')
    : '_No findings reported._';

  const section = `## Review at ${timestamp} — source: ${source}\n\n${lines}\n\n`;
  fs.appendFileSync(filePath, header + section, 'utf8');
  return filePath;
}

function readSections(filePath) {
  const sections = [];
  fs.readFileSync(filePath, 'utf8').split('\n').forEach((line) => {
    const header = line.match(SECTION_HEADER_PATTERN);
    if (header) {
      sections.push({ time: new Date(header[1]), source: header[2] || 'report-findings', lines: [] });
    } else if (sections.length > 0) {
      sections[sections.length - 1].lines.push(line);
    }
  });
  return sections;
}

// Unresolved CONFIRMED findings Gate C must block on, or null if no review was ever recorded.
// The latest trusted section (report-findings or resolve-review) sets the baseline; every
// record-review section after it adds its own unresolved findings on top.
function getUnresolvedFromLatestSection(projectRoot, changeName) {
  const filePath = findingsFilePath(projectRoot, changeName);
  if (!fs.existsSync(filePath)) {
    return null;
  }

  const sections = readSections(filePath);
  const unresolved = [];
  for (let index = sections.length - 1; index >= 0; index -= 1) {
    const section = sections[index];
    unresolved.push(...section.lines.filter((line) => /^- \[ \] \[CONFIRMED\]/.test(line)));
    if (section.source !== ADDITIVE_SOURCE) {
      break;
    }
  }
  return unresolved;
}

// Time of the most recent recorded review (a Date), or null when none was recorded.
function getLatestReviewTime(projectRoot, changeName) {
  const filePath = findingsFilePath(projectRoot, changeName);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const times = readSections(filePath)
    .map((section) => section.time.getTime())
    .filter((time) => !Number.isNaN(time));
  return times.length === 0 ? null : new Date(Math.max(...times));
}

module.exports = { findingsFilePath, appendReviewSection, getUnresolvedFromLatestSection, getLatestReviewTime };
