## Why

PET-001 and PET-002 validated the 3D viewer, the `PetConfig` contract, the species registry and the customization UI, but both species are assembled from Three.js primitives (sphere, cone, cylinder). They cannot reach the visual quality of a modern virtual-pet game. The next step is a rendering architecture that loads authored GLB models prepared in Blender, so that final art can be dropped in without reworking the renderer.

The final artistic models do not exist yet. This change delivers the code, contracts, tests and production specification; the professional art is a separate deliverable.

## Product direction (resolved open questions, 2026-10-20)

- The pet is friendly, expressive and **mostly bipedal** (arms and legs), meant to walk, run, jump and squat in the future. Final models are produced for FIDUVI in Blender: **fox first**, wolf second, with a consistent art identity.
- Reference art: `fox-concept` and `wolf-concept` (provided as `zorro.jpg` and `lobo.jpg`). They are concept references, **not** 3D assets, and are not used as textures or models.
- Final models use PBR materials and baked textures (PNG/JPEG embedded in the GLB) optimized for mobile; hair particle systems are excluded.
- **Expo Go is the primary runtime.** No development build and no new native dependency without a proven limitation and explicit approval.
- Device targets are not yet defined; budgets are hypotheses to be adjusted from measurements.
- Final art has no assigned artist and no committed date; it is an independent dependency.

## Progress states (tracked separately, never merged)

| State | Meaning | Status at `/new` |
| --- | --- | --- |
| A. Technical pipeline implemented | Loader, contract, validator, binder, registry, tests | Not started |
| B. Provisional model integrated | Provisional GLB with embedded texture validated in Expo Go | Not started |
| C. Final professional model integrated | Fox then wolf from Blender, accepted against the checklist | **Blocked (art)** |
| D. Mobile validation completed | Physical iOS and Android devices, FPS and memory recorded | **Pending devices** |

PET-003 MUST NOT be declared complete while C or D is open.

## Source

Direct story **PET-003 — Integración de mascotas 3D profesionales** (supplied in the `/new` input; Jira was not queried). Depends on PET-001 and PET-002 (both archived).

## Problem

- Species models are procedural and hardcoded to unit primitives. A GLB cannot be loaded, and no contract defines what an authored model must contain.
- `PetSpeciesDefinition.proportions` describes primitive geometry (radii, lengths). It is meaningless for an authored mesh.
- Eye and ear size are applied by scaling primitive meshes. There is no defined way to size parts of an authored model.
- No documented Blender-to-app pipeline exists (naming, materials, scale, orientation, budgets, licensing).

## Objective

Introduce a reusable GLB loading and rendering path with a stable asset contract, keep `PetConfig` and the customization UI unchanged, and validate the pipeline with a provisional GLB. The professional visual goal is **not** met by this change until the final Blender models are delivered and accepted.

## What Changes

- Add a GLB model loader (Three.js `GLTFLoader` + `expo-asset`) with loading, error and fallback states and explicit disposal, including **embedded PNG/JPEG texture decoding proven in Expo Go**.
- Add an **asset contract** (stable material ids, bipedal node names, armature, morph target names, scale/orientation/origin, texture rules) and a runtime validator that rejects non-conforming GLBs.
- Add a **customization binder** that maps `PetConfig` to the model: body and eye color through named materials (tint over a neutral baked detail texture so texture detail is kept), eye and ear size through morph targets (or named node scale as a defined fallback).
- Extend the species registry so each species points to either a procedural model or a GLB asset descriptor, with no per-species branching in `PetScene`/`PetCanvas`.
- Split species data in `domain/`: keep options, defaults, supported values and accent colors; move primitive `proportions` behind the procedural implementation so GLB species do not carry meaningless numbers.
- Add `assets/models/pets/<species>/` structure, a provisional GLB used only to validate the pipeline, and its license record.
- Add Metro configuration so `.glb` is bundled (merging Expo default `assetExts`).
- Add the Blender production specification and a model acceptance checklist in `docs/`.
- Update lighting for authored materials, shared by both species.
- Keep the procedural implementation as a fallback and as a regression reference; it is **not** removed in this change.

## Keep / Refactor / Replace

| Area | Decision |
| --- | --- |
| `PetConfig`, `petConfigValidation`, `switchSpecies`, `petPalette` | **Keep** (contract unchanged) |
| `SpeciesSelector`, `ColorPicker`, `OptionToggle`, `PetCustomizationPanel` | **Keep** |
| `PetCanvas`, `usePetRotation`, `petRotation`, `useIsAppActive` | **Keep** |
| `PetScene` | **Refactor** (lighting, species-agnostic framing from model bounds) |
| `PetModel`, `speciesModelRegistry` | **Refactor** (descriptor-based registry: GLB or procedural) |
| `petSpecies.ts` | **Refactor** (separate gameplay options from primitive proportions) |
| `useDisposable`, `petResources`, `PetBody/Head/Ear/Eye/Leg/Tail/Chest`, `ProceduralPetModel`, `WolfModel`, `FoxModel`, `petLayout` | **Keep as fallback**; removal deferred to a later change after the GLB path is validated on devices |
| `architectureBoundaries.test.ts` | **Refactor** (extend rules to the new `rendering/glb/` folder) |

## Capabilities

### New Capabilities
- `pet-glb-models`: GLB loading, asset contract and validation, customization binding, species asset registry, resource lifecycle, asset licensing record and the Blender production specification.

### Modified Capabilities
- `pet-species-generator`: the species catalog and registry requirements change (models may be GLB-based; proportions are no longer a mandatory part of every definition; eye/ear size is applied through morph targets for GLB models).
- `pet-3d-viewer`: lighting/material requirements and the "replaceable species model" and disposal requirements extend to GLB models.

## Impact

- Code: `mobile/src/features/pet/domain/petSpecies.ts`, `mobile/src/features/pet/rendering/**` (new `glb/` folder), registry, scene, boundary test.
- Dependencies: no new runtime package is planned. `GLTFLoader` ships in `three/examples/jsm` and `expo-asset` is already installed. `@react-three/drei` is deliberately not added (compatibility risk on RN). Metro config file is added.
- Assets: `mobile/assets/models/pets/**` (provisional GLB), bundle size impact to be measured.
- Docs: `docs/` Blender production spec, `mobile/README.md` validation evidence, `docs/frontend-standards.md` 3D evidence table, `docs/data-model.md` if the species definition shape is documented there.
- No backend, API or persistence changes.

## Out of Scope

- The final professional wolf and fox models (Blender art production, rigging, texturing); the fox comes first and the wolf second.
- AI-generated models and 2D images as model substitutes. Rebuilding a *professional* model from primitives stays out of scope; on 2026-10-20 the user lifted that restriction **only for a stylized provisional fox v1** built by a Blender script (`provisional: true`, not the final art, professional visual objective still NOT MET).
- Evolution, experience, accessories, animations (the rig is only prepared and specified).
- Backend, storage and persistence.
- Removing the procedural implementation.
- Upgrading `three` (pinned at 0.170.0; see risks).

## Dependencies

- PET-001 and PET-002 (archived).
- Blender-authored final models and concept art (art team; not provided).
- A model with a verified commercial-use license, or a provisional GLB authored by the team.
- A physical Android device and a development build for full validation (none available today).

## Risks

- **`GLTFLoader` and embedded textures on React Native**: texture and blob handling differ from the web (`ImageBitmapLoader`/Blob are unreliable in Expo Go). Mitigation: load through `expo-asset`, parse the buffer with `GLTFLoader.parse`, decode embedded images through a documented RN-safe path proven by a spike on a physical device in Expo Go; if impossible, document the limitation and request approval for alternatives.
- **Tinting textured materials**: a color multiplied over a baked texture only works if the texture is neutral (grayscale detail). Mitigation: the contract requires neutral detail maps on customizable materials and the spike proves the tint keeps the detail.
- **`three` pinned at 0.170.0** because 0.186.1 crashed on iOS in Expo Go. Mitigation: use only loader APIs available in 0.170.0; do not upgrade.
- **Morph target support** across platforms is unverified on devices. Mitigation: validator checks the targets exist; node-scale fallback is specified for eye size only if morph targets prove unreliable.
- **Provisional GLB is not final art**, which could be mistaken for goal completion. Mitigation: spec and README mark the visual objective as NOT MET until final models are accepted.
- **Android and sustained frame rate are not validated** (no device). Mitigation: record as NOT VALIDATED, no false green.
- **License risk** for any third-party model. Mitigation: a license record is mandatory per asset and checked by test.
- **Bundle size and memory** of GLB assets are unknown until measured. Budgets are proposed after device measurements, not assumed.

## Assumptions

- The concept images are the visual reference. They look like marketplace character renders; their provenance and license are unverified, so they are used only as reference for the art task and MUST NOT be redistributed or used as assets until the origin is confirmed (open question Q7).
- The existing option values stay `eyeSize`: normal/large and `earSize`: small/large.
- The existing option values (`eyeSize`: normal/large, `earSize`: small/large) remain the customization contract.
- Eye and ear size are binary values, so each maps to one morph target influence (0 or 1) per part.
- Expo Go is the validation runtime. If it cannot decode embedded textures or run morph targets, the limitation is documented with alternatives and a development build is requested for approval, never introduced silently.
