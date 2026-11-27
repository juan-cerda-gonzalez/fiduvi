# Pet Model Production Specification (GLB)

Technical and artistic contract for the 3D pet models used by FIDUVI. It is the reference for the Blender art work (change `pet-3d-glb-models`, PET-003) and for the validator in `mobile/src/features/pet/rendering/glb/validatePetModel.ts`. The identifiers below are defined once in `mobile/src/features/pet/domain/petModelContract.ts`.

## Table of Contents
- [Status](#status)
- [Code deliverables versus art deliverables](#code-deliverables-versus-art-deliverables)
- [Reference material](#reference-material)
- [Character requirements](#character-requirements)
- [Asset contract](#asset-contract)
- [Customization](#customization)
- [Rig and animation readiness](#rig-and-animation-readiness)
- [Textures and materials](#textures-and-materials)
- [Mobile budgets (hypotheses)](#mobile-budgets-hypotheses)
- [Blender export checklist](#blender-export-checklist)
- [Licensing](#licensing)
- [Acceptance checklist](#acceptance-checklist)
- [Adding a species](#adding-a-species)
- [Known limitations](#known-limitations)

## Status

| State | Meaning | Status |
| --- | --- | --- |
| A. Technical pipeline | Loader, contract, validator, binder, registry, tests | Implemented and unit tested; device proof pending |
| B. Provisional model | Toy-style provisional fox (seamless skin, about 18.5k triangles, rigged) and wolf (seamless skin, about 20.5k triangles, rigged) generated with Blender by `mobile/tools/blender/generate_provisional_pets.py` | Generated and bundled by Metro; provisional fox is the default fox (`ENABLE_GLB_FOX = true`; the first fox version was verified on an iPhone in Expo Go on 2026-10-20, the seamless version only by user report); wolf GLB is the default wolf (`ENABLE_GLB_WOLF = true`, 2026-10-21, user-reported iPhone check) |
| C. Final professional model | Fox first, then wolf, authored in Blender | **Blocked (art)**: no artist assigned, no date committed |
| D. Mobile validation | Physical iOS and Android devices in Expo Go | **Partial**: one iPhone 12 Pro Max (iOS 26.6.2, Expo Go) passed the provisional fox; Android NOT VALIDATED |

The professional visual objective is **NOT MET** until C and D are done. The concept images are references, not 3D assets.

## Code deliverables versus art deliverables

| Deliverable | Kind | Owner |
| --- | --- | --- |
| Loader, validator, binder, cache, registry, tests | Code | Development |
| Provisional GLB fixtures and their generator | Code (pipeline fixture) | Development |
| This specification | Documentation | Development |
| Final fox and wolf GLB models, textures and rigs | **Art** | FIDUVI 3D asset production (no artist assigned) |
| License verification of any third-party asset | Art and legal | Asset production |

## Reference material

`fox-concept` and `wolf-concept` are the official visual references (stylized, friendly, bipedal cartoon characters). They are concept images, not assets: do not use them as textures, do not trace or redistribute them until their origin and license are confirmed (open question Q7 of the change).

## Character requirements

- Stylized, friendly and expressive; professional game-character quality.
- Mostly bipedal anatomy with articulated arms and legs, able to represent walking, running, jumping and squatting.
- Fox first, wolf second, with a consistent art identity and clearly different silhouettes and proportions (ears, muzzle, tail).
- Topology prepared for deformation: edge loops around shoulders, elbows, hips, knees, neck and tail base.

## Asset contract

Contract version: **2** (PET-004, `professional-fox-model`). Version 2 only adds optional items, so every version 1 model stays valid:
- optional materials `mat_ear_tip`, `mat_mouth`, `mat_tongue`, `mat_eye_shine`;
- optional morph target `blink` (eyelids; 0 open, 1 closed);
- reserved animation clip names `Pose_Display`, `Idle`, `Breathe`, `Blink`, `Walk`, `Run`, `Stretch`, `Celebrate`. A clip with another name does not reject the model; it is listed as a warning in the load report.

### File
- Binary glTF 2.0 (`.glb`), exported from Blender, stored under `mobile/assets/models/pets/<group>/`.
- Core glTF only. Allowed extensions: `KHR_mesh_quantization`, `KHR_texture_transform`. **Not supported:** Draco, meshopt, KTX2/Basis, other material extensions.

### Hierarchy and names

```
Pet                      (root node, exact name)
├── Armature             (required for final models; skinned meshes bound to it)
├── Body
├── Head
├── Eye_L, Eye_R
├── Ear_L, Ear_R
├── Arm_L, Arm_R
├── Leg_L, Leg_R
└── Tail
```

Additional meshes (chest, muzzle, paws, hands) are allowed under `Pet`. Names are case-sensitive and unique.

### Materials (one glTF material per region)

| Material name | Required | Customizable now | Notes |
| --- | --- | --- | --- |
| `mat_body` | yes | **body color** | Neutral detail texture so the tint keeps the detail |
| `mat_eye` | yes | **eye color** | |
| `mat_muzzle` | if the art has it | no (fixed per species) | Fox: cream. Wolf: light |
| `mat_chest` | if the art has it | no (fixed per species) | Fox: cream. Wolf: light |
| `mat_tail` | if the art has it | no | Wolf: species tail pattern |
| `mat_tail_tip` | if the art has it | no | Fox: light tail tip |
| `mat_nose` | if the art has it | no | |
| `mat_inner_ear` | if the art has it | no | |
| `mat_paws` | if the art has it | no | Professional fox: forearms, lower legs and paws |
| `mat_ear_tip` | if the art has it | no | Contract v2. Professional fox: dark ear backs and tips |
| `mat_mouth` | if the art has it | no | Contract v2. Mouth interior |
| `mat_tongue` | if the art has it | no | Contract v2. Tongue mesh `Tongue` |
| `mat_eye_shine` | if the art has it | no | Contract v2. White eye catchlights (provisional models use `mat_tail_tip`) |

Every region that exists in the art MUST use its own material, so future stories can make chest, muzzle, tail and details customizable without re-authoring the model. Material names must be unique across the file.

### Space
- Y-up, **+Z forward**, 1 unit = 1 meter, transforms applied (scale 1, rotation 0), root scale 1.
- Origin at the center of the feet, lowest vertex at y = 0 (tolerance 1 cm).
- Rest pose: A-pose or T-pose, documented per model. The professional fox uses an **A-pose** bind pose (upper arms 30-60 degrees below horizontal) that is never shown in the app; the displayed pose comes from the `Pose_Display` clip (see Rig and animation readiness).
- The app scales the model to a fixed display height, so absolute size is not critical, but proportions between parts are.

## Customization

| `PetConfig` field | Model representation |
| --- | --- |
| `bodyColor` | `mat_body` base color factor (multiplies the base color map) |
| `eyeColor` | `mat_eye` base color factor |
| `eyeSize` (`normal`/`large`) | Morph target `eyeSize_large` on both eye meshes; influence 0 or 1 |
| `earSize` (`small`/`large`) | Morph target `earSize_large` on both ear meshes; influence 0 or 1 |

- A control is available only if the model really supports it: the app detects the morph targets and the species definition must list only supported values.
- Morph targets are named in Blender as shape keys and exported with "Shape Keys" enabled. Reserve further shape keys (for example body-shape changes for future physical transformations) with the prefix `body_`; they are not used by this change.
- Secondary colors (cream chest and muzzle, tail tip) are authored in their materials and are not changed by `PetConfig`.

## Rig and animation readiness

- Humanoid-compatible armature: hips, spine, chest, neck, head, shoulders, upper and lower arms, hands, upper and lower legs, feet, and a tail chain.
- Bone names carry the prefix `Bone_` (for example `Bone_Hips`, `Bone_UpperArm_L`, `Bone_Tail_1`) so they never collide with mesh nodes such as `Head` or `Tail`; the full list is `RIG_BONE_NAMES` in `petModelContract.ts`. The provisional fox has 22 bones and script-computed weights (2 influences at most); animation clips are not included.
- Fox and wolf use the same bone names so that animation clips can be shared (assumption, open question Q9).
- Animation clips are not part of this change. Target clips for later: idle, walk, run, jump, squat.
- Weights normalized, at most 4 influences per vertex, no unapplied modifiers.
- **Display pose (contract v2):** a model MAY include the clip `Pose_Display`, a single keyframe with tracks only for contract bones. The app samples it at t = 0 and applies it once to each instance's bones after loading (no `AnimationMixer`, no per-frame work); framing uses the posed bounds. A model without it is shown in its bind pose.
- **Reserved clips (contract v2):** `Idle`, `Breathe`, `Blink`, `Walk`, `Run`, `Stretch`, `Celebrate` for later stories; the morph target `blink` closes the eyelids.
- **Bone axes relied on by the code animation (UX-002, 2026-11-24):** the Hogar exercise greetings (wave, jumping jacks, high knees, lateral raises) are animated in code on top of the display pose (`rendering/animation/`), using these local axes measured on every bundled GLB:

  | Bone | Axis | Motion |
  | --- | --- | --- |
  | `Bone_UpperArm_R` / `Bone_UpperArm_L` | +Z / −Z | raise the arm sideways and up |
  | `Bone_UpperArm_R` / `Bone_UpperArm_L` | −X | swing the arm forward |
  | `Bone_Hand_R` | +Z | wave the hand |
  | `Bone_UpperLeg_R` / `Bone_UpperLeg_L` | +Z / −Z | open the leg sideways |
  | `Bone_UpperLeg_R` / `Bone_UpperLeg_L` | −X | lift the thigh forward |
  | `Bone_LowerLeg_R` / `Bone_LowerLeg_L` | +X | bend the knee (shin back) |
  | `Bone_Tail_1` | Z | wag the tail sideways |

  Every model MUST keep these orientations. `applyPetMotion.test.ts` checks each exercise on every bundled GLB (hands above the shoulders, feet wider apart, one foot above the other with the opposite arm forward), so a new or re-exported model that changes a bone roll fails CI.

  **Arm raise limit (95°):** the professional fox has short arms and a head wider than its shoulders (head x −0.205..0.188, right shoulder x −0.125): above about 95° a hand enters the head silhouette and disappears from the front (seen on the iPhone, 2026-11-24). The code caps every sideways arm raise at 95° and a test samples every exercise on every GLB, failing if a hand enters the `Head` mesh bounds. A future model with longer arms or a narrower head could lift the limit; change `MAX_ARM_RAISE_RADIANS` only together with that test.

## Textures and materials

- PBR metallic-roughness materials with PNG or JPEG textures **embedded in the GLB**.
- Baked detail is allowed (localized ambient occlusion, fur finish) when it adds value and is compatible with customization. Customizable materials use a neutral (near-white or grayscale) base color map.
- No hair particle systems, no alpha-blended fur cards; alpha test only with a measured cost.
- Power-of-two sizes. Expo Go decoding of embedded textures MUST be proven by a device test; see Known limitations.

## Mobile budgets (hypotheses)

These are **hypotheses** to start from, not requirements. They must be refined with measurements on physical devices (device models are still undefined).

| Item | Hypothesis | Measurement that confirms it |
| --- | --- | --- |
| Triangles per character | 15,000 to 25,000 at most | Pending (frame rate on the target devices) |
| Texture set per species | 1024x1024 or smaller | Pending (memory and load time) |
| Materials per character | About 6 | Pending (draw calls) |
| Bones | About 70 at most | Pending |
| Sustained frame rate while rotating | At least 30 fps for 30 s (PET-002 criterion) | Pending |
| Load time | To be measured | Pending |

## Blender export checklist

1. Apply all modifiers (except the armature) and all transforms (Ctrl+A, All Transforms).
2. Check names against the hierarchy and material table; remove unused materials.
3. Origin at the feet, lowest vertex at y = 0, facing +Z in glTF space (Blender -Y forward when exporting with "+Y Up").
4. Shape keys `eyeSize_large` and `earSize_large` defined on the eye and ear meshes.
5. Export: glTF Binary (.glb), "+Y Up", Apply Modifiers on, Shape Keys on, Skinning on, Images: Automatic (PNG/JPEG embedded), Compression (Draco) **off**.
6. Run the validator (the unit test for the model) and inspect it in the app.

## Licensing

- Every `.glb` under `mobile/assets/models/pets/` needs a record in `mobile/assets/models/pets/licenses.json` with author, source, license, commercial-use verification and whether it is provisional. A test fails if a model has no complete record.
- Do not add third-party models without verifying commercial-use rights.
- Models are not generated by AI model services.

## Acceptance checklist

A final model is accepted only when all items pass:

- [ ] Follows the contract (validator reports no issues, armature present).
- [ ] Matches the concept reference and keeps a consistent identity with the other species.
- [ ] Silhouette and proportions differ clearly from the other species.
- [ ] Body and eye colors apply to the right regions without affecting chest, muzzle, tail tip.
- [ ] Eye and ear morph targets produce visible, clean results.
- [ ] Texture detail remains visible after a body color change.
- [ ] Loads, switches and rotates in Expo Go on one physical device per platform; results recorded in `mobile/README.md`.
- [ ] Measured frame rate, load time and memory recorded; budgets updated.
- [ ] License record complete and commercial use verified.

### Professional fox (PET-004) acceptance

The professional fox additionally passes the visual acceptance checklist in `docs/pet-visual-design.md` ("Professional fox (PET-004)"). Every item, technical and visual, is recorded as **PASS**, **FAIL** or **NOT VALIDATED** with its evidence (test name, render file, iPhone screenshot or user statement). The fox stays `provisional: true` and PET-004 is not complete until the user approves the artistic result and the iPhone run in Expo Go passes; a model that only loads and renders is not accepted.

| # | Item | Result | Evidence |
| --- | --- | --- | --- |
| T1 | Validator: no issues, armature, A bind pose | PASS (2026-11-05) | `professionalFoxModel.test.ts` |
| T2 | Region materials and authored colors | PASS (2026-11-05) | `professionalFoxModel.test.ts` |
| T3 | Proportions within ranges | PASS (2026-11-05) | `professionalFoxModel.test.ts` |
| T4 | Budgets: triangles, materials, bones, texture, size | PASS (2026-11-05) | `professionalFoxModel.test.ts` |
| T5 | Morphs `eyeSize_large`, `earSize_large`, `blink` at 0; slots | PASS (2026-11-05) | `professionalFoxModel.test.ts` |
| T6 | `Pose_Display` relaxes the arms; feet on the ground | PASS (2026-11-05) | `professionalFoxModel.test.ts` |
| T7 | Body color changes only `mat_body` | PASS (2026-11-05) | `professionalFoxModel.test.ts` |
| T8 | Bundled by Metro; reference sheet not bundled | PASS (2026-11-05) | `expo export` record in `mobile/README.md` |
| V1-V8 | Visual checklist items | PASS (2026-11-09), with the limitations listed in `mobile/README.md` ("PET-004 limitations": fur without strands, small marks where zones meet, armpit pinch with the arm fully raised) | Renders in `docs/evidence/pet-004/`, user approval of v14 and the iPhone run (user statements) |
| V9 | Approved by the user | PASS (2026-11-05, v14) | User statement |
| D1 | iPhone: load, texture, pose, rotation, colors, morphs | PASS (2026-11-09, iPhone 12 Pro Max, iOS 26.6.2, Expo Go SDK 58) | User statement, `mobile/README.md` |
| D2 | iPhone: 30 s rotation frame rate | PASS by user observation (smooth); frame rate NOT MEASURED | User statement |
| D3 | Android | NOT VALIDATED (no device) | |

## Adding a species

1. Add the definition in `domain/petSpecies.ts` (id, label, defaults, supported options; `proportions` only for a procedural fallback).
2. Add the conforming GLB and its license record under `mobile/assets/models/pets/`.
3. Add one descriptor in `rendering/speciesModelRegistry.ts` (`kind: 'glb'`, asset, contract version, license key, `isFinal`, fallback).
4. Run the tests. `PetScene`, `PetCanvas` and `PetModel` do not change.

## Known limitations

- Decoding embedded PNG textures with `GLTFLoader` in Expo Go was proven on one iPhone (2026-10-20). It needs a single `three` copy (Metro pins it in `metro.config.js`) and the Hermes shims in `glb/hermesGlobals.ts`. JPEG textures, Android and larger textures are not validated.
- `three` is pinned to 0.170.0 (newer versions failed on iOS in Expo Go).
- The provisional fox is stylized but built from ellipsoids by a script (seamless merged skin, 22-bone rig without animation clips); the wolf is built the same way (about 20.5k triangles, same rig). Neither is the final art and both only validate the pipeline.
- Android and sustained frame rate are not validated.
