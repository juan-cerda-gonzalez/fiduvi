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

## Multi-species pet generator (change `multispecies-pet-generator`, PET-002)

The pet is built from programmatic Three.js primitives (sphere, cone, cylinder); there are no GLB assets. Two species exist: **wolf** and **fox**.

`PetConfig` (pure data, `domain/petConfig.ts`):

| Field | Values |
|---|---|
| `speciesId` | `'wolf'` \| `'fox'` |
| `bodyColor` | hex string from the shared `PET_COLORS` palette |
| `eyeColor` | hex string from the same `PET_COLORS` palette |
| `eyeSize` | `'normal'` \| `'large'` |
| `earSize` | `'small'` \| `'large'` (relative to each species' ear proportion) |

Behavior:

- Species defaults live in `PET_SPECIES` (`domain/petSpecies.ts`): wolf starts with a Blue body and Yellow eyes, fox with an Orange body and Green eyes. Defaults apply only to the initial config and to validation fallbacks.
- `switchSpecies(config, speciesId)` changes only the species and keeps every customization.
- `validatePetConfig(input: unknown)` returns a complete normalized config plus the issues found, and never throws. `PetCanvas` normalizes its config with it and warns about issues only in development (`__DEV__`).
- Color and size changes update existing materials and mesh scales in place; no geometry or material is created or disposed. A species model creates its geometries and materials once and disposes them on unmount (`useDisposable`). The canvas is never remounted when options change.
- The initial view is a three-quarter yaw (0.6 rad) so muzzle, ears and tail are visible before the first drag.
- The pet configuration is not persisted, so `docs/data-model.md` has no entry for `PetConfig`.

### Adding a species

1. Add its id to `SPECIES_IDS` and a definition to `PET_SPECIES` in `domain/petSpecies.ts` (defaults, supported option values, proportions, fixed accent colors).
2. Create `rendering/species/<Name>Model.tsx`, usually a thin wrapper around `ProceduralPetModel` with the new definition.
3. Register it in `rendering/speciesModelRegistry.ts`.

`PetScene` and `PetCanvas` do not change; tests fail if a defined species has no registered model, or if either file imports `rendering/species/` or names a species.

### PET-002 validation evidence

| Platform | Runtime | Result |
|---|---|---|
| Automated | Jest (jest-expo), 124 tests | PASS: domain contracts, validation, species switching, registry, layout, resource disposal, UI components, architecture boundaries |
| Static | `npx tsc --noEmit`, `npx expo lint`, `npx expo install --check`, `npx expo-doctor` | PASS (2026-10-19; `three` still pinned to 0.170.0, no dependency added) |
| Web (development only) | Expo web, headless Chromium, 390x844 viewport | PASS: wolf and fox render, species switching, body and eye color, eye size and ear size apply to both species, customization is kept across a switch, no console errors. Visual review: muzzle, ears and tail differ between species. Does NOT count as device validation |
| E2E | none | Maestro and Detox are not configured in this project, so there is no automated end-to-end flow; device validation is the end-to-end evidence |
| iOS (Expo) | physical device, 2026-10-19, reported by the user | Reported working well in Expo. Device model, OS version, runtime (Expo Go or development build) and the itemized checks of task 7.1 were not provided, so this is a general confirmation, not a complete record |
| Frame rate | iOS | **NOT MEASURED**: no 30 s sustained-rate measurement was taken; the user reported it works well, which is a subjective observation only |
| Android | none | **NOT VALIDATED**: no physical Android device is available; risk accepted by the user on 2026-10-19. No Android result is reported as passed |

## Architecture

```text
src/features/pet/
├── domain/                          # pure TypeScript, no three / react-native
│   ├── petConfig.ts                 # PetConfig, createDefaultPetConfig, switchSpecies
│   ├── petPalette.ts                # PET_COLORS (body and eyes), hex validation
│   ├── petSpecies.ts                # species ids, option values, PET_SPECIES definitions
│   └── petConfigValidation.ts       # validatePetConfig (normalization + issues)
├── rendering/                       # Canvas, scene, models (three / R3F)
│   ├── PetCanvas.tsx                # Canvas + gesture + render loop paused when the app is inactive
│   ├── PetScene.tsx                 # lights + display group, driven by props (PetConfig, PetRotation)
│   ├── PetModel.tsx                 # resolves the species model through the registry
│   ├── speciesModelRegistry.ts      # speciesId -> model component (extension point)
│   ├── species/                     # WolfModel, FoxModel (thin wrappers over ProceduralPetModel)
│   ├── parts/                       # shared PetBody, PetHead, PetEar, PetEye, PetLeg, PetTail, PetChest
│   │   └── petResources.ts          # unit geometries and materials, created once, color updated in place
│   ├── petLayout.ts                 # pure part transforms from species proportions and size options
│   ├── useDisposable.ts             # creates a resource once and disposes it on unmount
│   ├── petRotation.ts               # mutable rotation state (Y rotation, X tilt clamped, initial yaw)
│   └── usePetRotation.ts            # pan gesture (react-native-gesture-handler)
├── components/                      # UI only, 44x44 pt accessible controls
│   ├── PetCustomizationPanel.tsx    # species, body color, eye color, eye size, ear size
│   ├── SpeciesSelector.tsx, OptionToggle.tsx, SegmentedControl.tsx, ColorPicker.tsx
└── index.ts                         # public API of the module
```

Boundary rules (enforced by `src/features/pet/__tests__/architectureBoundaries.test.ts`):

- `domain/` MUST NOT import `three` or `react-native`.
- `rendering/` MUST NOT import storage, services, store, API or business-logic modules; it receives everything through props.
- `PetScene.tsx` and `PetCanvas.tsx` MUST NOT import `rendering/species/` or name a species id.

## Extension points (not implemented yet)

- **GLB models:** register a GLB-based component under an existing or new species id in `speciesModelRegistry.ts`; it must accept `{ config: PetConfig }`. Define the asset contract (rig, naming, skinning, animation clips) first. When bundling `.glb` files, merge Metro `assetExts` with the Expo defaults instead of overwriting them.
- **Animations, accessories, evolutions:** extend `PetConfig` in `domain/` and consume it in `rendering/`.
- Rotation is applied through a mutable object read in `useFrame`, never through per-frame React state.

## Licenses of the 3D dependencies

`three` (MIT), `@react-three/fiber` (MIT), `expo-gl` (MIT), `react-native-gesture-handler` (MIT). Verify with `npm ls` and each package's `LICENSE` before release.
