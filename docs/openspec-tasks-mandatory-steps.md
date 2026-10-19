# OpenSpec Tasks Mandatory Steps

Mandatory structure for `tasks.md` in OpenSpec changes. Derived from `CLAUDE.md` section 6 and `docs/frontend-standards.md`. Read `openspec/config.yaml` before drafting or editing any `tasks.md`.

## Common rules

- **Step 0 (must be first):** verify the current branch is the feature branch. `/new` creates it; if it does not exist yet (change authored without `/new`), create and switch to it.
- Mandatory steps are sequential and labeled `(MANDATORY)`.
- Testing steps state "AGENT MUST EXECUTE" and are never delegated to the user.
- Tasks are marked `[x]` only after the required tests pass and cleanup is complete. They are never marked during `/new`.
- Mutating operations include a data restoration step.
- Missing hardware or build infrastructure is recorded as **NOT VALIDATED** with the blocker (no false green).

## Backend changes

Branch: `feature/[ticket-id]-backend` or `feature/[change-name]-backend`.

1. Verify the current branch is the feature branch (created by `/new`).
2. Review and update existing unit tests (MANDATORY).
3. Run unit tests and verify database state (MANDATORY).
4. Manual endpoint testing with curl (MANDATORY - AGENT MUST EXECUTE): GET, POST (with cleanup), PUT/PATCH (with revert), DELETE (with restore), and error cases (validation, 404, auth).
5. E2E testing with Playwright MCP when applicable (MANDATORY - AGENT MUST EXECUTE).
6. Update technical documentation (MANDATORY).

## Mobile (React Native / Expo) changes

Branch: `feature/[ticket-id]-mobile` or `feature/[change-name]-mobile`.

1. Verify the current branch is the feature branch (created by `/new`).
2. Write failing tests first (TDD) for new functionality (MANDATORY).
3. Run `npx tsc --noEmit`, lint, unit and component tests, `npx expo install --check` and `npx expo-doctor` (MANDATORY - AGENT MUST EXECUTE).
4. Device validation on at least one physical device per platform for graphics, gestures, sensors or health features (MANDATORY - AGENT MUST EXECUTE what is possible; record devices, OS versions and results; mark the rest NOT VALIDATED).
5. E2E with Maestro or Detox when applicable.
6. Update technical documentation, including dependency versions and acceptance evidence (MANDATORY).
