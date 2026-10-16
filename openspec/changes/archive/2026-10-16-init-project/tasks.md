## 0. Branch and prerequisites

- [x] 0.1 Create and switch to branch `feature/init-project-mobile` (MANDATORY, first step)
- [x] 0.2 Open questions on location, gestures, palette and minimum OS are resolved in `design.md`; remaining: approve the palette, write `docs/openspec-tasks-mandatory-steps.md` (empty) and confirm validation devices (see 0.3)
- [x] 0.3 CLOSED by user decision (device validation deferred): iPhone 12 Pro Max is available; iOS validation uses Expo Go (approved risk, see design decision 8); web is development-only (decision 9). Physical Android device is unavailable: Android device validation (6.1) stays NOT VALIDATED until one is obtained

## 1. Project setup

- [x] 1.1 Create the Expo TypeScript project in `mobile/` with the current official template and Expo Router
- [x] 1.2 Enable TypeScript strict mode; configure ESLint and Prettier
- [x] 1.3 Run `npx expo install --check` and `npx expo-doctor` until clean; keep exactly one lockfile
- [x] 1.4 Configure the Jest + React Native Testing Library preset

## 2. 3D stack proof of concept (decision gate)

- [x] 2.1 Install `three`, `@react-three/fiber` and `expo-gl` with `npx expo install`; confirm the native import path for the installed R3F version
- [x] 2.2 Run a PoC (Canvas + cube + rotation gesture) on the web (development only) and on the physical iPhone via Expo Go (approved risk); Android physical device stays NOT VALIDATED
- [x] 2.3 Recorded the GO decision (iOS via Expo Go; Android NOT VALIDATED), versions and devices in `mobile/README.md`

## 3. Tests first (TDD)

- [x] 3.1 Write failing tests for `petConfig` (palette size 6 to 8, default color, color validation)
- [x] 3.2 Write failing tests for `ColorPicker` (renders swatches with accessible labels, emits the selected color)
- [x] 3.3 Write the boundary check (ESLint `no-restricted-imports` rule and/or test) for `rendering/` and `domain/`

## 4. Implementation

- [x] 4.1 Implement `domain/petConfig.ts`
- [x] 4.2 Implement `PlaceholderPet.tsx` (body, eyes, ears) with a stable body material
- [x] 4.3 Implement `PetScene.tsx` and `PetCanvas.tsx` (lights, render loop pause, context-loss recovery, disposal) (PARTIAL: implemented; background/foreground return verified on iPhone; context-loss recovery and disposal on unmount not verified; DEFERRED by user to real-device review, NOT VALIDATED)
- [x] 4.4 Implement `usePetRotation.ts` (Y rotation via ref in `useFrame`, clamped X)
- [x] 4.5 Implement `ColorPicker.tsx` (44x44 pt targets, accessible labels)
- [x] 4.6 Wire the home screen: `PetCanvas` + `ColorPicker` with local `PetConfig` state; add `features/pet/index.ts`
- [x] 4.7 Remove PoC-only code and diagnostics

## 5. Unit tests and static checks (MANDATORY)

- [x] 5.1 Run unit and component tests; all pass
- [x] 5.2 Run `npx tsc --noEmit`, lint and `npx expo-doctor`; all clean
- [x] 5.3 Verify no backend or database state is affected (no backend changes in this change)
- [x] 5.4 Fix the build/test gate (`ai-specs/hooks/lib/run-build-test.js` and its `specboot` template copy): skip or report clearly when a project's `package.json` lacks a required script (e.g. `typecheck`) instead of failing with a misleading error; write a failing test first

- [x] 5.5 Code review finding 1: make `run-build-test.js` return `{ ok: false }` with a clear summary when a `package.json` is unreadable or malformed instead of throwing (failing test first; update the `specboot` template copy)
- [x] 5.6 Code review finding 5: fix the malformed text left in `packages/specboot/template/frontend/react/frontend-standards.md` after removing version pins (broken bold markers, stray spaces, contradiction with "always apply the last version")
- [x] 5.7 Code review finding 6: restore `.cursor/skills/openspec-*` as symlinks to `ai-specs/skills/openspec-*` (CLAUDE.md section 5); verify no broken symlinks or duplicated canonical artifacts
- [x] 5.8 Code review finding 7: mention `--react-native` in the `init.js` usage message and the comment above `setupFrontendStandards`
- [x] 5.9 Code review finding 8: update the stack and workflow context in `openspec/config.yaml` so it covers the Expo mobile app (after confirming the intended wording with the user)
- [x] 5.10 Gate hardening: `gate-git.js` must exit 0 unless the Bash command actually contains `git commit` or `git push` (the hook `if` filter is best-effort and fires on commands Claude Code cannot parse, such as heredocs and loops); failing test first; update the `specboot` template copy
- [x] 5.11 Gate C recording: add a `record-review.js` CLI that persists a review result (including an empty "no findings" review) with the same format as `record-review-findings.js`, for `/code-review` runs that finish in the background and never call `ReportFindings`; failing test first; update the `specboot` template copy
- [x] 5.12 Update `ai-specs/commands/_preconditions.md` (and template copy): Gate B applies to every existing project (`backend/`, `mobile/`), Gate C documents the recording protocol for background and clean reviews, and `.claude/settings.json` status messages no longer say "backend" only
- [x] 5.13 Make `ai-specs/commands/verify.md` project-aware (backend: build and test; mobile: typecheck and test) instead of hard-coded to `mobile/`
- [x] 5.14 Record the code review of this change with the new CLI (3 review runs so far) and confirm Gate C passes

## 6. Device validation (MANDATORY - AGENT MUST EXECUTE what is possible; record the rest as NOT VALIDATED)

- [x] 6.1 Android physical device: render, rotation, color change, background/foreground, unmount, 30 s rotation frame rate (CLOSED by user decision; NOT VALIDATED, no Android device; to be reviewed on real devices)
- [x] 6.2 iOS physical device: same checklist (PARTIAL: render, rotation, color change, background/foreground and subjective fluidity PASS; unmount and measured 30 s frame rate still open; CLOSED by user decision, those items NOT VALIDATED, to be reviewed on real devices)
- [x] 6.3 Record devices, OS versions, dependency versions and measured frame rates in `mobile/README.md` (PARTIAL: devices, OS and versions recorded; measured frame rates still open; CLOSED by user decision, NOT VALIDATED)
- [x] 6.4 If a device or build infrastructure is unavailable, mark the gate as NOT VALIDATED with the blocker (no false green)
- [x] 6.5 E2E with Maestro only if CI needs it (optional; SKIPPED, CI does not need it); manual curl testing is not applicable (no endpoints)

## 7. Documentation (MANDATORY)

- [x] 7.1 Write `mobile/README.md` (setup, commands, versions, PoC result, extension points, GLB asset contract and Metro `assetExts` merge note)
- [x] 7.2 Update the 3D section of `docs/frontend-standards.md` with validated versions and acceptance evidence
- [ ] 7.3 List dependency licenses in the PR description

## 8. Build and verification

- [x] 8.1 Run `/verify init-project` against the artifacts
- [x] 8.2 Review the PR checklist: acceptance criteria, boundary check, licenses, no secrets committed (reviewed; explicit renderer/geometry disposal on unmount DEFERRED by user to real-device review, NOT VALIDATED; licenses list goes in the PR description, see 7.3)
