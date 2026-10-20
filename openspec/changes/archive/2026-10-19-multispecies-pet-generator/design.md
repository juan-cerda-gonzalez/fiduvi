## Context

PET-001 (`init-project`) left a layered pet feature in `mobile/src/features/pet/`:

- `domain/petConfig.ts`: pure `PetConfig { bodyColor }`, `PET_COLORS` (6 swatches), `DEFAULT_PET_CONFIG`.
- `rendering/`: `PetCanvas` (R3F `Canvas`, pan gesture, pauses the loop when the app is inactive), `PetScene` (lights plus a rotating `group`), `PlaceholderPet` (sphere, eyes, ears), `PetRotation` (mutable rotation read in `useFrame`).
- `components/ColorPicker.tsx` and `app/index.tsx` (holds `PetConfig` in `useState`).
- `__tests__/architectureBoundaries.test.ts` enforces that `domain/` imports neither `three` nor `react-native`, and that `rendering/` imports no storage, services or business code.

Constraints: `three` is pinned to 0.170.0 (newer versions broke iOS Expo Go), R3F 9.8.2 via `@react-three/fiber/native`, no GLB in this story, no new dependencies, all code and docs in English, TDD, strict TypeScript. iOS was validated on Expo Go; Android has never been validated.

This design covers a story that asks for multi-species composition, extensibility and customization. Persistence, animation and evolution are explicitly out of scope but must stay possible later.

## Goals / Non-Goals

**Goals:**
- Render wolf and fox as distinct, recognizable pets from programmatic geometries.
- Define `PetConfig` as a rendering-independent contract with validation and normalization.
- Make adding a species a localized change: one domain definition, one model component, one registry entry.
- Update color and size options without remounting the canvas and without recreating 3D resources.
- Keep rotation, lifecycle handling and layer boundaries from PET-001 intact.
- Leave clear seams for GLB models, animation and evolution.

**Non-Goals:**
- GLB or Blender assets, AI-generated characters, complex animation, accessories, evolution, persistence, activity integrations.
- A generic skeleton or morph-target system. Species are static compositions of primitives.
- New dependencies, state libraries or navigation changes.

## Decisions

### 1. Two-layer species model: definition in `domain/`, model in `rendering/`

A `PetSpeciesDefinition` is plain data in `domain/petSpecies.ts`: `id`, `label`, `defaults` (`bodyColor`, `eyeColor`, `eyeSize`, `earSize`), `supported` values per option, `proportions` (plain numbers, for example `muzzleLength`, `earHeight`, `tailLength`, `bodyLength`, `legLength`) and fixed `accentColors` (for example the fox tail tip and chest). The rendering layer maps `SpeciesId` to a React component in `rendering/speciesModelRegistry.ts`.

Alternatives considered:
- *Single component with `if (species === 'wolf')` branches*: violates the extensibility requirement and grows per species.
- *Definitions containing React components or geometry factories*: breaks the rule that `domain/` has no `three` or `react-native` imports and makes domain tests need mocks.

Consequence: `PetScene` renders `<PetModel config={config} />`; `PetModel` looks up the registry and falls back to the default species. A boundary test fails if `PetScene` or `PetCanvas` imports from `rendering/species/`.

### 2. `PetConfig` shape

```ts
type SpeciesId = 'wolf' | 'fox';
type EyeSize = 'normal' | 'large';
type EarSize = 'small' | 'large';
type PetConfig = {
  readonly speciesId: SpeciesId;
  readonly bodyColor: string;
  readonly eyeColor: string;
  readonly eyeSize: EyeSize;
  readonly earSize: EarSize;
};
```

Species ids are a string-literal union derived from the definitions list (`as const`), so a new species is a compile-time change in one place. The existing `PET_COLORS` palette (Coral, Orange, Yellow, Green, Blue, Purple) stays in `domain/` and is used for both body color and eye color; no color is added. Species defaults come from that palette: wolf uses Blue body and Yellow eyes, fox uses Orange body and Green eyes. Defaults only apply to the initial configuration and to validation fallbacks, because switching species keeps the user's colors (Decision 4).

### 3. Validation returns a normalized config plus issues, and never throws

`validatePetConfig(input: unknown): { config: PetConfig; issues: PetConfigIssue[] }`. Fallback order: unknown species goes to the default species (`wolf`), invalid hex goes to the species default, unsupported option value goes to the species default for that option. `PetCanvas` normalizes the incoming config once per change with `useMemo`; issues are reported with `console.warn` only when `__DEV__` is true. This is the only error handling the feature needs: it has no I/O and the UI only offers valid values, so issues can only come from future callers.

Alternative: throw on invalid config. Rejected, because a 3D screen crashing on a bad config is worse than rendering a default pet.

### 4. Species switching is a pure domain function

`switchSpecies(config, targetId): PetConfig` changes only `speciesId` and keeps `bodyColor`, `eyeColor`, `eyeSize` and `earSize`. If the target species does not list a kept option value as supported, only that option falls back to the target default (never triggered by wolf and fox, but the mechanism exists for future species). Confirmed by the user on 2026-10-19.

Alternatives (rejected): reset everything to target defaults (loses user customization), or reset only an untouched body color (extra rule with no user value).

### 5. Shared part components with proportion props

`rendering/parts/` exposes `PetBody`, `PetHead`, `PetEar`, `PetEye`, `PetLeg`, `PetTail`, each taking dimensions from the species `proportions` plus the material colors. `WolfModel` and `FoxModel` in `rendering/species/` only compose these parts with their proportions and shape choices (muzzle cone angle, ear geometry, tail shape). Shared parts guarantee a coherent look (same material type `meshStandardMaterial`, same segment counts, same light rig) and keep each species file small.

Geometry choices (all primitives available in `three@0.170.0`): sphere (scaled) for body and head, cone for muzzle and ears, capsule for limbs, sphere or cone for the tail, small spheres for eyes.

### 6. Resource strategy: geometry per species, color and size as updates

- Geometries are created in a `useMemo` keyed by species proportions (stable object from the definition), so they are created once per species mount.
- Body color and eye color are passed to `meshStandardMaterial color=...`; R3F updates the existing material in place, so a color change creates no new resource.
- Eye size and ear size map to a scale factor on the part (`normal` 1.0, `large` 1.4 for eyes; `small` 1.0, `large` 1.35 for ears, multiplied by the species ear proportion). Scale changes are prop updates, not geometry rebuilds.
- Accent parts (fox tail tip and chest) each own a material created by the part component itself, with the color from the species definition. A part is mounted only when the species defines its accent, so a species without accents allocates no accent material and two accents can have different colors. (Code review follow-up, 2026-10-19.)
- A `useDisposable` style cleanup (`useEffect` returning `geometry.dispose()` and `material.dispose()`) runs on unmount of a species model. Switching species unmounts the previous model, which disposes its resources; the canvas, lights and rotation group are not remounted.
- R3F auto-disposes objects it owns, but geometries created in `useMemo` and passed through `args` or `object` are explicit, so cleanup is explicit too, and tested with spies on `BufferGeometry.dispose` in Jest (three runs in Node).

Alternatives: one shared geometry cache across species (more complexity, small gain with 2 species), rebuilding geometries on size change (violates the no-recreation requirement).

### 7. Customization UI in `components/`, state stays in the screen

New components: `SpeciesSelector` and `OptionToggle` (a small two-option segmented control). `ColorPicker` gets an optional `label` prop so body and eye pickers, which share the same palette, have distinct accessibility labels (`Body Coral color`, `Eye Yellow color`). `app/index.tsx` keeps `useState<PetConfig>` and uses `switchSpecies` and spread updates. No state library, no context: one screen owns one config.

Controls sit in a bottom overlay panel above the safe area, scrollable if content exceeds the available height so it works on small screens. Every control has a 44 pt minimum touch target, a label and `accessibilityState.selected`. Touches on controls do not reach the canvas gesture because the panel is a sibling view, as with the existing color picker.

### 8. Rotation, scene and lifecycle are reused unchanged

`PetCanvas`, `usePetRotation`, `PetRotation`, the `AppState` frame loop pause and the lights stay as they are. `PetScene` replaces `PlaceholderPet` with `PetModel`. `PlaceholderPet.tsx` is deleted, not kept as dead code.

### 9. Seams for later stories

- GLB models: register a GLB-based component under the same species id; the props contract is `{ config: PetConfig }`.
- Animation: parts live inside the species model; a later story can drive refs from `useFrame` without changing the registry.
- Evolution: a later `PetConfig` field (for example `stage`) would extend the contract; the validation function already has one place to add supported values per species.
- Persistence: `PetConfig` is plain JSON-serializable data, and `validatePetConfig` accepts `unknown`, which is what a loader needs. No storage code is written now.

## Risks / Trade-offs

- [Android has no validated device] → Execute the checks on iOS, record Android as NOT VALIDATED with the blocker (no physical device; risk accepted by the user on 2026-10-19); never claim a cross-platform pass.
- [Primitive pets look crude or inconsistent] → Shared parts, shared material type and one proportion system per species; review screenshots of both species on device against the spec scenarios.
- [More meshes lower frame rate] → Low segment counts (sphere 16 to 24, cone 12 to 16, capsule 4 to 8 segments); measure sustained fps for 30 s rotation on a physical device and record it.
- [Control panel covers the pet or overflows on small screens] → Scrollable bottom panel with bounded height; verify on the smallest available device.
- [Registry becomes a hidden coupling point] → A test asserts that definitions and registry keys match, so forgetting a registration fails CI.
- [`three` upgrade temptation] → Keep `three@0.170.0`; document that capsule and cone geometries used are available in this version.

## Code review follow-up (2026-10-19)

Six findings were reported; the recorded outcomes are in `review-findings.md`.

- **Fixed:** the shared accent material (tail tip and chest could not have different colors) and the accent material allocated for species without accents. See Decision 6.
- **Skipped, `useDisposable` cleanup under StrictMode or Fast Refresh:** development-only cost; Three.js re-uploads a disposed resource on the next render, nothing breaks, and the app does not enable StrictMode.
- **No change, validation accepts any `#RRGGBB` while the UI offers six colors:** deliberate. The spec defines a valid color as a 6-digit hex string, and a future loader should not lose a stored color that is outside the picker palette.
- **No change, registry fallback to the default species:** required by the spec ("Unregistered species"); the `Record<SpeciesId, ...>` type already enforces completeness at compile time and a test checks the registry against the definitions.
- **Skipped, hand-tuned display scale and offset:** the two current species are framed correctly; deriving the framing from the proportions is deferred until a taller species is added.

## Migration Plan

No data migration. Replace `PlaceholderPet` and extend `PetConfig` in one change on `feature/PET-002-mobile`. `DEFAULT_PET_CONFIG` is replaced by `createDefaultPetConfig(speciesId)` and a `DEFAULT_SPECIES_ID` export; the only consumer is `app/index.tsx`. Rollback is reverting the branch, since nothing is persisted.

## Open Questions

No open questions block implementation. Resolved by the user on 2026-10-19:

1. **Species switch rule**: switching changes only the species and keeps every customization (Decision 4).
2. **Ear size baseline**: "small" and "large" are relative to each species; both default to `small` and the species `earHeight` proportion keeps fox ears taller than wolf ears at the same setting.
3. **Color palette**: the existing `PET_COLORS` palette is used for body and eye colors; no new colors.
4. **Android validation**: no physical Android device is available. Android is recorded as NOT VALIDATED and the user approved advancing the tasks without it.
5. **Fox accent colors** (light tail tip and chest) are fixed and not customizable in this story.
