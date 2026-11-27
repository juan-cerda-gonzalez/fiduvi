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

`npx expo install` fails on this Windows setup (`spawn npm ENOENT` on SDK 57, `ERESOLVE` on SDK 58 because it updates packages one by one); install with one `npm install` using the versions in `node_modules/expo/bundledNativeModules.json`. Never use `--force` or `--legacy-peer-deps`.

Requires Node.js 22.13+ (22 line), 24.3+ (24 line) or 26+ (Expo SDK 58). `npx expo start --tunnel` needs `expo login` on SDK 58; `npx expo start --tunnel ngrok` keeps the legacy tunnel.

## Expo SDK 58 (change `upgrade-expo-sdk-58`, 2026-10-30)

The iPhone's Expo Go from the App Store supports only SDK 58, so the project moved from SDK 57. Behavior is unchanged.

| Item | SDK 57 | SDK 58 |
|---|---|---|
| expo | 57.0.30 | **58.0.23** |
| React / React Native | 19.2.3 / 0.86.3 | **19.3.0 / 0.88.1** |
| react-native-gesture-handler | 2.32 | **3.3.0** |
| react-native-reanimated / worklets | 4.5.1 / 0.10.1 | 4.7.1 / 0.13.0 |
| expo-gl / expo-asset / expo-file-system | 57.0.x | 58.0.4 / 58.0.20 / 58.0.13 |
| three / @react-three/fiber | 0.170.0 / 9.8.2 | **0.170.0 / 9.8.2 (unchanged)** |
| Jest / Testing Library | 29.7 / 13.3 (`react-test-renderer`) | 30.5 / 14.1 (`test-renderer` 1.3) |
| Node.js (development machine) | 22.11.0 | 22.23.4 |

Upgrade notes:
- `usePetRotation` uses the Gesture Handler 3 hook `usePanGesture({ runOnJS: true, onBegin, onUpdate })`; the callbacks still run on the JS thread because `PetRotation` is read in `useFrame`.
- Testing Library 14 is async: `await render(...)`, `await renderHook(...)`, `await fireEvent.press(...)`. Four R3F tests still use `react-test-renderer` 19.3.0 directly (deprecated upstream; moving them to `test-renderer` is a follow-up).
- Expo Router: no custom navigator and no `expo-router/react-navigation` import, so the reworked navigation core needs no code change; `web.output` stays `"static"`.
- `npm audit --omit=dev` (2026-11-05, after the patch update): 22 findings (21 moderate, 1 low, no high), through `glob`, `minimatch` and `deepmerge`; the only npm fixes are major downgrades (`expo` 52, `jest` 29), so none is applied.
- `testTimeout` is 30 s in `jest.config.js`: parallel full runs exceeded the default 5 s on the first test of a suite, which pays for lazy module loading (2026-11-05).

Evidence (2026-11-05, after updating the 10 packages `expo install --check` reported):

| Level | Check | Result |
|---|---|---|
| 1 | Jest 36 suites / 428 tests, `tsc`, `expo lint` | PASS. One full run reported 2 failed suites with all 428 tests passing, right after the dependency update and during a parallel `expo export`; the message was not captured and it did not reproduce in the next 4 full runs (one with a cold cache, one with a cold cache and a parallel export), so the cause is **not identified** |
| 1 | `expo install --check`, `expo-doctor` | PASS (up to date, 20/20) |
| 2 | `expo export --platform ios` | PASS: 1756 modules, Hermes bundle 5.5 MB, the 3 GLBs bundled with MD5 equal to the sources |
| 3 | iPhone, Expo Go SDK 58: app opens, species switching, customization, rotation, `/pet-diagnostics` (provisional fox, professional fox display/bind, wolf) with `RESULT: PASS` and `Texture decode: ok` | **PARTIAL (2026-11-09)**, iPhone 12 Pro Max, iOS 26.6.2, Expo Go SDK 58, user statement (no report text or screenshot): the app bundles and opens, and the professional fox passes its 8 checks (see PET-004 below). Species switching, the provisional fox and the wolf on SDK 58 are **not confirmed** |
| 3 | Android | **NOT VALIDATED** (no device) |

Device run on SDK 58: close every terminal opened before the Node upgrade, then from `mobile/` run `npx expo start --clear` (same Wi-Fi as the iPhone; otherwise `npx expo login` and `npx expo start --tunnel`, or `npx expo start --tunnel ngrok`). Scan the QR code with the iPhone camera, then check the home screen and the diagnostics screen as described in the PET-004 section below.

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

## Professional FIDUVI fox (change `professional-fox-model`, PET-004)

The professional fox `assets/models/pets/fox/pet_fox.glb` is built by `tools/blender/generate_fiduvi_fox.py` from the reference sheet `docs/reference/pet-004/` (see `tools/blender/README.md` to regenerate it). The gate `ENABLE_PROFESSIONAL_FOX` was opened on 2026-11-09, so the main screen shows the professional fox, and its license record is `provisional: false`. Rollback: set the gate to `false` to go back to the provisional fox GLB (`ENABLE_GLB_FOX = false` forces the procedural fox).

| State | Status |
| --- | --- |
| A. Pipeline extensions (contract v2, display pose, palette, gate, diagnostics) | Implemented and unit tested |
| B. Professional fox GLB | Generated (v14: softer color borders, continuous limbs and a visible neck after user feedback), bundled, **gate open** |
| C. Art approval by the user | **Approved 2026-11-05** (user statement, v14, renders in `docs/evidence/pet-004/`) |
| D. iPhone validation in Expo Go | **PASS 2026-11-09** on iOS (user statement, see Level 3 below); Android NOT VALIDATED (no device) |

The professional visual objective for the fox is **MET** (2026-11-09) on iOS. The wolf stays **NOT MET**.

### How to test the professional fox on the iPhone (Expo Go)

1. On the PC, in `mobile/`: `npx expo start` (same Wi-Fi; otherwise `npx expo start --tunnel`). Scan the QR code with the iPhone and wait for the bundle.
2. On the home screen tap **GLB diagnostics (temporary)**. **Professional fox** is selected by default.
3. Wait for **3D: ready** (not FALLBACK) and check:
   - The fox stands in the **relaxed pose** (arms down along the body, head slightly tilted, tail to one side): orange body with fur grain, cream chest, face and tail tip, dark ear tips, forearms, lower legs and paws, teal eyes with highlights, open smile.
   - Drag one finger over the 3D area: it rotates.
   - Tap the body color buttons: only the orange fur changes; chest, face, tail tip, ear tips and paws keep their colors.
   - Tap the **eye color** swatches: only the irises change. Set **Eye size** to Large: iris, pupil, highlights, lash line and eyelid grow together, and the pupil stays visible. Set **Ear size** to Large: both ears grow.
   - Tap **Bind pose (A)**: the arms open to 45 degrees (technical rig pose, never shown in the app); tap **Display pose** to return.
4. In the report check `RESULT: PASS`, `Texture decode: ok`, `Pose: display (Pose_Display)` and no `- pose:` lines. `display requested, NOT applied` means that the model has no pose clip: normal for the provisional models, a failure for the professional fox.
5. Tap **Share report** and paste the text in the chat, and send screenshots of the front and of a rotated view. Note how smooth the rotation feels for about 30 seconds (frame rate is not measured automatically).
6. Optional: tap **Provisional fox** to compare with the current model.

### PET-004 validation evidence

**Level 1 - Unit and static checks (2026-11-05, v14)**

| Check | Result |
| --- | --- |
| Jest | 36 suites, 441 tests: PASS |
| `npx tsc --noEmit`, `npx expo lint` | PASS |
| Professional fox GLB (Node parse) | PASS: validator, 12 region materials with the reference colors, proportions, neck clearance, 23,970 triangles, 1.34 MB, smooth color borders, limb radius profile, one 512x512 fur texture, 22 bones in an A-pose, morphs `eyeSize_large` / `earSize_large` / `blink` at 0, `Pose_Display` relaxes the arms, seamless skin, body color changes only `mat_body` |
| `npx expo install --check`, `npx expo-doctor` | 17/18 on 2026-10-29 (Expo patch releases on SDK 57); **PASS, 20/20 on 2026-11-05** on SDK 58 after the `upgrade-expo-sdk-58` change; PET-004 added no dependency; `three` still **0.170.0** |

**Level 2 - Metro bundling (`npx expo export --platform ios`, 2026-11-05, v14)**

| Check | Result |
| --- | --- |
| Professional fox | Bundled; exported file `7cc8c1f43a7ef78a7fabc1c43072871d` (1,336,160 bytes) equals the MD5 of `pet_fox.glb`: PASS |
| Provisional fox | Bundled; `3f9f335b780d6943483f960384f0057a` equals the source: PASS |
| Reference sheet | Not present in the export (SHA-256 search): PASS |

**Level 3 - Physical device (2026-11-09)**: iPhone 12 Pro Max, iOS 26.6.2, Expo Go SDK 58, `/pet-diagnostics` with the professional fox (v14). Evidence type: **user statement** (the user confirmed the 8 checks; no report text or screenshot was provided).

| Check | Result |
| --- | --- |
| Load: `RESULT: PASS`, `Texture decode: ok`, no fallback | PASS (user statement) |
| `Pose: display (Pose_Display)`; relaxed pose without tears | PASS (user statement) |
| Rotation feels smooth for 30 seconds | PASS (user observation); frame rate **NOT MEASURED** |
| Body color changes only the orange fur | PASS (user statement) |
| Eye color changes only the irises | PASS (user statement) |
| Large eyes with a visible pupil | PASS (user statement) |
| Large ears | PASS (user statement) |
| Load time and memory | **NOT MEASURED** |
| Android | **NOT VALIDATED** (no device) |

Blender renders (display pose, bind pose, deformation, blink, reference and provisional comparisons) are in `docs/evidence/pet-004/`. In-app iPhone screenshots are **pending** (not provided); they go in the same folder when the user provides them.

### PET-004 limitations

- **Scripted modeling ceiling:** the fox is a Python-built mesh with one 512x512 texture; it does not reach the sculpted fur and painted shading of the reference sheet. An artist `.blend` can replace it through the same contract without code changes.
- **Fur without strands:** fur reads through geometry tufts and texture grain only; no particles or alpha cards. Color zones change at a clean edge, without the fur gradient of the reference.
- **Known marks on v14:** small points where the cream fur meets the neck; a faint mark on the right of the chest; a pinch at the armpit with the arm fully raised (not in the display pose, relevant for future animations).
- **Lighting not tuned:** the fox uses the existing two-light `PetScene`; its look on the device is not reviewed yet.
- **Display pose unproven on a device:** applying `Pose_Display` to a skinned mesh in Expo Go has not been run (design Q7).
- **Android:** NOT VALIDATED (no device).
- **Frame rate, load time and memory:** NOT MEASURED; the budgets stay hypotheses.

## Design system and navigation (change `design-system-navigation`, UX-002)

### Navigation audit (before UX-002, 2026-11-23)

| Item | Before UX-002 | After UX-002 |
| --- | --- | --- |
| Root layout | `src/app/_layout.tsx`: `GestureHandlerRootView` + `Stack` (`headerShown: false`) | Same providers plus `SafeAreaProvider`, quick log session provider, quick log menu host and saved banner; the Stack hosts `(tabs)`, the secondary screens and the modal `log/*` forms |
| Main screen | `src/app/index.tsx`: pet canvas + customization panel | Moved to `src/app/(tabs)/index.tsx` (Hogar tab, same `/` URL); since the 2026-11-24 change request Hogar shows **Configurar mascota** or the saved pet with a greeting, and customization lives in `/pet-setup`; pet module unchanged |
| Tabs | none | `(tabs)` group: Hogar `/`, Entrenar `/training`, Nutrición `/nutrition`, Progreso `/progress`; custom tab bar with a central **+ Registrar** button |
| Secondary screens | none | `/settings`, `/training/routines`, `/nutrition/history`, `/progress/measurements` |
| Forms | none | `/log/meal`, `/log/workout`, `/log/water`, `/log/weight`, `/log/activity` (modal) |
| Temporary routes | `src/app/pet-diagnostics.tsx` (dev-only link) | Unchanged; the dev-only link stays on the Hogar tab |
| Styling | `StyleSheet` literals in `src/features/pet/components/*` | Design tokens in `src/theme/` |
| Icons | none | `@expo/vector-icons` (Ionicons) through `AppIcon` |
| Color scheme | `userInterfaceStyle: automatic` | `userInterfaceStyle: light` |

### Route map

```text
src/app/
├── _layout.tsx                 # Root Stack + providers, QuickLogMenuHost, SavedBanner, ErrorBoundary
├── (tabs)/
│   ├── _layout.tsx             # <Tabs tabBar={AppTabBar}> ; register button opens the quick log menu
│   ├── index.tsx               # Hogar (/)            : no-pet empty state, or saved pet + greeting + Editar mascota; Ajustes link
│   ├── training.tsx            # Entrenar (/training) : SectionScreen
│   ├── nutrition.tsx           # Nutrición (/nutrition)
│   └── progress.tsx            # Progreso (/progress)
├── pet-setup.tsx               # /pet-setup             (Configurar mascota: preview + panel + Guardar mascota)
├── settings.tsx                # /settings              (secondary of Hogar)
├── training/routines.tsx       # /training/routines     (secondary of Entrenar)
├── nutrition/history.tsx       # /nutrition/history     (secondary of Nutrición)
├── progress/measurements.tsx   # /progress/measurements (secondary of Progreso)
├── log/{meal,workout,water,weight,activity}.tsx   # quick log forms, presentation: 'modal'
└── pet-diagnostics.tsx         # temporary, dev-only (unchanged)
```

`/training` (tab) and `/training/routines` (root stack) do not collide; both are asserted in `src/test/navigation/navigation.test.tsx`. Secondary screens and forms sit on the root stack above the tabs, so the tab bar and the register button are hidden there.

### Design tokens and components

- **Tokens** (`src/theme/`): `colors` (semantic roles derived from the fox palette: `primary` `#B8430F`, `accent` `#F36B2B`, `secondary` `#0F7A6E`, `textPrimary` `#4A2E24`...), `typography` (system font scale `display`..`caption`), `spacing` (4 pt base) and `radius`, `sizes` (`touchTarget` 44, icon sizes) and `elevation`. Read them with `useTheme()` or import `theme`; light scheme only.
- **Contrast**: every foreground/background pair in use is declared in `src/theme/contrastPairs.ts` and checked against WCAG 2.1 AA (4.5:1 normal text, 3:1 large text and UI). The brand orange `#F36B2B` (3.0:1 on white) is only used for large accents with dark content, never for normal text.
- **No literals**: `src/test/tokenUsage.test.ts` fails if a hex color or numeric `fontSize` appears in `src/app/`, `src/components/` or `src/features/*/components/`.
- **Primitives** (`src/components/ui/`, barrel `index.ts`): `Screen` (safe areas, scroll, keyboard avoidance), `AppText`, `AppIcon`, `Button` (primary, secondary, ghost, destructive; loading, disabled), `IconButton`, `Card`, `TextField`, `NumberField`, `ChipSelector`, `AppModal` (bottom sheet), `ProgressBar`, `MetricIndicator`, `EmptyState`, `LoadingState`, `ErrorState`, `SpeechBubble`. They never import `expo-router` or a feature.
- **Navigation components** (`src/components/navigation/`): `AppTabBar`, `TabBarItem`, `RegisterButton`, `NavigationLink`, `SectionScreen`, `SecondaryScreen`, `SecondaryHeader` (back control + title, shared by secondary screens and `/pet-setup`), `tabConfig.ts`.
- **Icons**: only through `AppIcon`, which maps the closed `AppIconName` union to Ionicons glyphs (`@expo/vector-icons`, included in Expo Go). Icons without `accessibilityLabel` are decorative and hidden from screen readers.
- **Strings**: Spanish user-facing text in `src/i18n/es.ts`, read by typed property access (a missing key is a type error). The pet customization panel keeps its English labels from PET-002 (pet module not changed by UX-002).

### How to extend

- **Add a tab**: add the route file under `src/app/(tabs)/`, a `Tabs.Screen` in `(tabs)/_layout.tsx`, and its label and icons in `src/components/navigation/tabConfig.ts`.
- **Add a secondary screen**: add the route file at the root of `src/app/` (outside `(tabs)`) rendering `SecondaryScreen`, and link to it with `NavigationLink`.
- **Add a quick log form**: add the kind and its values to `quick-log/domain/quickLogEntry.ts`, a pure validator with tests, a form component using `useQuickLogForm` and `QuickLogFormLayout`, a route in `src/app/log/`, the `Stack.Screen` entry in the root layout and the route in `QUICK_LOG_FORM_ROUTES`.
- **Add an icon**: add the name and its Ionicons glyph to `ICON_GLYPHS` in `AppIcon.tsx`.

### Hogar and the session pet profile (change request 2026-11-24)

`src/features/pet-profile/` holds the pet saved in this session (`usePetProfile()` → `petConfig: PetConfig | null`, `savePetConfig`), in memory only until UX-003 adds local storage. Hogar shows an `EmptyState` with **Configurar mascota** while `petConfig` is `null`, and otherwise the saved pet in its current display pose with the `SpeechBubble` "¡Hola! Qué bueno verte" and an **Editar mascota** link (no 3D wave animation: it would need a new GLB clip). `/pet-setup` edits a local draft (preview `PetCanvas` + `PetCustomizationPanel`); only **Guardar mascota** changes the saved pet, back discards the draft. The Hogar canvas is mounted only while Hogar is focused (`useIsFocused`), so at most one 3D canvas exists at a time; the pet feature does not know about `pet-profile` (boundary test).

### Exercise greetings (change requests 2026-11-24, second and third rounds)

On Hogar the pet greets the user by exercising. Each greeting lasts 3.2 s and the exercises rotate in this order: **wave** (right arm out to the side waving, two hops), **jumping jacks** (3 reps, arms open in a T and legs open with a hop), **high knees** (6 alternating knee lifts, 3 per leg, with the opposite arm forward), **lateral raises** (3 reps, both arms raised to the sides). The bubble names the exercise. Between greetings the pet bounces lightly and wags its tail. It is animated in code, without a new GLB or animation mixer:

- `src/features/pet/rendering/animation/petMotion.ts`: pure `computePetMotion` per exercise (side-symmetric pose: arm raise/swing, hand wave, leg spread/lift, knee bend, hop, tail wag; ease in/out; idle; reduced motion keeps limbs, removes hops and tail).
- `applyPetMotion.ts`: drives arms, right hand, thighs, knees and tail with the rig axes recorded in `docs/pet-model-production-spec.md`, on top of the display pose captured per instance; models without bones (procedural fallback) only hop. Each exercise is asserted on every bundled GLB.
- `PetAnimation` (mutable greeting clock read in `useFrame`), `src/utils/useReduceMotion.ts` (system setting: no hops, bounce or tail; also disables the bubble pop).
- `PetCanvas` opt-in props: `animated` (default `false`, so `/pet-setup` and diagnostics stay static), `exercise` (default `wave`), `greetingKey` (replays the exercise) and `onPetPress` (tap competing with the rotation drag via `useCompetingGestures`).
- Hogar (`exerciseSequence.ts`): the pet moves on to the next exercise every 6 s while Hogar is focused and on each tap (a tap restarts the 6 s, `useExerciseRotation`), with the phrase of `strings.home.exercisePhrases`; tapping also plays a light vibration (`src/utils/haptics.ts`, `expo-haptics`, skipped on web); the first greeting of the Hogar screen also vibrates once; **¡Vamos a entrenar!** opens `/log/workout`.
- Bubble (user report 2026-11-24, the phrase above the canvas went unnoticed): the `SpeechBubble` is overlaid on the pet area just above the pet's ears (`home-greeting-overlay`, `pointerEvents="none"` so taps reach the pet), has an accent border and pops in (spring scale 0.8 → 1 plus fade, `animateOnChange`) on every new phrase; no pop with reduce motion. The bubble is rendered only with the canvas (never over an empty pet area behind a modal form). The bubble is not a live region (it changes every 6 s); a tap on the pet announces the new phrase once with `AccessibilityInfo.announceForAccessibility`.

### Quick log session store

`useQuickLog()` exposes `entries`, `countByKind`, `addEntry`, the menu state and `savedSignal`. Entries live in memory for the current session only (each form says so) and are the read API UX-004 will use; the entry contract is documented in `docs/data-model.md`. The quick log never persists, sends or logs entries (enforced by `src/features/quick-log/__tests__/architectureBoundaries.test.ts`).

Form behavior (`useQuickLogForm`): validation on **Guardar** with focus moved to the first invalid field; one entry per submission (a second tap is ignored); on success the form closes, the previous screen is shown and the "Registro guardado" banner appears for 4 s and is announced once (`announceForAccessibility`; the banner has no alert role). Integer fields (calories, water, steps, minutes) also accept Spanish thousands separators: "1.500" is 1500 (`parseGroupedInteger`), while "1.5", "1,500" and "0.250" stay non-integers; decimal fields keep the dot or comma as decimal separator. **Cancelar** and the Android back button share one path: an edited form asks "¿Descartar este registro?" through `usePreventRemove`. The menu opens the form after the sheet closes (iOS `onDismiss`, with a 1 s safety timer; 350 ms on Android and web). Back controls and forms leave through `leaveScreen`, which opens Hogar when there is no previous screen.

### UX-002 validation evidence

| Platform | Runtime | Result |
| --- | --- | --- |
| Automated | Jest 64 suites / 739 tests (`renderRouter` navigation, pet setup, exercise greetings and form flows, exercise poses and hand visibility on the three GLBs, primitives, contrast, token usage, boundaries, validators), `tsc`, `expo lint`, `expo export --platform ios` | PASS (2026-11-24, after the exercise greetings change request) |
| Dependencies | `expo install --check`, `expo-doctor` | **FAIL, pre-existing**: 19/20; 13 SDK 58 patch releases newer than the installed ones (published after the 2026-11-05 baseline). `@expo/vector-icons` 15.0.2 matches the SDK. To be updated in a separate change |
| Web (development only) | headless Chromium 390x844 and 320x568 | 32/32 smoke checks PASS; pet setup flow 12/13 (the remaining check reads `aria-selected`, which react-native-web does not emit for `role=button`; the selection was confirmed on a screenshot and by Jest); 0 console errors. Does not count as device validation |
| iOS | Expo Go SDK 58, iPhone 12 Pro Max, iOS 26.6.2 | **PASS (2026-11-23, user statement)**: tabs, register menu, five forms (invalid, valid, cancel edited), banner, secondary screens, 3D pet on Hogar after tab switches, light scheme in dark mode, large text. VoiceOver NOT TESTED; frame rate and battery NOT MEASURED. **Pet setup change request (2026-11-24): PENDING** device run |
| Android | none | **NOT VALIDATED** (no physical device) |

Bug found by the web smoke run and fixed: `AccessibilityInfo.sendAccessibilityEvent` does not exist in react-native-web, so an invalid submit threw and left **Guardar** disabled; focus is now guarded and the submitting state is always released.

### UX-002 limitations

- **No persistence**: quick log entries are lost on restart (UX-003 adds local storage).
- **Light scheme only**; no dark palette yet.
- **No pet persistence**: the saved pet is forgotten on restart and Hogar shows **Configurar mascota** again (UX-003).
- **Exercise animation is code-driven**: procedural joint rotations; hand-authored Blender clips would look more natural. Arm raises are capped at 95° because, with the chibi proportions (short arms, head wider than the shoulders), higher hands disappear behind the head (seen on the iPhone; guarded by a visibility test on every GLB); the overhead press was replaced by lateral raises. Feet are not locked to the ground (spread legs lift the feet slightly; hops hide it), so squats are not offered. Phrases are fixed, not based on the user progress (UX-004). The tap gesture is only covered by the device run (Jest has no GL context).
- **Canvas remount**: the Hogar canvas remounts on every return to Hogar (GLB cache reused); its cost on the iPhone is not measured yet.
- **Small phones**: at 320 pt wide the `/pet-setup` preview is small because the customization panel takes most of the height; the panel scrolls.
- **Saved banner** overlaps the screen title for its 4 seconds.
- `renderRouter` installs a Reanimated mock without `isSharedValue`, which Gesture Handler 3 needs; navigation tests therefore mock `PetCanvas` and the GLB diagnostics screen (the pet module keeps its own tests).
- Typed routes (`.expo/types/router.d.ts`, git-ignored) are regenerated by `npx expo start`; run it once after adding routes, before `tsc`.

## Architecture

App-level modules (UX-002):

```text
src/
├── app/                              # Expo Router routes only (thin files, see "Route map")
├── theme/                            # design tokens, contrast functions and declared pairs, useTheme
├── components/
│   ├── ui/                           # typed primitives (no expo-router, no feature imports)
│   └── navigation/                   # tab bar, register button, links, section and secondary screens
├── features/
│   ├── pet/                          # 3D pet (below)
│   └── quick-log/
│       ├── domain/                   # entry types, field rules, validators, reducer (no react / react-native)
│       ├── state/QuickLogProvider.tsx
│       ├── components/               # menu, menu host, saved banner, form layout, useQuickLogForm, forms/
│       └── index.ts
├── i18n/es.ts                        # Spanish user-facing strings
├── utils/parseDecimal.ts             # comma/dot decimal parsing, grouped integers ("1.500")
└── test/                             # cross-cutting tests (navigation flows, token usage, boundaries)
```

Pet feature:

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

## Licenses of the UI dependencies

`@expo/vector-icons` 15.0.2 (MIT; bundles the Ionicons font, MIT) and `expo-haptics` 58.0.8 (MIT), added by UX-002; both are part of Expo Go. `expo-router`, `react-native-safe-area-context` and `expo-status-bar` (MIT) were already installed.
