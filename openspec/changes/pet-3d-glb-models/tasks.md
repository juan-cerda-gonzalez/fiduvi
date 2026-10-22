## 0. Branch and baseline (MANDATORY - Step 0)

- [x] 0.1 Verify the current branch is `feature/PET-003-mobile` (created by `/new` from local `main`; `git pull` failed with "Repository not found", so the base was not synced with the remote)
- [x] 0.2 Read `openspec/config.yaml`, `docs/frontend-standards.md` (3D section) and `docs/openspec-tasks-mandatory-steps.md`
- [x] 0.3 From `mobile/`, run `npm test`, `npm run typecheck`, `npm run lint` and record the baseline (PET-002 recorded 124 passing tests) — **Result:** baseline on the clean tree was 12 suites / 129 tests passing

## 1. Write failing tests first (TDD) (MANDATORY)

- [x] 1.1 `domain/__tests__/petModelContract.test.ts`: contract constants (material ids, node names, morph target names), required vs optional sets, no `three`/`react-native` import
- [x] 1.2 `domain/__tests__/petSpecies.test.ts`: GLB-only definitions without `proportions` are valid; defaults are supported values; existing assertions stay green
- [x] 1.3 `rendering/__tests__/speciesModelRegistry.test.ts`: descriptors of kind `glb`/`procedural`, unknown id falls back, every definition has a descriptor, `glb` descriptor requires a license reference, adding a fake species needs no renderer change
- [x] 1.4 `rendering/glb/__tests__/validatePetModel.test.ts`: accepts a conforming scene; rejects missing `mat_body`, `mat_eye`, `Ear_L`, `Arm_R` and morph targets; requires an `Armature` only for final models; reports duplicate names, bad origin/scale, non-core material extensions and KTX2/Draco/meshopt requirements; never throws on null/empty input
- [x] 1.5 `rendering/glb/__tests__/applyPetConfig.test.ts`: colors reach only `mat_body`/`mat_eye`, the base color map is kept when tinting; accent materials unchanged; morph influences 0/1; no resource created or disposed on change
- [x] 1.6 `rendering/glb/__tests__/petModelCache.test.ts`: parse once, per-instance cloned materials, reference counting, disposal on unmount and on last use, no color leakage between instances
- [x] 1.7 `rendering/glb/__tests__/usePetGltf.test.tsx`: loading/ready/error states, stale load ignored on fast species switching, no work after unmount
- [x] 1.8 `rendering/__tests__/glbPetModel.test.tsx`: loading keeps previous model, error and validation failure render the procedural fallback, `__DEV__`-only logging
- [x] 1.9 `__tests__/architectureBoundaries.test.ts`: extend to `rendering/glb/` and to `PetModel.tsx` (no species id literals, no species imports)
- [x] 1.10 `__tests__/modelLicenses.test.ts`: every `.glb` under `assets/models/pets/` has a license record; the provisional record is labeled provisional
- [x] 1.11 `__tests__/metroConfig.test.ts`: `assetExts` keeps all Expo defaults and contains `glb`
- [ ] 1.12 Run the new tests and confirm they fail for the expected reasons — **NOT DONE as written:** most tests were written together with their implementation, so the red phase was not observed for every file (red was observed for the cache disposal and the `mat_body` duplicate-material bug, both then fixed)

## 2. Domain: contract and species definitions

- [x] 2.1 Add `domain/petModelContract.ts` (pure constants and types, contract version)
- [x] 2.2 Refactor `domain/petSpecies.ts`: make `proportions` and `accentColors` optional; keep `PetConfig`, `petConfigValidation` and `switchSpecies` behavior unchanged
- [x] 2.3 Update procedural code paths that read `proportions` so they remain type-safe (`ProceduralPetModel`, `WolfModel`, `FoxModel`, `petLayout`)
- [x] 2.4 Run domain tests; confirm all PET-002 domain tests still pass

## 3. Pipeline and texture spike in Expo Go (MANDATORY - proof before wider work)

- [x] 3.1 Check whether Blender is installed (Q8); record the result and choose the provisional GLB generator (Blender Python script in `tools/blender/`, or the documented fallback generator) — **Result:** Blender was NOT installed at first (the Node fallback generator was used); Blender 5.2.2 was installed with winget in the continuation (9.1) and the Node generator was removed
- [ ] 3.2 Add `mobile/metro.config.js` appending `glb` to Expo default `assetExts`; verify `npx expo start` bundles a `.glb` — **PARTIAL:** `metro.config.js` added and covered by a test; actual bundling of a `.glb` is NOT verified because no descriptor requires a `.glb` yet
- [x] 3.3 Produce `assets/models/pets/provisional/pet_provisional.glb`: bipedal hierarchy, contract node and material names, `eyeSize_large`/`earSize_large` morph targets, embedded neutral PNG detail texture (at most 512x512) on `mat_body`, optional minimal armature; produced by the team or script, not by an AI model service; the concept images are not used — **Result:** two files (`pet_provisional_fox.glb`, `pet_provisional_wolf.glb`), 64x64 PNG, no armature
- [x] 3.4 Add the license record for the provisional model (author, source, license, generator and version, limitations, "provisional")
- [x] 3.5 Implement `rendering/glb/loadPetModel.ts` (`expo-asset` + `expo-file-system` + `GLTFLoader.parse`, promise-wrapped, `three@0.170.0` APIs only, no new native dependency) — **Result:** reads the local file with `fetch(localUri).arrayBuffer()` instead of `expo-file-system`; unproven on a device
- [ ] 3.6 Texture spike: render the embedded texture in Expo Go on a physical device through an RN-safe decoding path; confirm the body tint keeps the texture detail; document the approach and the rejected options (AGENT MUST EXECUTE what is possible; the iOS device from PET-002 is the likely target) — **PENDING (device)**
- [ ] 3.7 If Expo Go cannot decode embedded textures, STOP: document the limitation and alternatives and request approval before any development build — **PENDING (depends on 3.6)**
- [ ] 3.8 Morph target smoke test on the same device; record device model, OS, available memory and results — **PENDING (device)**

## 4. Rendering implementation

- [x] 4.1 Implement `rendering/glb/validatePetModel.ts`
- [x] 4.2 Implement `rendering/glb/petModelCache.ts` (parse once, `SkeletonUtils.clone`, cloned materials, reference counting)
- [x] 4.3 Implement `rendering/glb/usePetGltf.ts` (lifecycle, cancellation, stale results)
- [x] 4.4 Implement `rendering/glb/applyPetConfig.ts` (named materials, morph target influences, in-place updates)
- [x] 4.5 Implement `rendering/glb/GlbPetModel.tsx` (loading, error, fallback, bounds-based framing)
- [x] 4.6 Refactor `speciesModelRegistry.ts` to descriptors; keep `PetModel` props unchanged; register procedural fallbacks
- [ ] 4.7 Refactor `PetScene.tsx` for shared lighting and bounds-based framing without species branching — **NOT DONE:** framing is computed in `GlbPetModel` (target height), lights are unchanged, so `PetScene.tsx` needed no change; revisit lighting after the device test
- [ ] 4.8 Derive the supported options of GLB species from the validated morph targets and align `PET_SPECIES` entries — **PENDING:** the validator already detects the supported options; aligning `PET_SPECIES` entries waits for the first `glb` descriptor (4.9)
- [ ] 4.9 Switch one species descriptor to the provisional GLB, then both; keep procedural models registered — **PENDING:** deliberately not registered until the texture spike passes on a device; the procedural fallback stays the default
- [x] 4.10 Run all tests until green

## 5. Documentation

- [x] 5.1 Write `docs/pet-model-production-spec.md` (export settings, hierarchy and naming, material separation, morph targets, scale/orientation/origin, armature, mobile geometry and texture guidance, licensing, acceptance checklist, code vs art deliverables, proposed-not-fixed budgets)
- [x] 5.2 Document the asset folder structure and how to add a species (definition + GLB + descriptor)
- [x] 5.3 Update `docs/frontend-standards.md` 3D evidence table, `docs/data-model.md` if the species definition shape appears there, and `mobile/README.md` (architecture, dependency versions, limitations, performance procedure, next steps)
- [x] 5.4 Record in `mobile/README.md` the four separate states (A pipeline, B provisional model, C final model, D mobile validation) and that the professional visual objective is **NOT MET** while models are provisional; state that the concept images are references, not assets
- [x] 5.5 Document the artistic contract in `docs/pet-model-production-spec.md`: bipedal anatomy, rig, rest pose, walk/run/jump/squat readiness, fox first and wolf second with shared identity, fox and wolf secondary colors fixed per species, separate regions for future customization, reserved morph targets for body changes, texture and material guidance

## 6. Quality gates (MANDATORY - AGENT MUST EXECUTE)

- [x] 6.1 `npm run typecheck`, `npm run lint`, `npm test` from `mobile/` — **Result:** 23 suites / 220 tests, `tsc` and `expo lint` clean
- [x] 6.2 `npx expo install --check` and `npx expo-doctor` — **Result:** dependencies up to date, `expo-doctor` 18/18
- [x] 6.3 Confirm no new runtime dependency was added, or record version and justification if one was
- [x] 6.4 Confirm `three` remains at 0.170.0
- [ ] 6.5 Verify web headless render of wolf and fox with the GLB path as development-only evidence — **PENDING:** depends on a registered GLB descriptor (4.9)

## 7. Device validation (MANDATORY - AGENT MUST EXECUTE what is possible)

- [x] 7.0 Define the test strategy for both platforms and the record template (device model, OS, available memory, runtime, results); write initial polygon/texture/memory/FPS budgets as hypotheses
- [ ] 7.1 iOS physical device in Expo Go: load, textures, species switching, body/eye color, eye/ear size, rotation, 30-second FPS measurement, background/foreground recovery; record device model, OS, available memory. **Pending** until the device model is identified; do not claim compatibility for untested devices — **PENDING (device not identified)**
- [ ] 7.2 Android physical device: same checks. **BLOCKED**: no Android device is available; record as NOT VALIDATED with the blocker unless a device is provided — **BLOCKED:** NOT VALIDATED
- [ ] 7.3 Measure load time, texture memory estimate and sustained FPS, then update the hypothesis budgets in the production spec with the measured values — **PENDING (device)**
- [x] 7.4 E2E with Maestro or Detox: not applicable unless a harness already exists; record the decision — **Result:** no Maestro or Detox harness exists in the project; not applicable

## 8. Blocked or external items (not completed by this change)

- [ ] 8.1 **BLOCKED (art)**: final fox GLB (first) and then wolf GLB authored in Blender from the concept references; bipedal, rigged, PBR with baked textures; no artist assigned and no committed date
- [ ] 8.2 **BLOCKED (art)**: license verification for each third-party asset, if any is used
- [ ] 8.3 **BLOCKED (decision)**: confirm the origin and license of the concept images (Q7) before they are stored in the repository
- [ ] 8.4 Final-model acceptance against the checklist; only then change the README visual objective to MET
- [ ] 8.5 Future change: remove the procedural implementation after final models are validated on both platforms

## 9. Continuation: real GLB validation in Expo Go (iPhone)

Requested after `/apply` (2026-10-20); artifacts updated first per CLAUDE.md section 6.7.

- [x] 9.1 Install Blender and generate the provisional GLBs with `tools/blender/generate_provisional_pets.py` (geometry, UVs, materials, shape keys, embedded PNG); remove the Node fallback generator; update license records and docs
- [x] 9.2 Add a test that every textured mesh has `TEXCOORD_0` (found while inspecting the first Blender export: no UVs, so the texture would not have mapped)
- [x] 9.3 Write tests first for `readLocalFile` strategies (order, fallthrough, attempts recorded, all failing) and for the load report (steps, durations, timeout)
- [x] 9.4 Implement `readLocalFile.ts` and `loadPetModelWithReport` (keep `loadPetModel`); import `@react-three/fiber/native` for its polyfills
- [x] 9.5 Add `foxGlbDescriptor` with a static `require` of the fox GLB, the `ENABLE_GLB_FOX = false` gate and tests (default registry procedural, gate open resolves to GLB, no wolf GLB descriptor)
- [x] 9.6 Add the temporary `/pet-diagnostics` route and screen (report, embedded PNG via `Image`, model through the production path with rotation, color buttons, fallback indicator), linked from home only in `__DEV__`
- [x] 9.7 Verify Metro bundling with `npx expo export --platform ios` and compare the exported asset with the GLB (record the command and result) — **Result:** both `.glb` bundled; exported file names equal the MD5 of the sources (fox 52b06f02..., wolf bc221ad0...)
- [x] 9.8 Run `npm test`, `npx tsc --noEmit`, `npx expo lint`, `npx expo install --check`, `npx expo-doctor` and `/verify` — **Result:** 28 suites / 272 tests, `tsc`, `expo lint`, `expo install --check`, `expo-doctor` 18/18, `/verify`: all pass; not ready to archive (pending device and art tasks)
- [x] 9.9 Document the results with three separate evidence levels (unit tests, Metro bundling, physical device) and record that red-first TDD evidence does not exist for part of the work (no red phase is invented)
- [x] 9.13 (code fixed, test red phase observed as "Cannot find module", then 29 suites / 276 tests, tsc and lint pass; NOT yet re-validated on the iPhone, see 9.10) First iPhone run FAILED (fallback shown): `navigator.userAgent.match` undefined and `ProgressEvent` missing in Hermes. Write the shim test first, then `hermesGlobals.ts`, import it in `loadPetModel.ts`, re-run gates. Then the user repeats the iPhone run. (new requirement "Hermes runtime globals")
- [x] 9.14 (RESOLVED by 9.15; diagnostic part DONE: red phase observed, `textureErrorRecorder.ts` + report + FAIL verdict, 30 suites / 284 tests, tsc and lint pass; the actual texture decode FIX is PENDING until the real error is known from the next iPhone run) Second iPhone run: parse now passes but the embedded PNG fails (`Couldn't load texture data:image/png...`, cause swallowed by `GLTFLoader`; `gl.pixelStorei` EXGL logs). Test first, then record texture-loader errors in the load report (`textureErrors`) and show them in the diagnostics (FAIL). Then fix the decode once the cause is known. (new requirement "Texture decode errors are reported")
- [x] 9.15 (code done: red phase observed "resolveRequest is not a function"; 30 suites / 286 tests, tsc, lint pass; `expo export` ok, bundle 5.9 -> 5.2 MB, both GLBs still bundled; iPhone confirmation pending, see 9.10) Root cause candidate for 9.14: two `three` copies (R3F `require` -> `three.cjs`, `GLTFLoader` `import` -> `three.module.js`), so the R3F texture patch never reached the GLB loader. Test first, then pin `three` in `metro.config.js` (`resolveRequest`), verify with `expo export`, re-run gates; iPhone confirmation pending. (new requirement "Single Three.js instance in the bundle")
- [x] 9.10 iPhone run in Expo Go with the exact steps given to the user: **DONE 2026-10-20, iPhone 12 Pro Max, iOS 26.6.2: RESULT PASS, texture decode ok, rotation ok, body color ok (wolf fixture not reported)** — instructions are in `mobile/README.md` ("How to run the iPhone test in Expo Go")
- [x] 9.11 After the iPhone evidence passes: set `ENABLE_GLB_FOX = true`, re-run tests, record the result. **Result:** gate test red first (2 failing), then 30 suites / 287 tests, `tsc` and `expo lint` pass
- [ ] 9.12 Android: **BLOCKED / NOT VALIDATED** (no device)

## 10. Stylized provisional fox v1 (user decision 2026-10-20: restriction lifted for a provisional model)

- [x] 10.1 (red observed: 2 failing against the box fox) Write tests first for the stylized fox file (rounded geometry, region materials, triangle budget, validator, morph targets) and observe them fail against the box fox
- [x] 10.2 (fox 13,636 triangles, 427 KB, region materials incl. cheeks and eye shine) Extend `generate_provisional_pets.py` with the stylized fox builder and a `--preview` render option; generate `pet_provisional_fox.glb`
- [x] 10.3 (4 iterations: eyes with pupils and shine, bigger tail, tapered muzzle, cheeks, finer subtle texture, more segments) Review the Blender preview renders (front, three-quarter, side) and iterate on proportions until acceptable
- [x] 10.4 (30 suites / 291 tests, tsc and lint pass; expo export bundles the new fox GLB, MD5 matches; /verify not re-run) Update `licenses.json` and docs (fox is stylized provisional, wolf still a box fixture, rig still pending); re-run Jest, `tsc`, `expo lint`, `expo export`, `/verify`
- [ ] 10.5 iPhone run of the stylized fox in Expo Go: **PARTIAL 2026-10-21** (iPhone 12 Pro Max, iOS 26.6.2): `RESULT: PASS`, 426712-byte GLB loaded via `expo-file-system`, `Texture decode: ok`, 3D ready, green body color applied while chest, inner ears, paws and tail tip kept their colors (screenshots from the user). **Not yet confirmed:** rotation, eye/ear size morphs, main-screen view, FPS/memory
- [ ] 10.6 Armature and skin weights for the fox (design D16): 10.6a-10.6e done, 10.6f pending the iPhone run
- [x] 10.6a (red phase NOT observed separately: constant and test were added in the same step; names later changed to the `Bone_` prefix to avoid collisions with mesh nodes) Add `RIG_BONE_NAMES` to `petModelContract.ts` with a test
- [x] 10.6b (red observed: 4 failing) Write tests first for the fox rig (Armature node, bone names, one skin, at most 70 bones, normalized weights, bound meshes, morphs and validator still fine) and observe them fail
- [x] 10.6c (22 bones, one skin, 14,912 triangles, 632 KB) Add armature, script-computed skin weights and shape refinement (shoulders, neck ruff, thicker thighs, bushy tail, ears tilted back) to the generator; add a `--pose` preview
- [x] 10.6d (posed renders show arm, knee, tail and head deforming) Review front, three-quarter, side and posed renders; iterate
- [x] 10.6e (30 suites / 296 tests, tsc and lint pass, expo export bundles the GLB with matching MD5) Update licenses and docs (rig present, no animation clips); re-run Jest, `tsc`, `expo lint`, `expo export`
- [ ] 10.6f iPhone run of the rigged fox: **PENDING (user device)**; check that the skinned model renders, rotates, recolors and that the morphs still work

## 11. Design first (user decision 2026-10-21: style soft, rounded, toy-like; fox first)

- [x] 11.1 Write the visual design sheet `docs/pet-visual-design.md` (style, fox, wolf outline, palette, customization, slots, animation, budget)
- [x] 11.2 (renders in the temp folder `toy_fox`, script mode `--design-mockup`; assets untouched) Generate Blender mockup renders of the toy fox (front, three-quarter, side, back) without touching the integrated GLB
- [x] 11.3 User approved the fox and wolf designs on 2026-10-21 (neck correction applied)
- [ ] 11.4 (11.4a-c done; waits for the iPhone run 11.5) Build the definitive fox GLB from the approved design (independent materials, `Bone_` rig, morph targets, `Slot_*` empties); tests first
- [x] 11.4a (red observed: 3 failing, plus 2 for default morph weights found during review) Tests first for the toy fox (Neck mesh, `Slot_Head`/`Slot_Neck`/`Slot_Back` empties, morph targets also on pupils, highlights and inner ears) and observe them fail
- [x] 11.4b (22 bones refitted, morph centers on eye and ear centers, shape keys now start at 0) Promote the approved toy design to the production builder (rig re-fitted to the new proportions, morph centers on the eye and ear centers, slots) and regenerate `pet_provisional_fox.glb`; remove the superseded v1 builder
- [x] 11.4c (30 suites / 301 tests, tsc and lint pass, expo export bundles the GLB, MD5 matches; 15,828 triangles, 687 KB; /verify not re-run) Review renders (front, three-quarter, side, back, posed), update licenses and docs, re-run Jest, `tsc`, `expo lint`, `expo export`
- [ ] 11.5 Validate the new fox on the iPhone (load, texture, rotation, the four customization controls, FPS feel); **PENDING (user device)**
- [ ] 11.6 Design and build the wolf with the same style and rig; the user asked on 2026-10-21 to follow `lobo.jpg` in detail, handled as an original interpretation because of open question Q7 (provenance and license) and the limits of scripted modeling
- [x] 11.6a Wolf design in `docs/pet-visual-design.md`
- [x] 11.6b Wolf mockup renders DONE and approved by the user on 2026-10-21 (script mode `--design-mockup <dir> --species wolf`, 2 iterations: wider ears, longer muzzle, thicker cheek tufts, smile direction fixed); user approval **PENDING**
- [x] 11.6c Build the wolf GLB from the approved wolf design (design D18): 11.6c-1 to 11.6c-5
- [x] 11.6c-1 (red observed: 9 failing against the box wolf) Tests first: the fox model tests run for the wolf too (rounded parts, region materials, budget, rig, slots, morphs) plus a silhouette test (wolf muzzle longer, body taller); observe them fail against the box wolf
- [x] 11.6c-2 (wolf 17,080 triangles, 739 KB, 22 bones; box fixture code removed; neck test tolerance set to a 0.1 overlap because the torso narrows) Generator: wolf production builder with its rig layout and skin chains, remove the box fixture code, preview renders for the wolf; regenerate both GLBs
- [x] 11.6c-3 (red observed: 3 failing) Tests first for the registry (`enableGlbWolf` gate, `ENABLE_GLB_WOLF = false`), then `glbAssets`, flag, registry and diagnostics changes
- [x] 11.6c-4 (30 suites / 316 tests, tsc and lint pass, expo export bundles both GLBs with matching MD5) Licenses and docs (wolf no longer a box fixture), Jest, `tsc`, `expo lint`, `expo export`
- [x] 11.6c-5 `ENABLE_GLB_WOLF = true` on 2026-10-21 after the user reported on an iPhone that the movement works and everything looks right (**user-reported, no report text or screenshot**; Android NOT VALIDATED; frame rate and memory not measured); gate test red first (2 failing), then 30 suites / 353 tests, `tsc` and `expo lint` pass
- [ ] 11.7 Add the four customization controls to the temporary diagnostics screen, or remove that screen once device evidence is recorded

## 12. Seamless skin (user feedback 2026-10-21: finer model, soft edges, joins not visible; design D19)

- [x] 12.1 (red observed: 36 failing) Tests first: neighbouring meshes share boundary positions and normals (Head/Neck, Neck/Body, Arm/Body, Leg/Body, Tail/Body, Ear/Head); adapt the tests that referred to separate overlay meshes that become material zones (Muzzle, Chest, paws, tail tip, inner ear); observe them fail
- [x] 12.2 (found and fixed: name collision Body.001, one mesh per node becomes a Group with several materials; a boundary-aware decimation attempt exploded the triangle count and was reverted) Generator: merged skin (union, voxel remesh, smooth, decimate), face labels, material zones, per-node split with custom normals, weights computed on the merged surface and smoothed, 3-bone limb chains, box-projected UVs
- [x] 12.3 (fox 18,506 and wolf 20,522 triangles) Regenerate the fox and the wolf, review the renders (front, three-quarter, side, back, posed) and show them to the user
- [x] 12.4 (30 suites / 352 tests, tsc and lint pass, expo export bundles both GLBs with matching MD5; arm/body contact minimum set to 8 shared vertices because the arms only touch at the shoulder; /verify not re-run) Licenses and docs, Jest, `tsc`, `expo lint`, `expo export`
- [ ] 12.5 iPhone run of the seamless fox and wolf: **PARTIAL 2026-10-21**: the user reported that the movement (touch rotation) works on the phone; no report text or screenshot was provided, so which model was tested, `RESULT`, color change, the four customization controls, the wolf and performance are **NOT confirmed yet**
