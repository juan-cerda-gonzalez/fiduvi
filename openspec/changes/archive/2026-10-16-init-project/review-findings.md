# Review Findings — init-project

## Review at 2026-10-16T15:24:10.418Z

- [x] [UNVERIFIED] correctness: Hardcoded project commands are never checked against the scripts defined in package.json (missing typecheck fails with a misleading error). (ai-specs/hooks/lib/run-build-test.js:28) — outcome: fixed

## Review at 2026-10-16T15:24:10.522Z

_No findings reported._

## Review at 2026-10-16T15:24:10.596Z

- [x] [UNVERIFIED] correctness: A malformed package.json makes findMissingScript throw outside the try/catch and crashes the gate. (ai-specs/hooks/lib/run-build-test.js:14) — outcome: fixed
- [x] [UNVERIFIED] correctness: The gate validates only the projects that exist and skips the rest silently (documented behavior since before this change). (ai-specs/hooks/lib/run-build-test.js:33) — outcome: skipped
- [x] [UNVERIFIED] correctness: /verify is hard-switched from backend/ to mobile/ and disagrees with the multi-project gate. (ai-specs/commands/verify.md:21) — outcome: fixed
- [x] [UNVERIFIED] correctness: The React web standard was replaced by React Native/Expo content in the canonical frontend docs (intended by the init-project change). (docs/frontend-standards.md:1) — outcome: skipped
- [x] [UNVERIFIED] correctness: Version pins were replaced by malformed text. (packages/specboot/template/frontend/react/frontend-standards.md:99) — outcome: fixed
- [x] [UNVERIFIED] correctness: Symlinks to ai-specs/skills/openspec-* were replaced by real directories under .cursor/skills. (.cursor/skills/openspec-apply-change:1) — outcome: fixed
- [x] [UNVERIFIED] correctness: react-native was added to FRONTEND_STACKS but the usage text still mentions only --react or --vue. (packages/specboot/bin/init.js:279) — outcome: fixed
- [x] [UNVERIFIED] correctness: The OpenSpec config still declared an Express/Prisma/DDD backend and React frontend for a mobile project. (openspec/config.yaml:4) — outcome: fixed
- [x] [UNVERIFIED] simplification: The project list is duplicated in the repo copy and the specboot template copy (intentional: the template must ship its own copy). (ai-specs/hooks/lib/run-build-test.js:4) — outcome: no_change_needed

