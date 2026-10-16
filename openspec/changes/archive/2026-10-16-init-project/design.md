## Context

FIDUVI has no mobile code yet. `docs/frontend-standards.md` defines the React Native + Expo standard and treats Three.js, React Three Fiber (R3F) native and Expo GL as candidates behind a decision gate: a device PoC on iOS and Android is required before committing to a production 3D architecture. Note: `openspec/config.yaml` still describes a backend stack (Express, Prisma); this change is mobile-only and follows `docs/frontend-standards.md`.

Constraints: free and open-source tools only; Android and iOS; no business logic, persistence or network in this story.

## Goals / Non-Goals

**Goals**
- Working Expo + TypeScript app showing a rotatable, recolorable placeholder pet on both platforms.
- Validated (or explicitly rejected) 3D stack, with recorded versions and device evidence.
- Module boundaries that let GLB models, animations, accessories and evolutions be added later without refactoring the scene.

**Non-Goals**
- GLB loading, animations, accessories, evolutions, persistence, backend, authentication, health tracking.
- Final visual design of the pet.

## Decisions

1. **Project location: `mobile/` at repo root.** Keeps `backend/` untouched. Alternative: repo root app, rejected because it mixes tooling with the backend.
2. **Expo SDK: latest stable compatible set, resolved at creation time.** Installed with `npx expo install`; checked with `npx expo install --check` and `npx expo-doctor`. Exact versions are recorded in `mobile/README.md`.
3. **Development build, not Expo Go.** Required by the standard for graphics/native modules.
4. **3D stack: `three` + `@react-three/fiber` (native entry) + `expo-gl`.** Confirm the import path for the installed R3F major version (`@react-three/fiber/native` vs `@react-three/native`). Alternatives if the PoC fails: 2D fallback or a native engine, with approval.
5. **Feature structure** (`mobile/src/features/pet/`):
   - `domain/petConfig.ts`: `PetConfig { bodyColor }`, palette, defaults, color validation. Pure TypeScript; imports neither `three` nor `react-native`.
   - `rendering/`: `PetCanvas.tsx` (Canvas, lights, lifecycle), `PetScene.tsx` (receives `PetConfig` via props), `PlaceholderPet.tsx` (primitives), `usePetRotation.ts` (gesture).
   - `components/ColorPicker.tsx`: UI only.
   - `index.ts`: public API.
   `rendering/` imports nothing from storage, services or business logic. Enforced by an ESLint `no-restricted-imports` rule plus a test.
6. **Rotation via ref mutation in `useFrame`**, not React state per frame. Gesture: one-finger horizontal drag rotating the Y axis (X clamped). Gesture library choice (`react-native-gesture-handler` vs `PanResponder`) is decided in the PoC.
7. **Color change by updating the material color on a stable material instance**; no scene remount.
8. **Extension points** (documented, not implemented): `PlaceholderPet` is replaceable by a GLB-based model component with the same props contract; `PetConfig` is extensible with accessories and stage; Metro `assetExts` must be merged with Expo defaults, never overwritten.
9. **State**: local `useState` for `PetConfig` in the home screen; no global store.

## Risks / Trade-offs

- [R3F native or Expo GL incompatible with the chosen SDK] → PoC first; go/no-go; documented fallback.
- [Frame rate below 30 fps on mid-range devices] → minimal draw calls, reuse geometry/material, cap pixel ratio; measure and record.
- [Graphics context loss on background/foreground] → pause render loop when inactive, test lifecycle on devices.
- [Gesture conflicts with overlay UI] → dedicated gesture area; checked in smoke test.
- [Only simulators available] → mark as "not validated" per the "no false green" rule; do not claim the gate passed.

## Security and Observability

No permissions requested, no network calls, no user data collected. No logging of sensitive data. Dev-only console diagnostics for the PoC must be removed before completion.

## Test Strategy

- Jest: `domain/` logic (palette, defaults, validation).
- React Native Testing Library: `ColorPicker` emits the selected color; scene receives props (R3F and `expo-gl` mocked).
- ESLint rule / test for the boundary: no business-logic imports in `rendering/`; no `three`/`react-native` in `domain/`.
- Device smoke tests (iOS + Android, one physical device each): render, rotate, recolor, background/foreground, teardown, frame rate. Jest and snapshots do not validate 3D rendering.

## Deployment / Environment

Development builds via `npx expo run:android` / `npx expo run:ios` (iOS needs macOS + Xcode) or EAS cloud builds. No release build in this change.

## Migration Plan

Not applicable (new project). Rollback: remove `mobile/`.

## Open Questions

Resolved:
1. Location: `mobile/` is approved.
2. Target platforms: Android and iOS. Support phones from 2020 onward on Android (Android 10+ covers them) and the minimum iOS version of the chosen Expo SDK (currently supported iOS versions up to the latest).
3. Gesture approach: `react-native-gesture-handler` is the default; confirmed in the PoC.
4. Palette (approved): coral `#FF6B6B`, orange `#FF9F43`, yellow `#FECA57`, green `#1DD1A1`, blue `#54A0FF`, purple `#A55EEA`.
5. Minimum OS: Android 10 (API 29) or the Expo SDK minimum if higher; iOS: the Expo SDK minimum.

Still open:
6. `docs/openspec-tasks-mandatory-steps.md` now exists but is empty (0 bytes). Its content must be written; until then the mobile task steps derive from `CLAUDE.md` section 6 and `docs/frontend-standards.md`.
7. Validation devices: iPhone 12 Pro Max (iOS version to be recorded) is available. No physical Android device yet, so Android physical validation is NOT VALIDATED until one is available; an Android emulator may be used for development only.
8. iPhone build path (decided): the dev machine is Windows, so an iOS development build would require EAS Build plus a paid Apple Developer account. Decision: validate on the iPhone with **Expo Go** (free, bundles `expo-gl`; same Wi-Fi + QR, or `--tunnel`). This deviates from the standard's development-build rule and is recorded as an **approved risk**; a development build is deferred until native modules beyond Expo Go are needed. The Expo Go SDK version MUST match the project SDK.
9. Web (decided): `npx expo start --web` (with `react-native-web`) is a **development-only** platform for fast iteration and Jest-adjacent checks. It does NOT count as device validation: gestures, performance and lifecycle remain NOT VALIDATED until verified on a physical device.
