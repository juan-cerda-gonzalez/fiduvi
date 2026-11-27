# Shared Preconditions

Reusable gates referenced by other commands and skills in `ai-specs/`. Do not invoke this file directly; it is applied by the commands that reference it (`/apply`, `/archive`, `commit`).

## Gate A — Change must exist

Applies to: `/apply`

1. Determine the target change name (explicit argument, or inferred from conversation context).
2. Run `openspec list --json`.
3. If the list is empty, or the requested `<change-name>` is not present in it:
   - Stop. Do not implement anything.
   - Report: "No OpenSpec change found. Run `/new <description>` first."
4. If exactly one active change exists and none was specified, proceed with it (announce which one).
5. If multiple active changes exist and none was specified, ask the user to pick one. Do not guess.

## Gate B — Build and tests must be green

Applies to: `/archive`, `commit` skill

1. For every project folder that exists (it must contain a `package.json`), run from that folder:
   - `backend/`: `npm run build` and `npm test`
   - `mobile/`: `npm run typecheck` and `npm test`

   A project whose `package.json` lacks a required script, or cannot be read, fails the gate with a clear message (enforced by `ai-specs/hooks/lib/run-build-test.js`).
2. If all pass, proceed.
3. If either fails:
   - Do not proceed automatically.
   - Report the failure summary (do not dump full logs).
   - Ask the user to confirm explicitly whether to continue anyway (e.g. archiving with known-broken tests, or committing WIP).
   - Proceed only after explicit confirmation; default is to stop.
4. Skip this gate only when the user explicitly requested a no-git / description-only mode (e.g. in `commit`), since nothing is being archived or pushed in that case.

## Gate C — Code review findings must be resolved

Applies to: `/archive`, `commit` skill

Enforced mechanically by hooks (not just this instruction):

- `record-review-findings.js` (`PostToolUse` on `ReportFindings`) persists every `/code-review` run to `openspec/changes/<name>/review-findings.md`.
- `require-review-record.js` (`SubagentStop`) stops a background `/code-review` (forked skill) once when it is about to finish without recording, and tells it to record its findings with `record-review.js`.
- `gate-git.js` (`PreToolUse` on `git commit`/`git push`, for both the Bash and the PowerShell tools) and `gate-archive.js` (`UserPromptSubmit` on `/archive`) block if:
  - no `review-findings.md` exists yet for the change (code review was never run), or
  - the latest recorded review still has findings with `verdict: CONFIRMED` and no `outcome` set (unresolved), or
  - the change cannot be determined (fail closed, see below).

**Which change a review or gate belongs to** (`ai-specs/hooks/lib/change-context.js`): an explicit name (`/archive <name>`, `--change <name>`, or `OPENSPEC_CHANGE=<name>` at the very start of the git command, `$env:OPENSPEC_CHANGE='<name>';` in PowerShell, or in the environment; for `git commit`/`git push` it must be one of the changes the branch touches, and text inside a commit message is ignored); otherwise the only active change; otherwise, with several active changes, the only one whose `openspec/changes/<name>/` folder the current branch touches (commits since `main`, staged, unstaged or untracked files). If the branch touches several active changes the result is ambiguous and the gates block until a name is given. If it touches none, `git commit`/`git push` are not gated by Gate C (unrelated work), while `/archive` without a name blocks.

A finding counts as resolved once `/code-review` re-reports it with `outcome: fixed`, `skipped`, or `no_change_needed`.

**Recording protocol for background and clean reviews (do this automatically):**

`record-review-findings.js` only fires when `/code-review` calls `ReportFindings`. A review that runs in the background (a forked skill), or that finds nothing, never calls it. `require-review-record.js` then asks the review itself to record before it finishes. If a `/code-review` run still finishes without updating `review-findings.md`:

1. Record the review's findings, using `[]` when the review found nothing:
   `node ai-specs/hooks/record-review.js --file <findings.json> [--change <name>]` (or pipe the JSON array to it).
   This command is allow-listed in `.claude/settings.json`, so it does not need a prompt.
2. Record exactly what the review reported: never invent findings, never record `[]` for a review that did not run or that failed.
3. `record-review.js` rejects findings with `outcome`, records findings without a `verdict` as `CONFIRMED` (an unverified review still blocks), and its sections are additive: Gate C keeps every unresolved `CONFIRMED` finding recorded since the last trusted section (written by `ReportFindings` or `resolve-review.js`), so recording `[]` can never clear earlier findings.
4. Resolving findings (`outcome: fixed`, `skipped`, `no_change_needed`) makes Gate C pass, so a re-review with outcomes is recorded with `node ai-specs/hooks/resolve-review.js` (same input), which is never allow-listed and always needs explicit user approval.

**Hook filter note:** the `if` field of a hook in `.claude/settings.json` is best-effort and also fires for Bash commands Claude Code cannot parse (heredocs, loops). `gate-git.js` therefore re-checks that the command really contains `git commit` or `git push` and ignores everything else.

If the hook blocks and the user explicitly wants to proceed anyway despite unresolved findings, set `SKIP_GATE_C=1` in the environment for that command. This is a manual, explicit escape hatch — it is never applied silently or inferred, and the hook always reports via `systemMessage` when it was used, so the bypass is visible in the transcript.

## Gate D — Documentation must stay in sync with the change

Applies to: `commit` skill (via `git commit`/`git push`)

Enforced mechanically by `gate-git.js` (`PreToolUse` on `git commit`/`git push`), using the mapping in `ai-specs/hooks/lib/doc-sync-rules.json` (e.g. domain models/schema changes require `docs/data-model.md`; presentation/controller changes require `docs/api-spec.yml`; dependency changes require `docs/backend-standards.md`). It blocks if staged files match a rule's source patterns but the required doc file was not also staged.

**Auto-remediation (do this automatically, do not just report the block to the user):**

1. If a `git commit`/`git push` is blocked with a `Gate D failed` reason, immediately invoke the `update-docs` skill for the change just implemented, using the matched source files from the block reason as the scope.
2. Stage the documentation file(s) `update-docs` produced or edited (`git add <doc-path>`).
3. Retry the same `git commit`/`git push` command.
4. If Gate D blocks again after this (e.g. `update-docs` could not determine what to write, or the mapped doc still wasn't touched), stop and report the situation to the user instead of retrying indefinitely — do not loop more than once.
5. Never bypass Gate D by writing placeholder or empty content into the required doc just to satisfy the check; the content must genuinely reflect the change.

Bypass: set `SKIP_GATE_D=1` in the environment to commit/push without this check. This is a manual, explicit escape hatch, never applied silently or inferred; the hook reports via `systemMessage` when used.
