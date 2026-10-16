# FIDUVI Mobile

Expo + React Native + TypeScript app for FIDUVI, a gamified fitness app with an evolving 3D virtual pet.

## Commands

```bash
npm install
npx expo start            # add --clear after dependency changes, --tunnel if the LAN blocks the device
npx expo start --web      # development only, does NOT count as device validation
npx tsc --noEmit
npx expo lint
npm test
npx expo install --check
npx expo-doctor
```

`npx expo install` fails on this Windows setup (`spawn npm ENOENT`); install with `npm install` using the versions in `node_modules/expo/bundledNativeModules.json`.

## 3D stack proof of concept (change `init-project`, task 2.2)

**Decision: GO on iOS (Expo Go).** The 3D stack is validated for iOS only; Android is NOT VALIDATED.

| Item | Value |
|---|---|
| Expo SDK / expo | ~57.0.30 |
| React / React Native | 19.2.3 / 0.86.3 |
| three | **0.170.0 (pinned exact)** |
| @react-three/fiber | ^9.8.2 (import path `@react-three/fiber/native`) |
| expo-gl | ~57.0.2 |
| react-native-gesture-handler | ~2.32.0 |

**Results**

| Platform | Runtime | Result |
|---|---|---|
| iOS | Expo Go on iPhone 12 Pro Max (iOS 26.6.2) | PASS: cube renders, one-finger drag rotates it |
| Web | Chrome headless (development only) | PASS: cube renders, mouse drag rotates it, no console errors |
| Android | none | NOT VALIDATED: no physical device available |

**Known issue:** `three@0.186.1` fails on iOS in Expo Go at module load (`TypeError: undefined is not a function` when requiring `three`), which also breaks `@react-three/fiber/native`. `three@0.170.0` works. Root cause not investigated; keep `three` pinned until a newer version is verified on a device.

**Approved risk:** iOS was validated in Expo Go instead of a development build (see `openspec/changes/init-project/design.md`, decisions 8 and 9).

**Pet viewer device check (iPhone 12 Pro Max, iOS 26.6.2, Expo Go, 2026-10-15), manual observation:**

| Check | Result |
|---|---|
| Pet renders (body, two eyes, two ears) | PASS |
| Color change from the six swatches | PASS: instant, no visible flicker |
| Horizontal drag | PASS: full 360° rotation around Y |
| Vertical drag | PASS: tilt is clamped to ±0.5 rad (about 29°) by design |
| Background then foreground | PASS: the app returned showing the pet in the same state |
| Fluidity while rotating | PASS: subjectively smooth; frame rate NOT measured |

**Not verified yet:** measured sustained frame rate (30 s rotation, target ≥ 30 fps), scene teardown/disposal on unmount, graphics-context-loss recovery, and everything on Android. These remain open in tasks 4.3 and 6.x.

## Architecture

```text
src/features/pet/
├── domain/petConfig.ts          # PetConfig, approved palette, validation (pure TypeScript)
├── rendering/                   # Canvas, scene, placeholder pet, rotation (three / R3F)
│   ├── PetCanvas.tsx            # Canvas + gesture + render loop paused when the app is inactive
│   ├── PetScene.tsx             # lights + pet, driven by props (PetConfig, PetRotation)
│   ├── PlaceholderPet.tsx       # body, eyes, ears built from primitives
│   ├── petRotation.ts           # mutable rotation state (Y rotation, X tilt clamped)
│   └── usePetRotation.ts        # pan gesture (react-native-gesture-handler)
├── components/ColorPicker.tsx   # UI only, 44x44 pt accessible swatches
└── index.ts                     # public API of the module
```

Boundary rules (enforced by `src/features/pet/__tests__/architectureBoundaries.test.ts`):

- `domain/` MUST NOT import `three` or `react-native`.
- `rendering/` MUST NOT import storage, services, store, API or business-logic modules; it receives everything through props.

## Extension points (not implemented yet)

- **GLB models:** replace `PlaceholderPet` with a component exposing the same props (`bodyColor`). Define the asset contract (rig, naming, skinning, animation clips) first. When bundling `.glb` files, merge Metro `assetExts` with the Expo defaults instead of overwriting them.
- **Animations, accessories, evolutions:** extend `PetConfig` in `domain/` and consume it in `rendering/`.
- Rotation is applied through a mutable object read in `useFrame`, never through per-frame React state.

## Licenses of the 3D dependencies

`three` (MIT), `@react-three/fiber` (MIT), `expo-gl` (MIT), `react-native-gesture-handler` (MIT). Verify with `npm ls` and each package's `LICENSE` before release.
