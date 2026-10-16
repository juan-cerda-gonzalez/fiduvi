Verify the OpenSpec change:

$ARGUMENTS

## Usage

`/verify <change-name>`

Example:

`/verify create-auth-services`

## Scope

Perform a fast verification only.

## Instructions

1. Confirm the current directory is the project root and contains `openspec/` and at least one project folder with a `package.json`: `backend/` and/or `mobile/`.

2. Run:

   `openspec status --change "$ARGUMENTS"`

3. Read only:

   `openspec/changes/$ARGUMENTS/tasks.md`

4. For every project folder that exists, run only these commands from that folder (the same ones Gate B uses):

   - `backend/`: `npm run build` and `npm test`
   - `mobile/`: `npm run typecheck` and `npm test`

5. Count from `tasks.md`:
   - completed tasks `[x]`;
   - pending tasks `[ ]`;
   - blocked tasks: pending `[ ]` tasks containing `BLOCKED` (a closed `[x]` task that keeps the word `BLOCKED` in its note is not blocked).

6. Do not:
   - run coverage;
   - inspect Git;
   - run `git status` or `git diff`;
   - read proposal, design, specs, docs, source files, or test files;
   - search the repository;
   - inspect previous verification reports;
   - modify files;
   - archive;
   - commit;
   - push;
   - update Jira.

7. Only inspect additional files when build or tests fail, and inspect only the minimum files required to explain the failure.

## Archive decision

Return `Ready to archive: Yes` only when:

- OpenSpec reports all required artifacts complete;
- the build or typecheck of every existing project passes;
- tests pass;
- there are no pending or blocked tasks.

Otherwise return `Ready to archive: No`.

## Final response

Return no more than 7 lines:

- Artifacts: pass/fail
- Build/typecheck: pass/fail per project
- Tests: pass/fail and passed test count
- Completed tasks: count
- Pending tasks: count
- Blocked tasks: count
- Ready to archive: yes/no