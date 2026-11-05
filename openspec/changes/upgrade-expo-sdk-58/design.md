## Context

The mobile app runs on Expo SDK 57 (`expo` ~57.0.30, React Native 0.86.3, React 19.2.3) and is validated on an iPhone 12 Pro Max (iOS 26.6.2) in Expo Go. The user's Expo Go now only supports SDK 58 (latest `expo` 58.0.21), so device validation is blocked. Facts gathered on 2026-10-30:

| Package | SDK 57 (current) | SDK 58 (`expo@58.0.21` bundledNativeModules) |
| --- | --- | --- |
| react-native | 0.86.3 | 0.88.1 |
| react / react-dom | 19.2.3 | 19.3.0 |
| react-native-gesture-handler | ~2.32.0 | ~3.3.0 (major) |
| react-native-reanimated / worklets | 4.5.1 / 0.10.1 | 4.7.1 / 0.13.0 |
| expo-gl / expo-asset / expo-file-system | ~57.0.2 / ~57.0.20 / ~57.0.7 | ~58.0.3 / ~58.0.19 / ~58.0.13 |
| expo-router | ~57.0.28 | ~58.0.28 |
| jest-expo / eslint-config-expo | ^57.0.6 / ~57.0.2 | ~58.0.13 / ~58.0.4 |
| three / @react-three/fiber | 0.170.0 / ^9.8.2 | not managed by Expo |

SDK 58 notes (expo.dev/changelog/sdk-58): Node 22.13+ (22 line), 24.3+, or 26+; RN 0.87 strict TypeScript API by default (deep imports from `react-native/Libraries/*` become type errors, opt-out via `customConditions` until RN 0.89); `InteractionManager`, `Touchable` root export and some `StatusBar` props removed; Expo Router navigation core reworked; `expo-file-system` `File.write()` is async (`writeSync()` keeps the old behavior), `File.md5` deprecated; `expo start --tunnel` now needs `expo login` (`--tunnel ngrok` keeps the legacy tunnel).

Code that touches the changed APIs (searched 2026-10-30): `usePetRotation.ts` (`Gesture.Pan()` builder, `PanGesture` type, `runOnJS(true)`, `onBegin`, `onUpdate` with `translationX/Y`), `PetCanvas.tsx` and `PetGlbDiagnosticsScreen.tsx` (`GestureDetector`), `_layout.tsx` (`Stack`, `GestureHandlerRootView`), `DiagnosticsLink.tsx` (`router`, `Href`), `defaultFileReaders.ts` (`new File(uri).arrayBuffer()`, read only), `loadPetModel.ts` (`Asset.fromModule`), R3F native (`Canvas`, `useFrame`). No deep `react-native/Libraries` import, no `InteractionManager`, no `Touchable`.

## Goals / Non-Goals

**Goals:** SDK 58 aligned dependencies; zero behavior change; green quality gates; device proof on Expo Go SDK 58 of the 3D stack and the GLB pipeline; documented versions.

**Non-Goals:** `three` upgrade, development builds, new features, Android validation.

## Decisions

### D1. Upgrade path
1. Install Node.js >= 22.13 (prerequisite, see Q1).
2. `npx expo install expo@^58.0.0 --fix` from `mobile/`; on `spawn npm ENOENT` (Windows), install the exact versions from `node_modules/expo/bundledNativeModules.json` with `npm install` (same fallback as SDK 57).
3. `npx expo-doctor@latest` and `npx expo install --check` until clean.
4. Fix compile errors (`npx tsc --noEmit`), lint and tests, one area at a time (gestures, router, 3D, tests), keeping a green run after each area.
- *Alternative: hand-edit `package.json`.* Rejected: `--fix` resolves the exact coherent set.

### D2. Gesture Handler 3 migration
`usePetRotation` keeps its public contract (`{ rotation, gesture }` consumed by `GestureDetector`) and its behavior (begin on touch, rotate by `translationX/Y`, on the JS thread because `PetRotation` is a plain object read in `useFrame`). Preferred: the hook API (`usePanGesture({ onBegin, onUpdate, runOnJS: true })` or its equivalent configuration names in 3.3). If the hook API cannot keep JS-thread callbacks or the same event fields, use the `Legacy*` builder exports that GH 3 keeps, recorded as a follow-up. The decision is taken from the installed 3.3 type definitions, not from memory, and covered by a unit test of the callbacks.

### D3. 3D stack version policy
`three` stays **0.170.0** (device-proven); `@types/three` stays ^0.170.0. `@react-three/fiber` stays on the installed 9.x if `npm ls` shows no peer conflict with React 19.3 and RN 0.88; if a newer 9.x is required, it is installed only together with a device proof. The Metro `three` pin, Hermes shims and R3F side-effect import stay as they are; the GLB unit tests and `expo export` must pass unchanged.

### D4. TypeScript strict RN API
No deep imports exist, so the strict API is adopted (no `customConditions` opt-out). Any new type error is fixed in code.

### D5. Expo Router
The root layout keeps `Stack` and `GestureHandlerRootView`; the diagnostics link keeps `router.push` with a typed `Href`. If the reworked core changes these APIs, follow the official migration guide and keep the visible behavior (home, `/pet-diagnostics` reachable only in `__DEV__`).

### D6. Branch
User decision 2026-10-30: the change is made on `feature/PET-004-mobile` (not the convention `feature/upgrade-expo-sdk-58-mobile`), on top of the uncommitted PET-004 work. Each step must keep the PET-004 tests green so failures stay attributable.

### D7. Test tooling forced by SDK 58 peers (found during `/apply`, 2026-10-30)
`npx expo install expo@^58.0.0 --fix` installed `expo` 58.0.21 and rewrote `package.json`, then `npm install` failed with `ERESOLVE`: `expo-router` 58.0.28 declares the optional peer `@testing-library/react-native >= 14.0.0` (the project has ^13.3.3; npm names `expo-symbols` in the message, but its peers are `*`), and `jest-expo` 58.0.13 declares the peer `@react-native/jest-preset ^0.88.1`. Decision, dev dependencies only (no native module, nothing in the app bundle):
- `@testing-library/react-native` ^14.1.0 with its peer `test-renderer` ~1.3.1 (the line its migration guide recommends for React 19.3). v14 makes `render`, `renderHook`, `fireEvent` and `act` async; the 5 component test files and the new `usePetRotation` test await them. No removed API (`UNSAFE_*`, `update`, `getQueriesForElement`, `createNodeMock`, `concurrentRoot`) is used through Testing Library.
- `react-test-renderer` 19.3.0 stays as a direct dev dependency (published, peer `react ^19.3.0`) for the 4 R3F test files that use `create`/`act` directly; it is deprecated upstream, so moving them to `test-renderer` is a follow-up, not part of this change.
- `@react-native/jest-preset` 0.88.1 added as a dev dependency (peer of `jest-expo` 58).
- `expo-doctor` on SDK 58 then expects `jest` ~30.5.2, `@types/jest` 30.0.0 and `@types/react` ~19.3.0; they are installed at those versions. No matcher alias removed in Jest 30 (`toBeCalled*`, `toReturn*`, `lastCalledWith`, `toThrowError`, `genMockFromModule`) is used in `src/` (searched 2026-10-30).
- `--force` and `--legacy-peer-deps` are not used.
- *Alternative: stay on Testing Library 13 with `--legacy-peer-deps`.* Rejected: it accepts a resolution npm reports as broken and hides real peer conflicts.

## Configuration

No new environment variables. `tsconfig.json` unchanged unless a strict-API error forces a change. `app.json` unchanged unless `expo-doctor` reports a config migration.

## External integrations

npm registry (install), Expo Go SDK 58 on the user's iPhone. Tunnel: `--tunnel` now needs `expo login`; `--tunnel ngrok` is the documented fallback.

## Validation and error handling

Unchanged app behavior: GLB load errors still render the procedural fallback; the diagnostics screen still reports real errors. The upgrade adds no runtime error path.

## Security

No secrets. Dependencies come only from the npm registry through `expo install`; `npm audit` is run and recorded (not fixed unless critical and in a direct dependency).

## Observability

Diagnostics screen report is the device evidence (Share report).

## Retry, timeout, caching

Unchanged.

## Test strategy

- Existing suite (34 suites / 423 tests at the start) must pass; failures caused by the upgrade are fixed in code, test expectations change only when the platform behavior itself changed (recorded).
- New/updated unit test for `usePetRotation` with the GH 3 API (callbacks begin/update call `PetRotation`).
- `tsc`, `expo lint`, `expo install --check`, `expo-doctor` (18/18), `expo export --platform ios` (GLBs bundled with matching MD5).
- Device (Expo Go SDK 58, iPhone): app opens; species switching; customization controls; touch rotation; `/pet-diagnostics` with the provisional fox, the professional fox (display and bind pose), the wolf: `RESULT: PASS`, `Texture decode: ok`. Android NOT VALIDATED.

## Deployment / environment

Expo Go only. Development machine needs Node >= 22.13. Shipping is not part of this change.

## Risks / Trade-offs

- [R3F/expo-gl incompatible with RN 0.88 in Expo Go] -> stop, record the failure with the real error, propose options (R3F update with device proof, or development build) for approval; no silent downgrade.
- [GH 3 behavior change] -> unit test plus device check of rotation.
- [Mixed branch with PET-004] -> green tests at each step; separate commits per change when committing.

## Open Questions

- **Q1 (Node) - RESOLVED 2026-10-30:** the user approved the agent to update Node. Node was installed with winget as `OpenJS.NodeJS.22`, so the agent upgrades within the same 22 line (`winget upgrade --id OpenJS.NodeJS.22`, 22.11.0 -> 22.23.4), which meets the 22.13+ requirement without a major Node change.
