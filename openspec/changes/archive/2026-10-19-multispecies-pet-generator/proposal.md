## Why

PET-001 delivered a working 3D engine (R3F scene, touch rotation, color picker) but its pet is a single placeholder sphere. FIDUVI needs a recognizable, customizable virtual companion before evolution, persistence and activity-driven progression can be built on top of it. This change turns the engine into a modular multi-species generator and proves the extension path with two species: wolf and fox.

Source: direct story PET-002 (supplied in full with the `/new` command; Jira was not queried because the complete story was provided). Dependency: PET-001 (archived change `init-project`).

## What Changes

- Replace `PlaceholderPet` with programmatic pet models built only from Three.js primitive geometries (no GLB assets).
- Add two species, **wolf** and **fox**, each with a distinct head, ears, muzzle, body, limbs and tail.
- Extend `PetConfig` (pure domain contract) with `speciesId`, `eyeColor`, `eyeSize` (`normal` | `large`) and `earSize` (`small` | `large`), alongside the existing `bodyColor`.
- Add a species definition catalog in `domain/` (defaults, proportions, supported option values per species) with configuration validation and normalization that handles unsupported or invalid values.
- Add a species model registry in `rendering/` so a new species is added by registering one domain definition and one model component, without editing `PetScene` or `PetCanvas`.
- Extract reusable part components (body, head, ear, eye, leg, tail) shared by both species to keep a coherent visual style.
- Add customization UI: species selector, body color picker, eye color picker, eye size toggle, ear size toggle. All changes apply immediately, without remounting the canvas.
- Reuse the existing 6-color `PET_COLORS` palette for both body color and eye color; no new colors are added.
- Keep one-finger rotation unchanged.
- Remove the placeholder pet and its requirement.

## Capabilities

### New Capabilities

- `pet-species-generator`: species catalog (wolf, fox), the extended `PetConfig` contract, per-species defaults and proportions, validation and normalization, the species registry and extension mechanism, species switching rules, the customization controls and resource lifecycle of species models.

### Modified Capabilities

- `pet-3d-viewer`: the placeholder rendering requirement is removed, the color requirement now defaults per species, and the decoupling requirement now covers the species registry.

## Impact

- Code (all under `mobile/src/features/pet/` plus `mobile/src/app/index.tsx`): `domain/petConfig.ts` modified; new `domain/petSpecies.ts` and `domain/petConfigValidation.ts`; new `rendering/` model, registry, part and species files; `PlaceholderPet.tsx` deleted; new customization components; `PetScene.tsx`, `PetCanvas.tsx` and the architecture boundary test updated; `index.ts` exports updated.
- Dependencies: none added. `three` stays pinned to 0.170.0.
- Docs: `mobile/README.md` (architecture, species extension guide, validation evidence) and the recorded 3D validation table in `docs/frontend-standards.md`.
- Out of scope: Blender or GLB models, AI-generated characters, complex animations, persistent storage of the pet, accessories and clothing, evolution, levels, experience and activity integrations.

## Risks

- No Android device is available; Android is recorded as NOT VALIDATED for this change (risk accepted by the user on 2026-10-19).
- Primitive-only characters can look crude; a shared proportion and palette system limits inconsistency but does not guarantee art quality.
- The customization panel must fit small screens without covering the pet.
- Performance with extra meshes (limbs, tail, eyes) has not been measured; the 30 fps target from `pet-3d-viewer` applies.

## Assumptions

- Both species support every option value in this story; the support mechanism exists so a future species can restrict options.
- UI labels are English only; there is no localization layer yet.
- The pet configuration lives in screen state and is not persisted.
