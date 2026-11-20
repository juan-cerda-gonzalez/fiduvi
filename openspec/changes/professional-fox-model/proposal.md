## Source

Direct story **PET-004 — Design and integration of the professional FIDUVI fox** (provided in the `/new` input; Jira was not queried). Priority: high. Depends on PET-003 (`pet-3d-glb-models`, branch `feature/PET-003-mobile`, not merged into `main` and not archived; this change is stacked on it).

Open questions Q1-Q5 were resolved by the user on 2026-10-29 (see design "Resolved decisions").

Visual reference: the FIDUVI fox reference sheet supplied by the user (`fiduvi.png`, named `hoja_de_referencia_del_zorro_fiduvi.png` in the story). It is an AI-generated concept reference made for FIDUVI; the user authorized its use as a 3D modeling reference and its storage in the repository (never as a texture). It contains a hero pose, a four-view turnaround, a T-pose modeling reference, four expressions, eye/paw/ear/tail details, a color palette (primary fur `#F36B2B`, cream fur `#F7E7D9`, dark paws and ears `#4A2E24`, eye teal `#19A595`), a height chart (about 3.5 to 4 heads tall) and pose ideas.

## Why

The pipeline Blender → GLB → React Native → three.js → Expo Go → iPhone is technically validated by PET-003, but the integrated fox (`pet_provisional_fox.glb`) is a provisional toy-style interpretation that was explicitly not based on any reference and does not reach product quality. FIDUVI's retention loop depends on users liking their pet; a fox that looks like a technical test does not create that attachment. A FIDUVI-owned reference sheet now exists, so a professional fox can be built against an approved visual target.

## Problem

- The provisional fox does not match the FIDUVI art direction (proportions about 40% head, flat colors, no fur detail, dark inner ears, closed toy face) and the README records the professional visual objective as **NOT MET**.
- The asset contract has no material for regions the reference requires (dark ear tips, mouth interior), so they cannot stay independent from `mat_body`.
- The fox default colors in `PET_COLORS` (`ORANGE`, `GREEN`) do not match the reference palette.

## Objective

Produce, integrate and validate a first professional FIDUVI fox GLB that follows the reference sheet (cute, expressive, stylized, mostly bipedal, fitness-companion personality), keeps every PET-003 technical guarantee (Expo Go, `three@0.170.0`, contract validator, body-color customization with fixed secondary colors, procedural fallback), and is ready for future rigging, sports animation, evolution and emotional states.

## What Changes

- **Art target analysis**: a written breakdown of the reference sheet into mandatory 3D traits, proportions, palette and acceptance checks, added to `docs/pet-visual-design.md` (new "Professional fox (PET-004)" section).
- **New Blender source**: a versioned script `mobile/tools/blender/generate_fiduvi_fox.py` (reusing the seamless-skin, rig and export helpers of `generate_provisional_pets.py`) that builds the professional fox, plus the saved `.blend` source file and preview renders.
- **New GLB asset**: `mobile/assets/models/pets/fox/pet_fox.glb` with its own license record (`pet-fox`); the provisional fox GLB stays bundled for rollback and comparison.
- **Contract extension (backward compatible)**: optional materials `mat_ear_tip` and `mat_mouth`; contract version 1 → 2; existing GLBs (version 1) remain valid.
- **Registry and gate**: a new gate `ENABLE_PROFESSIONAL_FOX` selects `pet_fox.glb` for the fox; when false the fox uses the provisional GLB exactly as today. The procedural fox stays the load/validation fallback.
- **Palette**: two reference colors are added to `PET_COLORS` (`#F36B2B` FIDUVI orange, `#19A595` FIDUVI teal) and become the fox defaults; defaults stay per species and the wolf is unchanged (Q3).
- **Display pose (Q4)**: the app shows the fox in a relaxed, friendly standing pose (arms relaxed, smiling, confident). The T/A-pose is only the technical bind pose for the rig. The relaxed pose ships in the GLB as a one-frame clip `Pose_Display` and is applied once after load (no animation loop). Clip names for future idle, breathing, blink, walk, run, stretch and celebrate animations are reserved, and a `blink` morph target is prepared.
- **Reference storage (Q1)**: the reference sheet is stored under `docs/reference/pet-004/` with an origin record (AI-generated concept reference for FIDUVI, checked for third-party content) and is never used as a texture.
- **Source versioning (Q5)**: the `.blend` source, the generator script and the GLB are versioned; Git LFS is evaluated for the `.blend` when it exceeds 10 MB; regeneration steps are documented.
- **Diagnostics**: the temporary `/pet-diagnostics` screen can switch between the provisional and the professional fox to produce side-by-side evidence.
- **Evidence and docs**: comparison renders (provisional vs professional), in-app screenshots, iPhone validation record, modeling decisions, limitations and future work in `mobile/README.md`, `docs/pet-model-production-spec.md` and `docs/pet-visual-design.md`.

No **BREAKING** changes: `PetConfig`, the customization panel API, the loader, the cache and the wolf are unchanged.

## Scope

- Fox only. Default expression "happy" (open smile) shown in a relaxed display pose; T/A rest pose used only for the rig.
- Iterations on modeling, materials, proportions and expression, each with renders compared side by side with the reference sheet.
- Seamless skin with fur grain carried by geometry (tufts on head, cheeks, chest, tail) and a neutral grayscale fur-detail texture on `mat_body`.
- Same `Bone_` rig names (22 bones) refitted to the new proportions; `eyeSize_large` and `earSize_large` morph targets; `Slot_Head`, `Slot_Neck`, `Slot_Back` empties.
- Body color customization; chest, muzzle, tail tip, paws, ear tips, nose, mouth and inner ear keep their authored colors.

## Out of Scope

- Wolf redesign (stays the PET-003 provisional wolf).
- Playing animations (idle, breathing, blink, walk, run, stretch, celebrate): only the structure is prepared (rig, reserved clip names, `blink` morph); the single static `Pose_Display` clip is the only clip shipped.
- Expression system beyond the default happy face, evolution stages, accessories, persistence, backend.
- Removing the procedural fallback or the provisional fox GLB.
- Hair particles, alpha fur cards, Draco/KTX2/meshopt, `three` upgrade, new native dependencies or a development build.
- Reworking PET-003 code. The only PET-003 code touched is: contract constants (optional materials, reserved clip and morph names), the cache entry (keep the parsed animation clips) and `GlbPetModel` (apply the display pose once).
- Android validation (no device; recorded as NOT VALIDATED).

## Capabilities

### New Capabilities
- `pet-professional-fox`: the professional FIDUVI fox asset: art-target conformance (proportions, palette, mandatory traits), region materials including ear tips and mouth, rig/morph/slot readiness, mobile budgets, activation gate with provisional rollback and procedural fallback, comparison evidence and visual acceptance gate.

### Modified Capabilities
- None in `openspec/specs/`. The GLB contract capability `pet-glb-models` is still a delta of the unarchived PET-003 change; the two optional contract materials are specified inside `pet-professional-fox` and must be folded into `pet-glb-models` when PET-003 is archived (see design D9).

## Affected Capabilities and Code

- `mobile/src/features/pet/domain/petModelContract.ts` (optional materials, version), `domain/petSpecies.ts` and `PET_COLORS` (fox defaults).
- `mobile/src/features/pet/rendering/glbAssets.ts`, `glbFeatureFlags.ts`, `speciesModelRegistry.ts`, `diagnostics/*`.
- `mobile/src/features/pet/rendering/glb/petModelCache.ts` (keep clips), new `applyDisplayPose.ts`, `GlbPetModel.tsx` (apply pose once).
- `mobile/assets/models/pets/fox/` (new), `licenses.json`.
- `mobile/tools/blender/` (new generator script, `.blend` source), `.gitattributes` if Git LFS is used.
- `docs/reference/pet-004/` (reference sheet and origin record).
- Tests under `mobile/src/features/pet/**/__tests__/`.
- Docs: `docs/pet-visual-design.md`, `docs/pet-model-production-spec.md`, `mobile/README.md`, `docs/frontend-standards.md` (3D evidence table).

## Dependencies

- PET-003 branch content (pipeline, generator helpers, contract, diagnostics). This branch is stacked on `feature/PET-003-mobile`; PET-003 must be merged first or this branch rebased onto `main` after it.
- Blender 5.2.2 on the development machine (installed during PET-003).
- The user's iPhone 12 Pro Max (iOS 26.6.2) with Expo Go for device validation; the user runs the app on the device.
- User approval of the mockup renders (visual gate) before the GLB is integrated.

## Risks

- **Scripted modeling ceiling**: the sheet shows a sculpted, fur-rendered character; a Python-generated mesh with a small texture will not reach that fidelity. Mitigation: explicit visual gate, honest limitations in docs, and an artist path (Q2) that reuses the same contract and gate.
- **Fur look vs mobile budget**: more tufts and a larger texture increase triangles and memory. Mitigation: hard limits (25,000 triangles, one 512x512 texture) checked by tests; FPS measured on the iPhone.
- **Reference provenance**: the sheet is AI-generated; it must be checked for third-party marks or recognizable copyrighted characters before it is committed, and its origin is documented.
- **Skinned pose on device**: the rigged fox has only been shown in its bind pose on the iPhone; applying a pose to a skinned mesh in Expo Go is unproven and is validated on the device (fallback: the bind pose is shown, recorded as a FAIL of the pose check, not hidden).
- **Palette change** adds two swatches to the customization panel for every species; defaults change only for the fox.
- **Stacked branch**: PET-003 review changes require a rebase of this branch.

## Assumptions

- The reference sheet is FIDUVI's approved art direction (AI-generated concept, authorized by the user) and is used as a direct modeling reference (proportions, palette, turnaround). It is **not** used as a texture.
- The agent produces the model with reproducible Blender Python scripts aiming at the highest achievable quality, not an assembly of simple primitives (Q2). No artist is assigned; an artist-produced `.blend` can replace it later without architecture changes.
- PET-004 is complete only when the user approves the artistic result and the iPhone validation in Expo Go passes. A working GLB alone does not make the fox professional or finished.
- iPhone validation is executed by the user on their device following README steps; the agent prepares the build, the steps and the record template, and does not mark device checks done without the user's report.
