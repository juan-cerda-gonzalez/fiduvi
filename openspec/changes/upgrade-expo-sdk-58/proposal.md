## Source

Direct request from the user on 2026-10-30 (no Jira issue): the iPhone's Expo Go only supports **SDK 58**, so the app (SDK 57) can no longer be opened on the device, which blocks the device validation of PET-004 (`professional-fox-model`, task 9.2). The user asked to make this change **on the current branch** `feature/PET-004-mobile` instead of a separate `feature/upgrade-expo-sdk-58-mobile` branch.

## Why

Expo Go supports only the latest SDK and an older Expo Go cannot be installed on a physical iPhone. The latest `expo` is 58.0.21 while the project uses `expo` ~57.0.30, so every device check of the 3D pet (PET-003 and PET-004) is blocked until the project moves to SDK 58.

## Problem

- The app does not open in the user's Expo Go (SDK 58).
- SDK 58 brings React Native 0.86.3 -> 0.88.1, React 19.2.3 -> 19.3.0, a major version of `react-native-gesture-handler` (2.32 -> 3.3) used by the pet rotation, a reworked Expo Router core, the React Native strict TypeScript API by default, and a Node.js requirement (22.13+ on the 22 line) that the development machine (Node 22.11.0) does not meet.
- The 3D stack is fragile on device: `three` is pinned to 0.170.0 because 0.186.1 crashed in Expo Go on iOS (PET-002), and the GLB pipeline depends on Hermes shims, a single `three` copy pinned in Metro and the R3F native patches (PET-003). None of this is proven on SDK 58.

## Objective

Move the mobile app to Expo SDK 58 with every Expo-managed dependency at the SDK 58 version, keep all current behavior (species switching, customization, touch rotation, GLB loading with embedded textures, procedural fallback, diagnostics screen, PET-004 display pose), and prove it on the user's iPhone in Expo Go SDK 58, so the PET-004 device validation can run.

## What Changes

- **Prerequisite:** Node.js 22.13 or newer on the development machine (22.11.0 today).
- `npx expo install expo@^58.0.0 --fix`: `expo`, all `expo-*` modules, `react` / `react-dom` 19.3.0, `react-native` 0.88.1, `react-native-gesture-handler` ~3.3.0, `react-native-reanimated` 4.7.1, `react-native-worklets` 0.13.0, `react-native-screens`, `react-native-safe-area-context`, `react-native-web`, `jest-expo` and `eslint-config-expo` to the SDK 58 versions.
- **Gesture migration:** `usePetRotation` moves from the builder `Gesture.Pan().runOnJS(true).onBegin().onUpdate()` to the Gesture Handler 3 API (hook `usePanGesture` with a configuration object, or the `Legacy*` names if the hook API cannot run on the JS thread), keeping the same rotation behavior.
- **`three` stays at 0.170.0**, `@react-three/fiber` stays on 9.x unless it is incompatible with React 19.3 / RN 0.88; any version change of the 3D stack needs a device proof first.
- Fix whatever the upgrade breaks in TypeScript (strict RN API), Expo Router (root `Stack`, `router.push`, `Href`) and tests.
- Documentation of the new versions and the device evidence.

**BREAKING (development environment):** Node.js older than 22.13 can no longer run the project.

## Scope

- `mobile/package.json`, `mobile/package-lock.json`, code and tests that break with SDK 58.
- Device validation on the iPhone (Expo Go SDK 58) of the existing features and of the PET-004 fox through `/pet-diagnostics`.

## Out of Scope

- New features, art changes, opening `ENABLE_PROFESSIONAL_FOX` (PET-004 decides that).
- Development builds, EAS, native folders (Continuous Native Generation; no `ios/` or `android/` exist).
- Upgrading `three` beyond 0.170.0 or replacing the 3D stack.
- Android validation (no device).
- Fixing unrelated warnings.

## Capabilities

### New Capabilities
- `mobile-platform-versions`: the supported Expo SDK, React Native and Node.js versions, the version policy of the 3D stack, and the device evidence required after a platform upgrade.

### Modified Capabilities
- None. `mobile-app-foundation` keeps its behavior; its Expo Go scenario already requires "a matching SDK version".

## Impact

- `mobile/package.json`, lockfile, `mobile/src/features/pet/rendering/usePetRotation.ts` (and its users `PetCanvas.tsx`, `PetGlbDiagnosticsScreen.tsx`), possibly `mobile/src/app/_layout.tsx`, `tsconfig.json`, tests and mocks.
- Docs: `docs/frontend-standards.md` (version snapshot, 3D evidence), `mobile/README.md`, `docs/development_guide.md` (Node prerequisite).

## Dependencies

- Node.js >= 22.13 installed on the development machine (user action or approval to install it with winget).
- The user's iPhone with Expo Go SDK 58 for the device validation.
- Network access to the npm registry.

## Risks

- `@react-three/fiber` 9.8.x or `expo-gl` 58 may not work with React 19.3 / RN 0.88 in Expo Go; R3F native patches (`Blob`, `TextureLoader`, `FileLoader`) may change, breaking embedded texture decoding.
- Gesture Handler 3 changes the event model; rotation may regress.
- Expo Router core rework may change the root layout or navigation behavior.
- The change shares the branch with the uncommitted PET-004 work, so a failure can mix both changes; mitigation: keep the upgrade in focused steps and keep PET-004 tests green at every step.

## Assumptions

- `npx expo install --fix` resolves a coherent SDK 58 set on Windows (if it fails with `spawn npm ENOENT`, versions are taken from `expo/bundledNativeModules.json` and installed with `npm install`, as documented for SDK 57).
- Expo Go SDK 58 is the one installed on the user's iPhone (reported by the user).
