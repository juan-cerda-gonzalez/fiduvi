## Context

PET-003 (`pet-3d-glb-models`, stacked base of this branch) delivered and validated on an iPhone 12 Pro Max (iOS 26.6.2, Expo Go):
- loader `loadPetModelWithReport` (`expo-asset`, three file-read strategies, `GLTFLoader.parse`, Hermes globals shim, single `three` instance pinned in `metro.config.js`, texture error recording);
- asset contract `domain/petModelContract.ts` (version 1: required `mat_body`/`mat_eye`, optional region materials, node names, `Bone_` rig with 22 bones, morph targets `eyeSize_large`/`earSize_large`, Y-up, +Z forward, origin at feet);
- validator `validatePetModel`, binder `applyPetConfig` (`bodyColor` → `mat_body` only), cache with per-instance material clones, procedural fallback, `ENABLE_GLB_FOX`/`ENABLE_GLB_WOLF` gates, `/pet-diagnostics` screen;
- generator `mobile/tools/blender/generate_provisional_pets.py` (Blender 5.2.2): seamless skin (volume union, voxel remesh, smooth, decimate, per-node split with shared custom normals), script-computed skin weights, box-projected UVs, 64x64 neutral PNG on `mat_body`.

The integrated fox is `pet_provisional_fox.glb` (18,506 triangles, 687 KB, 40% head ratio, flat colors). Stack: `three@0.170.0`, `@react-three/fiber/native` 9.8.2, Expo SDK 57.

The user now supplies a FIDUVI reference sheet (`fiduvi.png`). Key readings of the sheet (the art target for this change):

| Trait | Reference reading |
| --- | --- |
| Height | About 3.5 to 4 heads tall (head about 25-29% of total height); small, cute body |
| Head | Rounded, wider than tall cheeks with outward cream fluff; orange forehead tuft |
| Eyes | Large, wide-set, teal iris `#19A595`, big dark pupil, one large and one small catchlight, dark upper lash line |
| Ears | Very large, pointed, upright, slightly outward; dark brown backs and tips `#4A2E24`; light pink-cream inner ear |
| Muzzle | Short, cream `#F7E7D9`, small dark nose, open happy smile with dark mouth and pink tongue |
| Body | Orange `#F36B2B`; cream chest and belly from chin to belly, fluffy at the chest |
| Limbs | Short; dark brown "stockings" on forearms and lower legs; big round paws |
| Tail | Very large and fluffy, curved, orange with a long cream tip |
| Fur | Soft, visible fur grain and tufts (not realistic strands) |
| Pose | Friendly, confident standing pose; T-pose given for modeling |

## Goals / Non-Goals

**Goals:**
- A professional fox GLB that matches the reference traits above, passes the PET-003 validator, and stays within mobile budgets.
- Reproducible source: versioned Blender script plus the saved `.blend`.
- Zero regression of the validated pipeline; reversible activation through a gate.
- Body color customization with all secondary regions fixed.
- Evidence: comparison renders, in-app screenshots, iPhone record; honest limitations.

**Non-Goals:**
- Wolf changes, animation clips, expression system, evolution, accessories, persistence.
- Removing the procedural fallback or the provisional fox GLB.
- `three` upgrade, drei, native dependencies, development builds, Draco/KTX2/meshopt, hair particles, alpha cards.
- Changing `PetConfig`, the loader, the binder semantics or `PetScene` lighting (see Risks for the lighting caveat). The cache changes only to keep the parsed clips (D11).
- Playing any animation; only the static `Pose_Display` is applied.

## Decisions

### D1. Scripted Blender modeling with a visual approval gate (Q2)
Quality bar: the goal is the highest artistic quality the automated process can reach, not an assembly of spheres and cylinders. Shapes are built as sculpt-like profiles (lofted cross-sections and curve-driven forms for head, cheeks, ears, torso, limbs and tail), merged into one seamless skin, with tufts and soft transitions; iterations cover modeling, materials, proportions and expression, and every iteration is rendered next to the matching crop of the reference sheet. If the ceiling of scripted modeling is reached before the user approves, the limitations are documented and the fox stays `provisional: true`; the architecture lets an artist replace it.
The agent builds the fox with a new script `mobile/tools/blender/generate_fiduvi_fox.py` that imports the shared helpers from `generate_provisional_pets.py` (seamless skin, labeling, rig fitting, skin weights, UVs, export, previews). To share code without copying it, the helpers that both scripts need move into `mobile/tools/blender/pet_mesh_lib.py`; `generate_provisional_pets.py` keeps producing byte-equivalent provisional GLBs (checked by a test on the exported structure, see test strategy).
- Modes: `--design-mockup <dir>` (renders only, assets untouched), `--export` (GLB + `.blend`), `--preview <dir>` (front, three-quarter, side, back in the display pose, the A bind pose, deformation poses, a provisional-vs-professional comparison sheet and a reference-vs-professional comparison sheet).
- The GLB is **not** integrated until the user approves the mockup renders (same rule as PET-003 D17).
- Limbs (user feedback 2026-10-29): arms and legs are sweeps of densely overlapping volumes along the bone path with a smoothly decreasing radius, so the remeshed surface is one tapered limb instead of a chain of visible round segments.
- Softer borders and limbs (user feedback 2026-11-05): zone borders are relaxed along the surface after the face labels are assigned (triple junctions stay fixed); limb paths and radii follow continuous curves instead of straight segments; a stronger smoothing pass applies only below the neck and on the tail, so the face keeps its details.
- Natural neck (user feedback 2026-11-05): the torso and shoulders move down and the neck gets slimmer and taller, so a neck shows under the head; the head and the total height stay as they are, which keeps the D2 ranges.
- Test integration (user decision 2026-10-29): the GLB may be added behind the closed `ENABLE_PROFESSIONAL_FOX` gate and checked on the device through `/pet-diagnostics` before the art approval; the gate opens only after the approval and the device run.
- *Alternative: human 3D artist.* Not rejected: it is the path to sheet-level fidelity. The contract, the gate and the tests are asset-agnostic, so an artist `.blend` exported with the production spec replaces `pet_fox.glb` without code changes (Q2).
- *Alternative: AI 3D generation service or marketplace model.* Rejected: licensing and topology/rig control; the license record requires `generatedByAiModelService: false` unless a later decision changes that.

### D2. Proportions and silhouette from the sheet
Target values (in meters, standing rest pose, origin at feet): total height 1.0 (normalized as in PET-003); head height 0.26-0.29; ear height (tip above head top) at least 0.55 × head height; eye height at least 0.22 × head height; tail length (diagonal of the `Tail` bounding box) at least 0.55 × total height and tail width (x size) at least 0.6 × torso (`Body`) width; muzzle depth (from the front of `Eye_L` to the front of `Head` along +Z) at most 0.35 × head depth (short, cute). These ranges are checked by tests on the exported GLB (D10) so the silhouette cannot drift silently.

### D3. Region materials and contract extension (contract version 2)
Contract version 2 adds, all optional: the four materials below, the morph target name `blink` (D5), and the clip names `Pose_Display`, `Idle`, `Breathe`, `Blink`, `Walk`, `Run`, `Stretch`, `Celebrate` (D11). A clip whose name is not in that list does not reject the model; it is listed as a warning in the load report shown by the diagnostics screen, so artists keep the reserved names.

Four optional materials are added to `OPTIONAL_MATERIAL_IDS`: `mat_ear_tip` (dark ear backs and tips), `mat_mouth` (dark mouth interior, overlay mesh `Mouth`), `mat_tongue` (overlay mesh `Tongue`) and `mat_eye_shine` (white catchlights; the provisional models reuse `mat_tail_tip` for them, which a future tail-tip color control would recolor). One material per region keeps every region independently customizable later.
- *Alternative: reuse `mat_paws` for ear tips and `mat_inner_ear` for the tongue (same colors today).* Rejected: a future paw-color or inner-ear control would recolor unrelated regions.
Fox region mapping:

| Region | Material | Color (authored) | Customizable |
| --- | --- | --- | --- |
| Main fur (head, torso, upper limbs, tail base) | `mat_body` | neutral fur texture, tinted by `bodyColor` (default `#F36B2B`) | Yes |
| Chest and belly | `mat_chest` | `#F7E7D9` | No |
| Muzzle, cheek fluff | `mat_muzzle` | `#F7E7D9` | No |
| Tail tip | `mat_tail_tip` | `#F7E7D9` | No |
| Forearms, lower legs, paws | `mat_paws` | `#4A2E24` | No |
| Ear backs and tips | `mat_ear_tip` | `#4A2E24` | No |
| Inner ear | `mat_inner_ear` | light pink-cream `#F2C9B8` | No |
| Iris | `mat_eye` | tinted by `eyeColor` (default `#19A595`) | Yes |
| Pupils, nose, lash line | `mat_nose` | near black `#1E1412` | No |
| Eye catchlights (`EyeShine_L/R`, `EyeShineSmall_L/R`) | `mat_eye_shine` | `#FFFFFF` | No |
| Mouth interior | `mat_mouth` | `#5A1E1E` | No |
| Tongue | `mat_tongue` | `#E9817F` | No |

The validator already treats unknown-but-optional materials as allowed; adding them to the constants makes them documented and covered by the duplicate-name check. `PET_MODEL_CONTRACT_VERSION` becomes 2; version-1 assets stay valid (no new required item). `applyPetConfig` is unchanged: it only touches `mat_body` and `mat_eye`, so every new material is fixed by construction.

### D4. Fur look within mobile limits
No particles and no alpha cards (contract D1 of PET-003). Fur reads through: (a) geometry tufts merged into the seamless skin (forehead tuft, cheek fluff, chest ruff, elbow and tail clumps) before voxel remesh; (b) a procedurally generated grayscale fur-stroke base-color texture on `mat_body` (512x512 PNG, near-white mean ≥ 0.8 so the tint keeps the hue), mapped with the existing box-projected UVs; (c) the same texture, darker variant not added (one texture only). `mat_chest`, `mat_muzzle`, `mat_tail_tip` MAY reuse the same texture image (shared image, no extra memory) with their authored factor. Roughness 0.8-0.9, metallic 0.

### D5. Face and expression
Default expression is "happy" from the sheet: open smile (mouth cavity cut into the muzzle, `mat_mouth` interior, `Tongue` mesh), brows implied by the lash line on the eye mesh, catchlights as separate overlay meshes. The eyes keep `eyeSize_large`, applied to iris, pupil, catchlights and lash line. For future blinking, the eye region gets upper eyelid geometry in `mat_body` hidden inside the head at rest and a morph target `blink` (influence 0 shows open eyes, 1 closes them) on the eyelid and lash meshes; it is not driven by any control or clip in this change. Expression iterations (smile width, eye shape, brow angle) are compared against the sheet's HAPPY and hero face.

### D6. Rig, slots and readiness
Same 22 `Bone_` bones (`RIG_BONE_NAMES`) refitted to the new proportions; tail chain of 3 bones covering the larger tail; at most 4 influences, normalized; posed preview renders (arm raised, knee bent, tail bent, head turned) are part of the visual review. `Slot_Head`, `Slot_Neck`, `Slot_Back` empties placed for the new proportions. **Bind (rest) pose: A-pose** (arms about 45° down), used only as the technical modeling and rigging pose (Q4). An A-pose is chosen over the sheet's T-pose because the shoulders deform less when the arms are relaxed for display and for exercise animations.

### D11. Relaxed display pose (Q4)
The user never sees the A-pose. The GLB contains one animation clip named `Pose_Display` with a single keyframe: arms relaxed along the body with paws slightly forward, slight weight shift, chest up, head tilted a few degrees, tail curved to one side, ears up. At runtime it is applied **once** after the model is cloned and before the first frame:
- The loader stores `gltf.animations` on the `Pet` root's standard `Object3D.animations` (same pattern as `extensionsUsed` in `userData`). `Object3D.copy` keeps that array (`source.animations.slice()` in `three@0.170.0`), so the cached source and every `SkeletonUtils.clone` instance share the same read-only clip objects; the cache needs no new structure. The load report lists clip names that are not reserved as `animationWarnings`.
- New `rendering/glb/applyDisplayPose.ts`: finds the clip by name, samples every track at t = 0 with the track interpolant, and writes position/quaternion/scale to the nodes of **this instance** by name, then updates world matrices. No `AnimationMixer` and no per-frame work. Returns issues instead of throwing when a bone is missing; a model without the clip is left in its bind pose with no issue.
- `usePetGltf` calls it on the fresh instance right after validation and before reporting `ready` (no side effect during render); the ready state carries `poseIssues`, which the diagnostics screen shows and `__DEV__` logs. A hook option `applyDisplayPose` (default `true`) lets the diagnostics screen show the bind pose. If the clip is missing (provisional fox and wolf) the model stays as today, so PET-003 behavior is unchanged.
- Framing: `GlbPetModel` computes the bounds with `Box3.setFromObject(scene, true)` (precise). In `three@0.170.0` a skinned mesh's `getVertexPosition` applies the bones' `matrixWorld`, so the posed fox is framed correctly.
- Reserved clip names in the contract (no clip shipped except `Pose_Display`): `Idle`, `Breathe`, `Blink`, `Walk`, `Run`, `Stretch`, `Celebrate`. A later story plays them with an `AnimationMixer` on the same rig.
- *Alternative: export the mesh already posed and bind the rig in that pose.* Rejected: a relaxed bind pose makes future arm-raising animations (stretch, celebrate) deform badly at the shoulders.
- *Alternative: hardcode bone rotations in TypeScript.* Rejected: art data in code; it breaks when an artist replaces the model.
- Device risk: posed skinned meshes have not been shown in Expo Go yet. The diagnostics screen offers a "bind pose / display pose" toggle so the device run proves both.

### D12. Reference sheet storage (Q1)
The sheet is copied to `docs/reference/pet-004/fiduvi_fox_reference_sheet.png` with `docs/reference/pet-004/ORIGIN.md`: AI-generated concept reference made for FIDUVI, authorized by the user on 2026-10-29 for modeling reference and repository storage, not a texture, not shipped in the app bundle, and the result of a third-party content check (logos, watermarks, text, recognizable existing characters). The check is done visually by the agent before the commit and confirmed by the user; if anything third-party is found, the image is not committed and the finding is reported. It is outside `mobile/`, so Metro never bundles it.

### D13. Source versioning (Q5)
Versioned: `generate_fiduvi_fox.py`, `pet_mesh_lib.py`, `source/fiduvi_fox.blend` and `pet_fox.glb`. Git LFS 3.5.1 is installed on the development machine. If the `.blend` exceeds 10 MB, it is tracked with Git LFS (`.gitattributes` rule `mobile/tools/blender/source/*.blend filter=lfs diff=lfs merge=lfs -text`) after confirming the GitHub remote accepts LFS objects; the source is never dropped. The regeneration procedure (Blender version, exact command, expected output and checksum record) is written in `mobile/tools/blender/README.md`. Determinism: fixed random seeds for tufts and texture strokes so two runs produce the same structure.

### D7. Asset location, license and gate
- File: `mobile/assets/models/pets/fox/pet_fox.glb`; referenced by a new literal `require` in `glbAssets.ts` (`PROFESSIONAL_FOX_GLB_ASSET`).
- License key `pet-fox` in `licenses.json`: author FIDUVI team, source the new script, `generatedByAiModelService: false`, `provisional: true` until the acceptance checklist and the iPhone run pass; then `provisional: false` and the descriptor is declared final (validator requires the armature).
- Gate `ENABLE_PROFESSIONAL_FOX` in `glbFeatureFlags.ts`, shipped `false` until the iPhone run passes. Registry resolution for the fox: gate open → `pet_fox.glb` descriptor; gate closed → current provisional fox descriptor (unchanged behavior). In both cases the procedural fox is the fallback. `ENABLE_GLB_FOX = false` still forces procedural (it remains the master switch).
- The provisional fox GLB stays bundled until a later change removes it (rollback path and comparison evidence).

### D8. Palette and defaults (Q3)
`PET_COLORS` gains `FIDUVI orange #F36B2B` and `FIDUVI teal #19A595`; the fox defaults become those two. Defaults stay per species; the wolf defaults and identity are unchanged. Existing swatches are not removed, so configs with old colors stay valid (`petConfigValidation` accepts every palette entry). Fixed fox colors from the sheet: cream `#F7E7D9` (chest, muzzle, tail tip) and dark brown `#4A2E24` (paws, ear tips).

### D9. Spec placement
`pet-glb-models` exists only as a delta inside the unarchived PET-003 change, so it cannot be MODIFIED from here. The contract additions are specified in the new capability `pet-professional-fox`. When PET-003 is archived first, the archive of this change must also fold the four optional materials, the `blink` morph, the reserved clip names and contract version 2 into `openspec/specs/pet-glb-models/spec.md` (task in tasks.md).

### D10. Evidence
- Blender renders (front, three-quarter, side, back, posed) and a comparison sheet provisional vs professional at the same camera, saved to `docs/evidence/pet-004/` (PNG, at most 1024 px wide each).
- In-app screenshots from the user's iPhone (main screen and diagnostics, default color and one other body color) saved to the same folder when provided.
- Reference comparison sheets place each render next to the matching crop of the reference (turnaround views, hero face, HAPPY expression); the reference itself lives in `docs/reference/pet-004/` (D12).

## Architecture and affected layers

| Layer | Change |
| --- | --- |
| `domain/` | `petModelContract.ts` (3 optional materials, version 2); `petSpecies.ts` (`PET_COLORS`, fox defaults) |
| `rendering/` | `glbAssets.ts` (new require), `glbFeatureFlags.ts` (new gate), `speciesModelRegistry.ts` (fox descriptor selection) |
| `rendering/glb/` | `petModelCache.ts` keeps clips; new `applyDisplayPose.ts`; `GlbPetModel.tsx` applies the pose once and frames after posing; load report lists unknown clip names as warnings |
| `diagnostics/` | Model selector provisional / professional fox; bind pose / display pose toggle |
| `assets/` | `models/pets/fox/pet_fox.glb`, `licenses.json` |
| `tools/blender/` | `pet_mesh_lib.py` (extracted helpers), `generate_fiduvi_fox.py`, `source/fiduvi_fox.blend`, `README.md` (regeneration) |
| Repository | `.gitattributes` only if the `.blend` exceeds 10 MB (Git LFS) |
| Docs | `docs/reference/pet-004/` (sheet and `ORIGIN.md`), `docs/pet-visual-design.md`, `docs/pet-model-production-spec.md`, `mobile/README.md`, `docs/frontend-standards.md`, `docs/evidence/pet-004/` |

## Configuration

Only the compile-time constant `ENABLE_PROFESSIONAL_FOX`. No environment variables, no `app.json` change, no `metro.config.js` change (the `fox/` folder uses the existing `glb` asset extension).

## External integrations

None at runtime (bundled asset, no network). Tooling: Blender 5.2.2 (local). Device: user's iPhone with Expo Go.

## Validation

- Build-time: the Jest test suite parses `pet_fox.glb` with Node (`fs`) and runs `validatePetModel` plus fox-specific checks (D2 proportions, D3 materials, D4 texture, D6 rig, budgets).
- Runtime: unchanged validator; a validation failure renders the procedural fox.
- Visual: user approval of mockup renders before integration; acceptance checklist before `provisional: false`.

## Error handling

Unchanged from PET-003: load, texture or validation errors → procedural fox, `__DEV__`-only logs, load report in diagnostics with real errors and FAIL verdict on any texture error. Rollback: set `ENABLE_PROFESSIONAL_FOX = false` (provisional GLB) or `ENABLE_GLB_FOX = false` (procedural).

## Security

No secrets, network, personal data or new permissions. License record mandatory (test). No third-party or AI-service-generated content. The reference sheet is not shipped in the app bundle.

## Observability

`__DEV__` warnings only (existing). The diagnostics screen shows which fox asset is loaded, byte size, load timings, texture decode result and fallback state.

## Retry, timeout and caching

Unchanged: existing parse timeout, no retry, module-level cache keyed by asset id (provisional and professional fox are different asset ids, so both can be cached during comparison; the cache bound of "active species plus the one being loaded" applies per asset id and is verified with the diagnostics toggle).

## Performance budgets (hypotheses until measured)

At most 25,000 triangles (existing test limit); one 512x512 PNG texture (shared by fur materials); at most 14 materials; 22 bones; GLB size at most 1.5 MB. Measured on the iPhone: load time, sustained FPS during 30 s rotation (target ≥ 30 fps, PET-002 criterion), and memory observation, recorded in the README. If the FPS target fails, reduce triangles first, then the texture to 256x256.

## Test strategy

- TDD: write failing tests first for every new constant, gate behavior and asset check; observe red before implementing (record honestly if not observed).
- Domain: contract version 2 and optional material ids; `PET_COLORS` contains the two new colors; fox defaults; wolf defaults unchanged; `petConfigValidation` regression.
- Registry: gate closed → provisional fox descriptor; gate open → `pet_fox.glb` descriptor with license key `pet-fox` and procedural fallback; `ENABLE_GLB_FOX = false` → procedural regardless; wolf unaffected.
- Asset (`professionalFoxModel.test.ts`, Node parse): validator no issues; all D3 materials exist and are distinct; triangle, texture, material, bone and size budgets; proportion ranges (D2); morph targets on eyes, pupils, catchlights and ears at influence 0; slots present; skin weights normalized; seamless-skin boundary checks reused from PET-003; neutral texture mean brightness ≥ 0.8.
- Display pose: `applyDisplayPose` writes the sampled values to the instance bones only (the cached source skeleton and other instances unchanged); missing clip leaves the bind pose and returns an issue; missing bone is reported and the rest of the pose is applied; no `AnimationMixer` is created; `GlbPetModel` applies it before computing framing; the provisional fox and wolf (no clip) render exactly as before.
- Asset pose checks: `pet_fox.glb` has the `Pose_Display` clip with tracks only for contract bones; after applying it, both hands are below the shoulders (arms relaxed) and the feet stay within 1 cm of y = 0; the bind pose has the arms between 30° and 60° below horizontal (A-pose); the `blink` morph exists at 0.
- Binder regression on the real asset: changing `bodyColor` changes only `mat_body`; `mat_chest`, `mat_tail_tip`, `mat_muzzle`, `mat_paws`, `mat_ear_tip` keep their colors.
- Provisional generator regression: after the helper extraction, the regenerated provisional fox and wolf still pass the existing provisional model tests.
- License test covers the new file.
- Quality gates: `npx tsc --noEmit`, `npx expo lint`, `npm test`, `npx expo install --check`, `npx expo-doctor`, `npx expo export --platform ios` (asset bundled, MD5 match), `/verify`.
- Device: iPhone run by the user with the README steps; Android NOT VALIDATED.

## Deployment / environment considerations

Expo Go only. Branch `feature/PET-004-mobile` is stacked on `feature/PET-003-mobile`; merge PET-003 first, then rebase this branch on `main`. Shipping with the gate closed is a no-op for users.

## Risks / Trade-offs

- [Script cannot reach sheet fidelity] → visual gate, documented limitations, artist path (Q2) with no code change.
- [Fur detail costs triangles/memory] → budgets enforced by tests and measured on device.
- [Flat look under the current two-light `PetScene`] → evaluate in diagnostics on device; any lighting change is a spec update (CLAUDE.md 6.7), not done silently.
- [Helper extraction breaks the provisional generator] → provisional model tests must stay green after regeneration; GLB MD5 changes are acceptable only if all structural tests pass.
- [Palette change visible for all species] → Q3; easy revert (constants only).
- [Stacked branch drift] → rebase after PET-003 merge; this change does not edit PET-003 artifacts.
- [User-reported device evidence only] → record exactly what was reported; screenshots requested; FPS NOT MEASURED unless measured.

## Migration Plan

1. Land contract v2, palette, display-pose code (no-op for clip-less models), gate (closed) and tests: no visible change except the two new swatches and the fox default colors.
2. Mockup renders (front, three-quarter, side, back in the display pose, plus reference comparisons) → user approval.
3. Export `pet_fox.glb`, license, asset tests, `expo export` check.
4. iPhone run with the gate opened locally through the diagnostics screen; on PASS set `ENABLE_PROFESSIONAL_FOX = true`.
5. Acceptance checklist → `provisional: false`, README visual objective for the fox MET (wolf still NOT MET).
6. Rollback: gate false.

## Resolved decisions (user, 2026-10-29)

- **Q1 (reference provenance):** `fiduvi.png` is an AI-generated concept reference made for FIDUVI. Authorized as a 3D modeling reference and for repository storage after checking it has no unauthorized third-party content; never used as a texture; origin documented (D12).
- **Q2 (who models):** Claude, with reproducible Blender Python scripts, aiming at the highest achievable quality (not simple primitives), iterating on modeling, materials, proportions and expressions with comparison renders against the reference. No artist assigned; an artist can replace the model later without architecture changes. A working GLB does not make the fox finished (D1).
- **Q3 (palette):** fox defaults `#F36B2B` fur and `#19A595` eyes, cream chest/muzzle/tail tip, dark brown paws; added to the existing customization; defaults per species; the wolf identity is unchanged (D8).
- **Q4 (display pose):** the app shows a natural, relaxed, friendly pose (arms relaxed, smiling, positive energy); the T/A-pose is only for modeling and rigging; the structure is ready for idle, breathing, blink, walk, run, stretch and celebrate animations, none required now (D6, D11).
- **Q5 (`.blend`):** version the `.blend`, the script and the GLB; use Git LFS rather than dropping the source if the file is too large; document regeneration (D13).

## Open Questions

- **Q6 (LFS on the remote):** if the `.blend` exceeds 10 MB, does the GitHub repository accept Git LFS objects (quota)? Checked when the size is known; the source is never dropped.
- **Q7 (skinned pose on device):** applying `Pose_Display` to a skinned mesh in Expo Go is unproven; answered by the iPhone run (task group 9).
