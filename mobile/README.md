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

## GLB pet models (change `pet-3d-glb-models`, PET-003)

The renderer can now load authored GLB models. The procedural wolf and fox from PET-002 are **kept** as the fallback and as a regression reference; both species are still registered as `procedural` until the GLB path is proven on a device.

### Progress states (tracked separately)

| State | Status (2026-10-20) |
|---|---|
| A. Technical pipeline implemented | **Implemented and unit tested** (loader, contract, validator, binder, cache, registry, framing). Device proof of the texture path pending |
| B. Provisional model integrated | **Generated with Blender** (`assets/models/pets/provisional/`), validated against the contract in Jest and **bundled by Metro**; the fox GLB is the default fox (`ENABLE_GLB_FOX = true` since 2026-10-20) and was **rendered on an iPhone in Expo Go**; Android NOT VALIDATED; the toy-style fox (seamless merged skin, about 18.5k triangles, design approved on 2026-10-21, 22-bone rig without clips) is **not yet re-run on the iPhone**; the toy-style wolf (seamless skin, about 20.5k triangles, same rig) is the default wolf (`ENABLE_GLB_WOLF = true` since 2026-10-21, after the user reported on an iPhone that the movement works and everything looks right; **user-reported, no report text or screenshot**); neither is the final art |
| C. Final professional model integrated | **Blocked (art)**: fox first, then wolf; no artist assigned, no committed date |
| D. Mobile validation completed | **Pending**: device models not identified; iOS and Android **NOT VALIDATED** for GLB |

**Professional visual objective: NOT MET.** The provisional models are toy-style, script-built pipeline models (smooth ellipsoids, rigged), not final character art. The concept images (`zorro.jpg`, `lobo.jpg`) are references, not assets, and are not in the repository (origin and license unconfirmed).

### How it works

- `domain/petModelContract.ts` defines the asset contract (material ids `mat_body`, `mat_eye`, optional region materials; bipedal node names; morph targets `eyeSize_large` and `earSize_large`). The full specification is `docs/pet-model-production-spec.md`.
- `rendering/glb/loadPetModel.ts` resolves the bundled GLB with `expo-asset`, reads it from the local file and parses it with `GLTFLoader.parse`. No network access, no new dependency.
- `rendering/glb/validatePetModel.ts` checks a model against the contract and never throws; it also detects which options the model can represent (morph targets).
- `rendering/glb/petModelCache.ts` parses each asset once, clones the scene and the materials per instance and disposes materials on unmount; geometries and textures are disposed with the last instance.
- `rendering/glb/applyPetConfig.ts` applies `PetConfig` by name: body and eye color to `mat_body` and `mat_eye` only, eye and ear size through morph targets. Nothing is created or disposed on a change.
- `rendering/glb/GlbPetModel.tsx` shows nothing while loading, renders the model scaled to a fixed height, and renders the species' procedural fallback if the GLB fails to load or validate (issues are logged only in `__DEV__`).
- `PetModel` keeps the previous species visible while the next one loads and swaps when the new one is ready.
- `speciesModelRegistry.ts` maps each species to a descriptor (`procedural` or `glb`); `metro.config.js` adds `glb` to the Expo default `assetExts`.

### Adding a GLB species

1. Add the definition in `domain/petSpecies.ts` (`proportions` and `accentColors` are optional and only used by procedural models).
2. Add the conforming GLB and its record in `assets/models/pets/licenses.json` (a test fails without a complete record).
3. Add one `glb` descriptor in `rendering/speciesModelRegistry.ts`.

### Provisional models

`tools/blender/generate_provisional_pets.py` builds `pet_provisional_fox.glb` and `pet_provisional_wolf.glb` in Blender 5.2 (installed with `winget install BlenderFoundation.Blender`): bipedal hierarchy, UV-mapped geometry, named materials, eye and ear shape keys (exported as morph targets) and an embedded neutral 64x64 PNG on `mat_body`. Regenerate from `mobile/`:

```bash
"C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" --background --python tools/blender/generate_provisional_pets.py -- assets/models/pets/provisional
```

The wolf GLB is the toy-style wolf from the approved design (an original interpretation of `lobo.jpg` traits, not a copy; Q7 still open). Its descriptor is registered behind `ENABLE_GLB_WOLF`, **`true`** since 2026-10-21 (user-reported device check, see the results table); set it to `false` to revert to the procedural wolf. The box wolf fixture was removed. The first export of the script had no UV coordinates (the PNG would not have mapped); a test now requires `TEXCOORD_0` on every mesh that uses `mat_body`.

### Fox GLB activation gate

`rendering/glbAssets.ts` references the fox GLB with a static `require` (so Metro bundles it) and `createSpeciesModelDescriptors` builds the GLB fox descriptor, and `ENABLE_GLB_FOX` in `rendering/glbFeatureFlags.ts` is **`true`** since 2026-10-20, after the iPhone checklist below passed (results table). Set it to `false` to revert to the procedural fox. If the GLB fails to load or validate, the procedural fox is rendered and the cause is logged (`__DEV__`).

### Reading the local file (not assumed)

`fetch(localUri)` is not assumed to work in Expo Go. `rendering/glb/readLocalFile.ts` tries `expo-file-system` (`new File(uri).arrayBuffer()`), then `fetch`, then `THREE.FileLoader` (patched by `@react-three/fiber/native`), keeps every failed attempt with its error and checks the GLB header. The diagnostics screen runs **each** strategy separately so the device shows which ones work; the default order is changed from that evidence.

### Temporary diagnostics screen

In development builds the home screen shows a "GLB diagnostics (temporary)" link (route `/pet-diagnostics`, hidden when `__DEV__` is false). It shows the load report with the real error of the failing step, each read strategy, the validation result, the embedded PNG decoded by React Native `Image`, the provisional model rendered through the production path with touch rotation, body color buttons (the chest and tail tip must not change), whether the procedural fallback is active, and a **Share report** button. Remove the screen and link after the evidence is recorded.

### How to run the iPhone test in Expo Go

1. On the PC, in `mobile/`: `npx expo start` (iPhone and PC on the same Wi-Fi; if the iPhone cannot connect, use `npx expo start --tunnel`).
2. Open **Expo Go** on the iPhone and scan the QR code (Camera app on iOS 16+, or the Expo Go scanner). Wait for the bundle to load.
3. On the home screen tap **GLB diagnostics (temporary)**.
4. Wait about 5 seconds for **3D: ready** (or **FALLBACK**). With "Provisional fox" selected, check and note each item:
   - The 3D model is the toy-style fox: orange body, cream chest, muzzle and cheeks, dark paws, cream-tipped tail, visible neck. **The body must show a fine noise/grain pattern** (the PNG texture).
   - The "Embedded PNG" thumbnail shows a light grey noise square, and the report says `React Native Image: loaded`.
   - Drag one finger over the 3D area: the model rotates.
   - Tap the body color buttons: the body color changes but the chest and tail tip stay white, and the grain stays visible.
5. Tap **Share report** and send the text to yourself (Notes, Messages, AirDrop), or long-press the report text and copy it. Paste it in the chat. Also send a screenshot of the 3D area.
6. Tap **Provisional wolf** and repeat steps 4 and 5 (slate-blue toy-style wolf, blue eyes, pink inner ears). Its gate `ENABLE_GLB_WOLF` is open; this screen loads the file directly.
7. To see the **fallback**: nothing to do if it fails on its own. The report then starts with `RESULT: FAIL`, names the failing step and error, and shows a procedural fox instead of the boxy model.

Where the real errors appear: (a) the **Report** block of the screen (long-press to copy), (b) **Share report**, (c) the Metro terminal on the PC (`console.warn` lines starting with `Pet GLB model rejected`), (d) shake the phone, Expo Go menu, "Open JS debugger" if you need console output.

### PET-003 validation evidence

Evidence is kept in three separate levels. A level never stands in for another.

**Level 1 - Unit and static checks (2026-10-20, Windows, Node 22.11)**

| Check | Result |
|---|---|
| Jest (`npx jest`) | 28 suites, 272 tests: PASS |
| `npx tsc --noEmit`, `npx expo lint` | PASS |
| `npx expo install --check`, `npx expo-doctor` | PASS (18/18 checks); no dependency added; `three` still **0.170.0** |
| Blender-built GLBs against the contract (parsed with `GLTFLoader` in Node, textures stubbed) | PASS for fox and wolf, including `TEXCOORD_0` on every textured mesh |
| Read strategies, load report, timeout, fallback, gate, diagnostics helpers (all with injected fakes) | PASS; **none of this proves behavior on a device** |

**Level 2 - Metro bundling (`npx expo export --platform ios`, 2026-10-20)**

| Check | Result |
|---|---|
| Command | `CI=1 npx expo export --platform ios --output-dir <scratch>` (entry `expo-router/entry.js`, 1651 modules, 5.9 MB Hermes bundle) |
| Assets listed by Metro | `assets\models\pets\provisional\pet_provisional_fox.glb (28KB)` and `...wolf.glb (28KB)`: **PASS, both `.glb` are bundled** |
| Byte check | Exported file names are the MD5 of the content: `52b06f026c56ccf44ff8edb9c9a8f5b0` (fox) and `bc221ad087355b3bc868cf656c7a9614` (wolf) equal `md5sum` of the source files: PASS |
| `assetExts` | Test confirms `glb` is appended once and every Expo default extension is kept: PASS |

**Level 3 - Physical device (Expo Go)**

| Check | Result |
|---|---|
| iPhone run 1: GLB load | **FAILED**, fallback shown. Real errors: `parse failed: Cannot read property 'match' of undefined` (`navigator.userAgent` is undefined in Hermes, read by `GLTFLoader`) and `ReferenceError: Property 'ProgressEvent' doesn't exist` (`FileLoader`). Fixed in `glb/hermesGlobals.ts` with a unit test; not yet re-run on the device |
| iPhone run 2: GLB load | Parse now passes (no fallback warning). **Embedded texture FAILED**: four `THREE.GLTFLoader: Couldn't load texture data:image/png;base64,...` errors; `GLTFLoader` hides the cause. Recording of the real cause added (`glb/textureErrorRecorder.ts`, shown as `Texture decode:` in the diagnostics report); the decode fix is pending |
| iPhone run 3 (2026-10-20, iPhone 12 Pro Max, iOS 26.6.2, Expo Go) | **PASSED** (reported by the user from the device; screenshot `test3d.png` and report text): `resolve-asset` ok, `read-file` ok via `expo-file-system` (28124 bytes), `parse` ok, `Texture decode: ok`, validation no issues, procedural fallback not active; embedded `image/png` 6095 bytes, `React Native Image: loaded`; grain texture visible on the model; one-finger rotation works; body color change affects only the body; `RESULT: PASS`. The wolf fixture was not reported |
| iPhone run 4 (2026-10-21): stylized provisional fox | **PARTIAL PASS** (screenshots from the user): `RESULT: PASS`, `read-file` ok via `expo-file-system` (426712 bytes), `parse` ok (20 ms), `Texture decode: ok`, 3D ready, fallback not active; green body color applied without changing chest, inner ears, paws or tail tip. The wolf box fixture also passed (27316 bytes, embedded `image/png` 5197 bytes, `React Native Image: loaded`). **Not confirmed yet:** rotation, eye and ear size morphs, the main screen, frame rate and memory |
| iPhone check 5 (2026-10-21): seamless fox and wolf | **USER-REPORTED, partial**: the user reported that the touch movement works and, later, that everything looks right and asked to activate the wolf GLB. No report text, screenshot, frame rate or memory figure was provided. Android NOT VALIDATED |
| Which read strategy works in Expo Go | All three worked on the iPhone: `expo-file-system` 1 ms, `fetch` 3 ms, `three-file-loader` 16 ms (28124 bytes each). `expo-file-system` stays first in the order. Android: unknown |
| Frame rate, load time and memory | **NOT MEASURED** |
| Android | **NOT VALIDATED**: no physical Android device; no Android result is claimed |

### TDD evidence

Part of PET-003 was **not** developed red-first: the validator, binder, cache, loader hook and species descriptors were written together with their tests, so no red run exists for them (only two defects were caught afterwards by tests: the per-mesh material cloning and the missing `Pet` root; the missing UV coordinates were found by inspecting the first Blender export). No red phase is claimed for that work. The continuation (read strategies, load report, GLB fox gate, embedded-image extraction, diagnostics report, `onStatusChange`, diagnostics link) was written test-first, and each test file was run before its implementation and failed because the module or behavior did not exist.

### Performance measurement procedure

On each device record: model, OS version, available memory, runtime (Expo Go), cold load time of each GLB, whether textures render, frame rate while rotating for 30 s (target at least 30 fps, a hypothesis), and the effect of changing colors and sizes. Budgets in `docs/pet-model-production-spec.md` are hypotheses until these are measured.

### Limitations and next steps

- Run the texture spike on a physical device in Expo Go; if embedded textures cannot be decoded, document the limitation and ask for approval before any development build.
- Register the provisional GLBs as `glb` descriptors once the spike passes (the procedural fallback protects the app meanwhile).
- Deliver the final fox then wolf models from Blender (art dependency), then remove the procedural implementation in a later change.

## Architecture

```text
src/features/pet/
├── domain/                          # pure TypeScript, no three / react-native
│   ├── petConfig.ts                 # PetConfig, createDefaultPetConfig, switchSpecies
│   ├── petPalette.ts                # PET_COLORS (body and eyes), hex validation
│   ├── petSpecies.ts                # species ids, option values, PET_SPECIES definitions
│   ├── petModelContract.ts          # GLB asset contract (material ids, node names, morph targets)
│   └── petConfigValidation.ts       # validatePetConfig (normalization + issues)
├── rendering/                       # Canvas, scene, models (three / R3F)
│   ├── PetCanvas.tsx                # Canvas + gesture + render loop paused when the app is inactive
│   ├── PetScene.tsx                 # lights + display group, driven by props (PetConfig, PetRotation)
│   ├── PetModel.tsx                 # resolves the species model through the registry
│   ├── speciesModelRegistry.ts      # speciesId -> descriptor (procedural or glb) -> model component
│   ├── speciesModelProps.ts         # props shared by every species model (config, onReady, visible)
│   ├── glb/                         # GLB loading: loader, validator, cache, binder, GlbPetModel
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
- `PetScene.tsx`, `PetCanvas.tsx` and `PetModel.tsx` MUST NOT import `rendering/species/` or name a species id; `rendering/glb/` follows the same rule.

## Extension points (not implemented yet)

- **GLB models:** implemented by PET-003 (see above); add a `glb` descriptor in `speciesModelRegistry.ts`. Still not implemented: animation clips, body-shape morph targets, textured-model device proof.
- **Animations, accessories, evolutions:** extend `PetConfig` in `domain/` and consume it in `rendering/`.
- Rotation is applied through a mutable object read in `useFrame`, never through per-frame React state.

## Licenses of the 3D dependencies

`three` (MIT), `@react-three/fiber` (MIT), `expo-gl` (MIT), `react-native-gesture-handler` (MIT). Verify with `npm ls` and each package's `LICENSE` before release.
