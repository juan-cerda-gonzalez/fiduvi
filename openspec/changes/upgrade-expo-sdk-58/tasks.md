## 0. Branch and baseline (MANDATORY - Step 0)

- [x] 0.1 Verify the current branch is `feature/PET-004-mobile` (user decision 2026-10-30: this change shares the PET-004 branch instead of `feature/upgrade-expo-sdk-58-mobile`, created by `/new` for PET-004). Verified 2026-10-30
- [x] 0.2 Read `openspec/config.yaml`, `docs/frontend-standards.md` (version policy, 3D section), `docs/openspec-tasks-mandatory-steps.md`, and adopt `ai-specs/agents/frontend-developer.md`; read the SDK 58 changelog and the Gesture Handler 3 upgrade guide. GH 3 guide (2026-10-30): `Gesture.Pan()` -> `usePanGesture({ ... })`, `onBegin`/`onUpdate` keep their names, old types get the `Legacy` prefix (`PanGesture` is now the hook type); the guide does not cover `runOnJS`, so it is taken from the installed types (task 3.1)
- [x] 0.3 From `mobile/`, record the baseline: `npm test` (34 suites / 423 tests on 2026-10-29), `npx tsc --noEmit`, `npx expo lint`, `npx expo install --check`, `npx expo-doctor`. Baseline 2026-10-30 (Node 22.23.4): Jest 34 suites / 423 tests PASS, `tsc` PASS, `expo lint` PASS; `expo install --check` FAIL and `expo-doctor` 17/18, both only for the external SDK 57 patch releases (`expo` 57.0.31, `expo-router` 57.0.29, `@expo/ui` 57.0.26)
- [x] 0.4 Node.js >= 22.13 on the development machine (22.11.0 on 2026-10-30): `winget upgrade --id OpenJS.NodeJS.22` (decision Q1); `node --version` recorded after installing. Done 2026-10-30: `C:\Program Files\nodejs\node.exe` v22.23.4, npm 10.9.9 (installer hash verified by winget)

## 1. Write failing tests first (TDD) (MANDATORY)

- [x] 1.1 `rendering/__tests__/usePetRotation.test.ts`: begin then update(40, -10) call `PetRotation.begin` once and `update(40, -10)`; the hook returns `{ rotation, gesture }` (written against the GH 3 API; red until the migration)
- [x] 1.2 Platform test: `three` resolves to 0.170.0 and `expo` to 58.x (reads the installed `package.json` files) — `src/test/platformVersions.test.ts`
- [x] 1.3 Run them and record the red phase honestly. Red 2026-10-30: 4 failed / 1 passed — `expo` is "57.0.30" (expected /^58\./); the 3 rotation tests fail with `TypeError: Cannot read properties of undefined (reading 'Pan')` (the hook still uses `Gesture.Pan()`); `three` 0.170.0 passes

## 2. Dependency upgrade

- [x] 2.1 `npx expo install expo@^58.0.0 --fix` (fallback on `spawn npm ENOENT`: exact versions from `expo/bundledNativeModules.json` with `npm install`). 2026-10-30: `expo` 58.0.21 installed and `package.json` rewritten, then `ERESOLVE` on the SDK 58 test peers (design D7); fallback = one `npm install` with every SDK 58 version plus the D7 dev dependencies
- [x] 2.1a Test tooling (design D7): `@testing-library/react-native` ^14.1.0, `test-renderer` ~1.3.1, `react-test-renderer` 19.3.0, `@react-native/jest-preset` 0.88.1, `jest-expo` ~58.0.13, `eslint-config-expo` ~58.0.4, `jest` ~30.5.2, `@types/jest` 30.0.0, `@types/react` ~19.3.0 (expected by `expo-doctor` on SDK 58); no `--force` / `--legacy-peer-deps`. Done 2026-10-30; exact SDK pins (`react` 19.3.0, `react-native` 0.88.1, `react-native-reanimated` 4.7.1, `react-native-worklets` 0.13.0) restored after npm rewrote them to `^`
- [x] 2.2 Check `npm ls three @react-three/fiber react react-native expo-gl` for duplicates and peer conflicts; keep `three` 0.170.0. 2026-10-30: one copy each — `three` 0.170.0, `@react-three/fiber` 9.8.2, `react` 19.3.0, `react-native` 0.88.1, `expo-gl` 58.0.3, `expo-asset` 58.0.19, `expo-file-system` 58.0.13; `npm ls` reports no invalid or missing package
- [x] 2.3 `npx expo install --check` and `npx expo-doctor` until clean. 2026-10-30: "Dependencies are up to date"; `expo-doctor` 20/20
- [x] 2.4 `npm audit --omit=dev` recorded (security prerequisite); no forced fixes. 2026-10-30: 14 (11 low, 3 high). High: `zod` (GHSA-mrhx-c7xc-m3w5, memory exhaustion on oversized input) through `@expo/cli` -> `expo` (development server tooling, not bundled in the app); low: `deepmerge` prototype poisoning through `@expo/config` and `jest-config`. The only npm fix is `--force` to `expo` 51 (a downgrade), so nothing is applied; revisit on the next Expo patch

## 3. Code migration

- [x] 3.1 Gesture Handler 3: migrate `usePetRotation` (hook API or `Legacy*` exports, decided from the installed 3.3 types), check `PetCanvas.tsx`, `PetGlbDiagnosticsScreen.tsx` and `_layout.tsx`. 2026-10-30: hook API — the 3.3 types (`v3/types/ConfigTypes.d.ts`, `v3/hooks/gestures/pan/PanTypes.d.ts`) give `usePanGesture(config): PanGesture` with `runOnJS`, `onBegin`, `onUpdate` and `translationX/Y` in the update event; no `Legacy*` needed. `GestureDetector` and `GestureHandlerRootView` keep their usage (typecheck clean); rotation tests green (3/3)
- [x] 3.2 Expo Router: check `_layout.tsx` and `DiagnosticsLink.tsx` against the reworked core; keep the visible behavior. 2026-10-30: SDK 58 changelog — the breaking part affects custom navigators and `expo-router/react-navigation` imports (none used; `withLayoutContext` not used); `web.output` is already `"static"` in `app.json`, so the new server-output default does not apply. `Stack`, `router.push` and `Href` unchanged; `DiagnosticsLink` tests green
- [x] 3.3 Fix strict TypeScript API errors (`npx tsc --noEmit`). 2026-10-30: none — `tsc` clean on RN 0.88.1 with the strict API (no deep `react-native/Libraries` import)
- [x] 3.4 Fix test or mock breakage from `jest-expo` 58 / React 19.3; record any expectation change caused by the platform. 2026-10-30: no expectation changed. The only breakage was Testing Library 14 (task 3.5); `usePetGltf` and `speciesModelResources` failed once in the full run only while the 5 broken suites were running and passed alone (27/27) and in every full run after 3.5
- [x] 3.5 Testing Library 14 (design D7): await `render`, `renderHook`, `fireEvent` and `act` in the Testing Library tests (5 component test files and `usePetRotation.test.ts`); assertions unchanged. 2026-10-30: `ColorPicker`, `OptionToggle`, `SpeciesSelector`, `PetCustomizationPanel`, `DiagnosticsLink` (only `async`/`await` added, local `render*` helpers made async); 27/27 green

## 4. Quality gates (MANDATORY - AGENT MUST EXECUTE)

- [x] 4.1 `npx tsc --noEmit`, `npx expo lint`, `npm test` (at least 423 tests passing). 2026-10-30: `tsc` PASS, `expo lint` PASS, Jest 36 suites / 428 tests PASS (423 + 5 new)
- [x] 4.2 `npx expo install --check` and `npx expo-doctor` (all checks). 2026-10-30: "Dependencies are up to date"; `expo-doctor` 20/20
- [x] 4.3 `npx expo export --platform ios`: GLBs bundled with matching MD5; record bundle size. 2026-10-30 (output in the scratchpad, not the repo): 1754 modules; `pet_fox.glb` `4effdb67…`, `pet_provisional_fox.glb` `3f9f335b…`, `pet_provisional_wolf.glb` `002d34ce…` bundled with MD5 equal to the sources; Hermes bundle 5,518,232 bytes; the reference sheet is not bundled
- [x] 4.4 Confirm `three` 0.170.0 and record the new versions of the 3D stack (`@react-three/fiber`, `expo-gl`, `expo-asset`, `expo-file-system`). 2026-10-30: `three` 0.170.0, `@react-three/fiber` 9.8.2 (unchanged), `expo-gl` 58.0.3, `expo-asset` 58.0.19, `expo-file-system` 58.0.13
- [x] 4.5 (found 2026-11-05) Full `npm test` runs fail intermittently with `Exceeded timeout of 5000 ms` on the first test of a suite (`speciesModelResources`, `ColorPicker`, a different count per run) while the same suites pass alone (24/24): raise `testTimeout` in `mobile/jest.config.js` and confirm with repeated full runs. 2026-11-05: `testTimeout` 30 s; no timeout in the 5 full runs after the change. Run 1 reported 2 failed suites (`PetCustomizationPanel`, `speciesModelResources`) with all 428 tests passing, right after the dependency update and during a parallel `expo export`; the message was not captured. Runs 2-5 (including a cold cache, and a cold cache with a parallel export) passed 36 suites / 428 tests, so it did not reproduce and its cause is NOT identified
- [x] 4.6 (found 2026-11-05) `expo install --check` and `expo-doctor` report 10 outdated packages after new SDK 58 releases (`expo` ~58.0.23, `expo-gl` ~58.0.4, `expo-router` ~58.0.30, `react-native-safe-area-context` ~5.11.1 and others): update them before the device run, keep `three` 0.170.0 and re-run 4.1-4.4. 2026-11-05: `npx expo install --fix` worked without the fallback; "Dependencies are up to date", `expo-doctor` 20/20, `tsc` and `expo lint` PASS; `expo export --platform ios` 1756 modules, Hermes bundle 5,522,909 bytes, the 3 GLBs with MD5 equal to the sources, reference sheet not bundled; `three` 0.170.0, `@react-three/fiber` 9.8.2, `expo-gl` 58.0.4, `expo-asset` 58.0.20, `expo-file-system` 58.0.13; `npm audit --omit=dev`: 22 (21 moderate, 1 low, no high), only major-downgrade fixes, none applied

## 5. Device validation (MANDATORY - AGENT MUST EXECUTE what is possible)

- [x] 5.1 Prepare the run: steps in `mobile/README.md` (note: `--tunnel` now needs `expo login`, or use `--tunnel ngrok`). Done 2026-10-30: section "Expo SDK 58" in `mobile/README.md`
- [ ] 5.2 **PARTIAL (2026-11-09, user statement)**: iPhone 12 Pro Max, iOS 26.6.2, Expo Go SDK 58: the app bundles and opens and the professional fox passes its checks; species switching, provisional fox and wolf on SDK 58 NOT confirmed. Full check: iPhone in Expo Go SDK 58: app opens, species switching, customization, rotation, `/pet-diagnostics` (provisional fox, professional fox display/bind, wolf) with `RESULT: PASS` and `Texture decode: ok`; record device, OS, Expo Go SDK, date, evidence type
- [x] 5.3 If the 3D stack fails on the device: record FAIL with the real error and present options for approval (no silent stack change) — not applicable: the 3D stack did not fail on the device (professional fox PASS, 2026-11-09)
- [ ] 5.4 **BLOCKED / NOT VALIDATED**: Android (no device)
- [x] 5.5 E2E with Maestro or Detox: not applicable (no harness)

## 6. Documentation (MANDATORY)

- [x] 6.1 `docs/frontend-standards.md`: version snapshot (SDK 58, RN 0.88.1, React 19.3.0, GH 3) and the SDK 58 3D evidence row. Done 2026-10-30 (snapshot, SDK 58 changelog link, evidence block with iOS PENDING, install and tunnel constraints, Testing Library 14 async rule); `update-docs` run
- [x] 6.2 `docs/development_guide.md`: Node.js >= 22.13 prerequisite
- [x] 6.3 `mobile/README.md`: versions, upgrade notes, device evidence. Versions, notes and level 1-2 evidence written 2026-10-30; the device evidence row stays PENDING until 5.2 — **Result (2026-11-09):** device evidence row written as PARTIAL (see 5.2)
- [x] 6.4 Unblock PET-004 task 9.2 in `openspec/changes/professional-fox-model/tasks.md` once 5.2 passes — **Result (2026-11-09):** PET-004 task 9.2 closed; the professional fox part of 5.2 passed

## 7. Blocked or external items

- [x] 7.1 Decision Q1 (2026-10-30): the user approved the agent to update Node.js; upgrade within the 22 line with winget (task 0.4)
