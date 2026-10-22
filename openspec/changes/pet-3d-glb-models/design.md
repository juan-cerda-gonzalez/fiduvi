## Context

PET-001/PET-002 delivered: `PetConfig` (domain, pure), `PET_SPECIES` definitions with primitive `proportions`, a registry (`SPECIES_MODELS`) that maps a species id to a React component with props `{ config }`, a species-agnostic `PetScene`/`PetCanvas`, rotation gestures, and a customization panel. Rendering is `@react-three/fiber/native` 9.8.2 on `three` **0.170.0** (pinned: 0.186.1 crashed on iOS in Expo Go), `expo-gl` ~57.0.2, `expo-asset` ~57.0.20. There is no `metro.config.js`. Validation so far: iOS reported OK on a physical device (details not recorded), Android NOT VALIDATED, sustained FPS NOT MEASURED.

The registry already isolates the renderer from species selection, so the GLB path plugs in at the registry. The weak points are `petSpecies.ts` (proportions are primitive-specific) and the absence of an asset contract.

Final art does not exist. The code must be complete and tested against a provisional GLB, while the visual objective stays explicitly unmet.

## Goals / Non-Goals

**Goals:**
- A reusable GLB loading path with loading, error and fallback states and deterministic disposal.
- A written, machine-checked asset contract (material ids, node names, morph targets, scale, orientation, origin).
- `PetConfig` stays the model-independent contract; the customization UI is untouched.
- Adding a species needs: a GLB, one descriptor entry, one definition entry. No renderer change.
- Keep the procedural models as fallback and regression reference.
- Blender production spec, license record and acceptance checklist.

**Non-Goals:**
- Final wolf/fox art, rigging, animation clips, evolution, accessories, persistence, backend.
- Upgrading `three`, adding `@react-three/drei`, or removing the procedural implementation.
- Defining numeric polygon/texture/memory/FPS budgets before device measurements exist.

## Decisions

### D1. Loader: `GLTFLoader.parse` fed by `expo-asset`, no drei
Resolve the bundled `.glb` with `Asset.fromModule(...).downloadAsync()`, read the bytes as an `ArrayBuffer` with `expo-file-system`, and call `GLTFLoader.parse(buffer, '', onLoad, onError)` wrapped in a promise. The loader lives in `rendering/glb/loadPetModel.ts`; a hook `usePetGltf(descriptor)` owns the lifecycle (cancel on unmount/descriptor change, ignore stale results).
- *Alternative: `useGLTF` from `@react-three/drei`.* Rejected: extra dependency with unproven RN/SDK 57 compatibility, relies on `fetch`/`URL.createObjectURL` paths that are unreliable in RN, and the project standard requires a device proof of concept before adding graphics packages.
- *Alternative: `GLTFLoader.load(url)`.* Rejected: uses `fetch` plus Blob/ImageBitmap for textures, which is the known RN weak spot.
- Textures (resolved Q2): final models use PBR materials with PNG/JPEG textures **embedded in the GLB**. `GLTFLoader` decodes embedded images through `ImageBitmapLoader`/`Blob`, which is not reliable in Expo Go. The design therefore includes a **texture spike** (task group 3): extract embedded images from the parsed glTF JSON/bufferViews, write them with `expo-file-system` or decode through `expo-asset`/`expo-gl` texture support, and supply them via a `GLTFLoader` texture override (`manager`/`TextureLoader` replacement). The accepted approach is whichever one renders a textured material correctly in Expo Go on a physical device; the result and the rejected options are documented. No native dependency outside Expo Go is added. If no approach works, the limitation and alternatives (for example pre-baked vertex colors, or texture assets referenced outside the GLB) are documented and a development build is only requested for approval.
- Texture format rules in the contract: PNG/JPEG only (no KTX2/Basis, no Draco/meshopt in this change), power-of-two sizes, no hair particles or alpha-blended fur cards (alpha-tested allowed only with a measured cost).

### D2. Asset contract and validator
`domain/petModelContract.ts` (pure, no `three`) defines stable identifiers as string constants and a `PetModelContract` type:
- **Material ids** (glTF material names): `mat_body`, `mat_eye`, `mat_muzzle`, `mat_chest`, `mat_tail`, `mat_tail_tip`, `mat_nose`, `mat_inner_ear`, `mat_paws`. Required: `mat_body`, `mat_eye`. The others are optional per species but, when the art has the region, it MUST be its own material (needed for future per-region customization). Species-fixed colors (fox: cream chest and muzzle, light tail tip; wolf: light chest and muzzle, species tail pattern) are authored in those materials and are not customizable in this change.
- **Node names** (bipedal): root `Pet`; meshes `Body`, `Head`, `Eye_L`, `Eye_R`, `Ear_L`, `Ear_R`, `Arm_L`, `Arm_R`, `Leg_L`, `Leg_R`, `Tail`; `Armature` with a humanoid-compatible bone set (hips, spine, chest, neck, head, shoulders, upper/lower arms, hands, upper/lower legs, feet, tail chain) once rigged. The provisional model may be unrigged; the final models MUST be rigged. A quadruped-only layout is not accepted for the final art.
- **Rest pose**: A-pose or T-pose, facing +Z, documented per model.
- **Morph targets** (on the mesh that owns them): `eyeSize_large` on both eye meshes, `earSize_large` on both ear meshes. Influence 0 = `normal`/`small`, 1 = `large`.
- **Units/orientation**: 1 unit = 1 meter in Blender exported as Y-up, +Z forward (glTF convention), feet on y = 0, origin at the center of the feet on the ground plane, applied transforms (scale 1, rotation 0), height normalized to a defined value.
A runtime validator `validatePetModel(gltf scene, descriptor)` lives in `rendering/glb/` (it needs `three` types) and returns issues instead of throwing. Missing required items put the model in the error state and trigger the fallback (D6).
- *Alternative: discover parts by heuristics.* Rejected: breaks silently when art changes; the standard requires an explicit asset contract.

### D3. Customization binder
`rendering/glb/applyPetConfig.ts` is a pure-ish function over a loaded scene: set `mat_body.color` and `mat_eye.color` in place, set morph influences for eye/ear size. It never creates or disposes materials or geometries on a config change (same rule as PET-002). `color` multiplies the base color map, so customizable materials MUST use a neutral (grayscale or near-white) detail texture and the tint keeps the texture detail; this is proven in the texture spike. Accent materials keep their authored color; `accentColors` from the species definition is **not** applied to GLB models (authored in the asset), so the definition field remains used only by procedural models.
- Controls without a real representation are not shown: the descriptor declares which options the asset supports (`supportedOptions`), derived from which morph targets the validator found. `PetSpeciesDefinition.supported` for a GLB species MUST equal that set (checked by a test).

### D4. Species descriptor and registry
Replace the component-only registry with descriptors:
```
type SpeciesModelDescriptor =
  | { kind: 'procedural'; component: SpeciesModel }
  | { kind: 'glb'; asset: number /* require() id */; contract: PetModelContractVersion; license: string }
```
`getSpeciesModel(speciesId)` still returns a component (`GlbPetModel` bound to a descriptor, or the procedural component), so `PetModel`, `PetScene` and `PetCanvas` keep their props. An unknown id still falls back to the default species. Wolf and fox register as `glb` once their asset exists; the procedural entries remain registered under a fallback map.
- Rule: no `if (speciesId === ...)` outside `domain/petSpecies.ts` and the registry; the existing boundary test is extended to cover `rendering/glb/`.

### D5. Domain refactor of `petSpecies.ts`
Split `PetSpeciesDefinition` into `defaults`, `supported`, `label` (model-independent, required) and `proportions`/`accentColors` (procedural-only, optional). `PetConfig`, `petConfigValidation`, `switchSpecies` are unchanged in behavior; their tests must keep passing as the regression gate. The domain keeps zero `three`/`react-native` imports.

### D6. Loading, error and fallback
While loading, the canvas keeps the previous model visible (no blank flash) and shows nothing new until the new species is ready; on a load or validation error the registry-provided procedural model of the same species renders and a diagnostic is logged in `__DEV__` only. Switching species cancels the pending load of the previous one. Errors never reach the UI as raw messages.
- *Alternative: show an error view.* Rejected for now; a fallback keeps the app usable and the failure observable in tests.

### D7. Resource lifecycle and reuse
A module-level cache keyed by asset id stores the parsed `GLTF` once (reference counted). Each mounted instance clones the scene with `SkeletonUtils.clone`, clones materials (so per-pet colors do not leak into the cache), and shares geometries/textures with the cached source. On unmount: dispose cloned materials; dispose geometries/textures only when the reference count reaches zero (and on cache eviction when switching away from the species). A test asserts counts with spies. The cache holds at most the active species plus the one being loaded.

### D8. Lighting and materials
GLB materials are `MeshStandardMaterial` exported from Blender (no clearcoat, transmission, or extensions beyond core PBR). `PetScene` keeps one ambient and one directional light shared by both species, adjusted for authored materials. No shadows, post-processing or environment maps in this change (cost on mobile; revisit with measurements). Framing: scale and offset are computed once per loaded model from its bounding box so the largest species fits the frustum, replacing the hardcoded `PET_DISPLAY_SCALE` only for GLB models.

### D9. Metro and asset bundling
Add `mobile/metro.config.js` using `getDefaultConfig` from `expo/metro-config` and **append** `glb` (and `gltf`/`bin` if needed) to the default `resolver.assetExts` instead of replacing it, as the frontend standard requires. Jest maps `.glb` to a stub through `moduleNameMapper`/transform so tests do not need real binaries except the contract test, which reads the provisional file with `fs`.

### D12. Local file reading strategies (continuation, 2026-10-20)
`fetch(localUri)` is **not assumed** to work in Expo Go. `rendering/glb/readLocalFile.ts` implements three named strategies and tries them in order, recording each attempt: `expo-file-system` (`new File(uri).arrayBuffer()`, SDK 57 API), `fetch` (`fetch(uri).arrayBuffer()`) and `three-file-loader` (`THREE.FileLoader`, patched by `@react-three/fiber/native` to read through `expo-file-system/legacy`). The first success wins; every failure is kept in the load report. The order of the default list is updated from the device evidence. R3F native also patches `Blob`/`URL.createObjectURL` and `TextureLoader` (Blob or data URI to a cache file plus an `expo-gl` texture upload), which is what embedded PNG decoding relies on; the loader imports `@react-three/fiber/native` for its side effects so the patches are applied before parsing.

### D13. Load report and diagnostics screen (temporary)
`loadPetModelWithReport` returns the model plus a report of steps (resolve asset, read file with each strategy, parse with textures, validate) with duration and the real error message. A parse that does not finish within a timeout is reported as a texture/parse timeout instead of hanging. A temporary route `/pet-diagnostics` (linked only in `__DEV__`) shows the report, the embedded PNG decoded by React Native `Image` (independent of three), the model rendered through the production path (`GlbPetModel`, cache, fallback) with rotation, and body color buttons to check that secondary materials do not change. It is removed or hidden once the device validation is recorded.

### D14. Activation gate for the GLB fox
The provisional fox descriptor is defined statically (`require` of the `.glb`, so Metro bundles it) but is **not** the registered default: a constant `ENABLE_GLB_FOX` is `false` until the device validation passes (loading, texture, rotation, color, fallback). The wolf GLB descriptor was added later behind its own gate `ENABLE_GLB_WOLF` (see D18); the box wolf fixture no longer exists.

### D15. Stylized provisional fox v1 (2026-10-20)
The user lifted the "no rebuilding from primitives" restriction for a **provisional** fox that looks less boxy than the fixture. It is generated by the versioned script `tools/blender/generate_provisional_pets.py`: smooth-shaded ellipsoids and cones (head, muzzle, ears, torso, arms, legs, paws, bushy tail), one material per region (`mat_body`, `mat_eye`, `mat_muzzle`, `mat_chest`, `mat_tail_tip`, `mat_nose`, `mat_inner_ear`, `mat_paws`), the `eyeSize_large`/`earSize_large` shape keys and the neutral PNG on `mat_body`. It keeps the file name `pet_provisional_fox.glb`, so the registry, license record and gate do not change. It is **not** traced from the concept images (open question Q7), stays `provisional: true`, and does not make the professional visual objective met. The wolf stays a box fixture. Rigging (armature and skin weights) is a separate later step. Verification: unit tests on the file (rounded geometry, materials, budget), Blender preview renders reviewed before integration, then an iPhone run.

### D16. Fox armature and shape refinement (2026-10-21)
User decision: continue with the rig and refine the shape of the provisional fox. The script `generate_provisional_pets.py` adds an `Armature` under `Pet` with the shared bone names (`RIG_BONE_NAMES` in `petModelContract.ts`, prefix `Bone_`: Bone_Hips, Bone_Spine, Bone_Chest, Bone_Neck, Bone_Head, Bone_Shoulder_L/R, Bone_UpperArm_L/R, Bone_LowerArm_L/R, Bone_Hand_L/R, Bone_UpperLeg_L/R, Bone_LowerLeg_L/R, Bone_Foot_L/R, Bone_Tail_1..3; shared by the future wolf, open question Q9). The `Bone_` prefix is required because glTF bones are nodes and the contract mesh names `Head` and `Tail` would otherwise collide with bone names in `getObjectByName`. Skin weights are computed by the script (not by Blender automatic weights, so the result is deterministic): rigid for small parts, linear blend between neighbouring bones for body, limbs and tail, at most 2 influences per vertex, weights normalized. Animation clips are NOT part of this change. Shape refinement: shoulders, neck ruff and thicker thighs to hide the gaps between ellipsoids, a more bushy tail on three bones, ears tilted back. Verification: unit tests on the file (armature, bones, skin, weights), posed Blender renders (arm and leg rotated) to prove the deformation, then an iPhone run. The procedural fox code stays until the final model exists.

### D17. Design before model (2026-10-21)
After several provisional iterations the user asked to reorder the work: (1) define the definitive visual design, (2) define variants and customization, (3) build the GLB from the approved design with independent materials and rig, (4) integrate. The style was decided by the user as soft, rounded and toy-like (Animal Crossing direction). The design sheet is `docs/pet-visual-design.md`; the fox comes first and is approved through Blender mockup renders (front, three-quarter, side, back) before any GLB is rebuilt. The integrated provisional fox is not changed until approval. The concept images stay references only (Q7).

### D18. Toy-style wolf GLB behind its own gate (2026-10-21)
The user approved the wolf mockup (original interpretation of `lobo.jpg`, no tracing, Q7 still open) and asked to use that model. The generator builds it with the same toy-style code path as the fox (rig fitted to its proportions, morph targets from 0, slots). The box wolf fixture is removed. The wolf descriptor is registered behind `ENABLE_GLB_WOLF`, closed until an iPhone run, exactly like the fox gate (D14). The diagnostics screen tests the new wolf asset.

### D19. Seamless skin (2026-10-21)
User feedback: the model has many imperfect structures; it must be finer, with soft edges and no visible joins between body parts. Ellipsoids that only overlap leave a crease at every intersection, so the generator now builds the skin as one continuous surface: the skin parts (torso, neck, head, ears, arms, legs, tail and the colored regions muzzle, chest, paws, tail tip, inner ear) are merged as a volume union, voxel-remeshed, smoothed and decimated; every face is labeled by the source part nearest to it, which gives (a) the contract node it belongs to (`Body`, `Neck`, `Head`, `Ear_L/R`, `Arm_L/R`, `Leg_L/R`, `Tail`) and (b) its material by zone (`mat_body`, `mat_muzzle`, `mat_chest`, `mat_paws`, `mat_tail_tip`, `mat_inner_ear`). The faces are split into one mesh per node with **custom normals copied from the merged surface** and skin weights computed on the merged surface and smoothed over its edges, so the cuts between meshes are invisible in shading and in deformation. Eyes, pupils, highlights, nose, mouth, cheek tufts and crest spikes stay separate overlay meshes. The node contract, the materials, the `Bone_` rig and the morph names do not change; `earSize_large` now lives on the ear meshes (the inner ear is a material zone of the ear mesh). Verification: tests that neighbouring meshes share boundary positions and normals, plus the existing contract tests, then renders reviewed by the user and an iPhone run.

### D10. Provisional model and licensing
The provisional `pet_provisional.glb` is only a pipeline fixture that conforms to the contract (named nodes and materials, `eyeSize_large`/`earSize_large` morph targets, an embedded neutral PNG/JPEG detail texture on `mat_body`, a simple bipedal hierarchy, optionally a minimal armature to prove skinning loads). It is produced with Blender 5.2 through the versioned Python script `tools/blender/generate_provisional_pets.py` (reproducible; Blender was installed with winget on the development machine). The earlier Node fallback generator is removed so there is one source of truth. It is not made by an AI model service and is never presented as final art. The concept images are not used as textures or geometry. `assets/models/pets/<species>/LICENSE.md` (or a `licenses.json`) records author, source, license and commercial-use verification per asset; a test fails if any `.glb` under `assets/models/pets/` has no license record. Third-party models are not added without that record.

### D11. Performance budgets
Device targets are undefined (Q4), so budgets are **hypotheses, not requirements**. The production spec lists initial hypotheses (starting point: character about 15k-25k triangles at most, one 1024x1024 or smaller base-color/detail texture set per species, at most about 6 materials and about 70 bones, at least 30 fps sustained during rotation, as in the PET-002 criterion) each marked "hypothesis" and refined with measurements. The change adds a measurement procedure (device model, OS, available memory, load time, texture memory estimate, JS heap observations, sustained FPS during 30 s of rotation with customization changes) to the README. Compatibility is never claimed for a device that was not tested; the test strategy covers one Android and one iOS device class when they are identified.

## Risks / Trade-offs

- [`GLTFLoader` or morph targets misbehave on RN] → device proof with the provisional GLB first (task group before wider work); keep procedural fallback; node-scale fallback specified only for eye/ear size if morph targets fail on a device.
- [`three` 0.170.0 limits loader features] → only core glTF 2.0 features allowed by the contract; no Draco/KTX2/meshopt in this change.
- [Provisional GLB mistaken for final art] → README, specs and the proposal state the visual goal is NOT MET until final models pass the acceptance checklist.
- [Cache leaks colors between instances] → clone materials per instance; covered by test.
- [Registry refactor regresses PET-002 behavior] → keep the existing 124 tests green before and after; add contract tests for descriptors.
- [Android and sustained FPS unverified] → recorded as NOT VALIDATED; no false green.
- [Bundle size and texture memory growth] → provisional texture kept small (at most 512x512), sizes measured and recorded, hypotheses refined with measurements.
- [Expo Go cannot decode embedded textures or run the chosen path] → texture spike first; document the limitation and alternatives; request approval before any development build.
- [Concept images have unverified provenance] → used as reference only; Q7 asks for confirmation before they become project assets.
- [Bipedal contract differs from the PET-002 quadruped fallback] → the fallback stays as legacy; the contract and validator describe only the new bipedal GLB.
- [Windows tooling] → `npx expo install` may fail with `spawn npm ENOENT`; use `npm install` with versions from `bundledNativeModules.json` if a dependency is needed (none planned).

## Migration Plan

1. Land contract, validator, loader and binder with unit tests, behind a descriptor that still points to procedural models (no visible change).
2. Add the provisional GLB and switch one species descriptor to `glb` on this branch for device validation.
3. If validation passes, switch both species; the procedural models stay registered as fallback.
4. Rollback: point the descriptors back to `procedural`; no data or persistence is involved.
5. Removal of procedural code is a separate future change after final models are accepted.

## Open Questions

Resolved on 2026-10-20 (decisions folded into the decisions above):
- **Q1:** Final models are produced in Blender for FIDUVI, fox first and wolf second, bipedal and rigged. No artist is assigned and no date is committed. This is an independent art dependency; the technical work proceeds without it, but the visual objective stays NOT MET until the final models are integrated and validated.
- **Q2:** Baked textures and PBR materials are required; PNG/JPEG embedded in the GLB. Real compatibility in Expo Go MUST be proven by the texture spike.
- **Q3:** Expo Go is the primary runtime. No development build or extra native dependency without a proven limitation and approval.
- **Q4:** Device models are pending. Budgets are hypotheses adjusted with measurements; device validation stays pending.
- **Q5:** Blender with a Python export script; a GLB from compatible tools is accepted if Blender is unavailable, with limitations documented.
- **Q6:** Secondary colors stay fixed per species; materials stay separate so later stories can customize them.

Still open:
- **Q7:** The concept images appear to be marketplace character renders. Who created them and under which license? Until confirmed they are reference only.
- **Q8:** Is Blender installed on the execution machine? If not, the provisional GLB comes from the fallback generator.
- **Q9:** Does the final art keep the fox and wolf rigs identical (same bone names), so animations can be shared? Default assumption: yes, one humanoid-compatible rig for both.

## Security, Observability, Configuration

- No network access: models are bundled; no remote model download in this change. No backend, secrets or personal data.
- Diagnostics: `__DEV__` warnings only for validation issues and load errors; no analytics.
- Configuration: only `metro.config.js` (asset extensions). No environment variables.

## Test Strategy

- TDD, domain: descriptor and contract constants, species definition shape (GLB species have no required proportions), `switchSpecies`/validation regression.
- Registry: every species id has a descriptor, unknown id falls back, adding a fake species needs no renderer change.
- Contract: validator accepts the provisional GLB (read with `fs` in Node) and rejects fixtures missing materials, nodes or morph targets.
- Binder: color applied in place to the right materials only; morph influences set; no resource created on config change.
- Lifecycle: cache reference counting and disposal with spies; stale-load cancellation on fast species switching.
- Boundary tests: extended to `rendering/glb/`; license-record test over `assets/models/pets/`.
- Component: loading and fallback rendering via mocked loader; customization panel tests remain unchanged.
- Quality gates: `npm run typecheck`, `npm run lint`, `npm test`, `npx expo install --check`, `npx expo-doctor`.
- Device validation per `docs/openspec-tasks-mandatory-steps.md`: record device, OS, runtime; missing devices are NOT VALIDATED.
