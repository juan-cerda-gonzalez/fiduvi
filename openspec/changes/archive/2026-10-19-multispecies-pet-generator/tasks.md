## 1. Branch and baseline (MANDATORY)

- [x] 1.1 Verify the current branch is `feature/PET-002-mobile` (created by `/new` from `main`)
- [x] 1.2 Run `npm run typecheck` and `npm test` from `mobile/` and confirm the PET-001 baseline is green before changing code

## 2. Domain contracts (TDD, MANDATORY)

- [x] 2.1 Write failing tests in `domain/__tests__/` for the extended `PetConfig` defaults, `PET_COLORS` shared by body and eyes (6 unique hex values unchanged, species default body and eye colors belong to it)
- [x] 2.2 Write failing tests for species definitions: lookup by id, defaults contained in supported values, wolf and fox differ in muzzle, ear and tail proportions
- [x] 2.3 Write failing tests for `validatePetConfig`: valid input, unknown species, invalid hex, unsupported option value, null, undefined and missing fields, never throws
- [x] 2.4 Write failing tests for `switchSpecies`: only `speciesId` changes, body color, eye color and both sizes are kept, a kept value the target species does not support falls back to the target default for that option only, switching to the same species returns an equal config
- [x] 2.5 Implement `domain/petConfig.ts` (types, palettes, `createDefaultPetConfig`, `DEFAULT_SPECIES_ID`, `switchSpecies`), `domain/petSpecies.ts` (wolf and fox definitions) and `domain/petConfigValidation.ts` until the tests pass
- [x] 2.6 Confirm `domain/` still imports neither `three` nor `react-native` (boundary test passes)

## 3. Species rendering (TDD, MANDATORY)

- [x] 3.1 Write failing tests for the model registry: every defined species has a model, every registered model has a definition, an unregistered id returns the default species model
- [x] 3.2 Extend `architectureBoundaries.test.ts` with a failing check that `PetScene.tsx` and `PetCanvas.tsx` import nothing from `rendering/species/` and contain no species id literals
- [x] 3.3 Implement shared parts in `rendering/parts/` (`PetBody`, `PetHead`, `PetEar`, `PetEye`, `PetLeg`, `PetTail`) taking proportions, colors and scale as props
- [x] 3.4 Implement `rendering/species/WolfModel.tsx` (long muzzle, medium upright ears, thick hanging tail)
- [x] 3.5 Implement `rendering/species/FoxModel.tsx` (narrow pointed muzzle, tall triangular ears, large bushy tail with fixed light tip)
- [x] 3.6 Implement `rendering/speciesModelRegistry.ts` and `rendering/PetModel.tsx` (registry lookup with default fallback)
- [x] 3.7 Update `PetScene.tsx` to render `PetModel`, normalize the config in `PetCanvas.tsx` with `validatePetConfig` in `useMemo`, warn about issues only when `__DEV__` is true, and delete `PlaceholderPet.tsx`
- [x] 3.8 Run the registry and boundary tests and confirm they pass

## 4. Customization UI (TDD, MANDATORY)

- [x] 4.1 Write failing component tests for `SpeciesSelector` and `OptionToggle`: labels, selected state, `onSelect` callbacks, 44 pt minimum touch target
- [x] 4.2 Write a failing component test for `ColorPicker` with the new optional `label` prop (distinct accessibility labels for body and eye pickers) and keep the existing tests passing
- [x] 4.3 Implement `SpeciesSelector`, `OptionToggle` and the `ColorPicker` label prop
- [x] 4.4 Update `app/index.tsx`: species selector, body color picker, eye color picker, eye size toggle and ear size toggle in a bounded, scrollable bottom panel; use `switchSpecies` and keep the canvas mounted
- [x] 4.5 Update `features/pet/index.ts` exports and remove exports of deleted or renamed symbols

## 5. Resource lifecycle (TDD, MANDATORY)

- [x] 5.1 Write failing tests that assert, with spies on `BufferGeometry.dispose` and `Material.dispose`, that a species model disposes its resources on unmount
- [x] 5.2 Write failing tests that assert a body color change, eye color change, eye size change and ear size change create and dispose no geometry
- [x] 5.3 Implement memoized geometry creation per species and explicit disposal in the species models and parts until the tests pass

## 6. Quality gates (MANDATORY - AGENT MUST EXECUTE)

- [x] 6.1 Run `npx tsc --noEmit` from `mobile/` with zero errors
- [x] 6.2 Run `npx expo lint` from `mobile/` with zero errors
- [x] 6.3 Run `npm test` from `mobile/` with all suites passing
- [x] 6.4 Run `npx expo install --check` and `npx expo-doctor`, and confirm `three` is still pinned to 0.170.0 with no new dependency added

## 7. Device validation (MANDATORY - AGENT MUST EXECUTE what is possible)

- [x] 7.1 iOS physical device (Expo Go or development build): verify wolf rendering, fox rendering, species switching without restart, each customization option on both species, one-finger rotation, background then foreground, and record device, OS and runtime (closed 2026-10-19 on the user's general confirmation that it works in Expo; device, OS, runtime and itemized checks were not recorded)
- [x] 7.2 Android: no physical device is available (risk accepted by the user on 2026-10-19), so record Android as **NOT VALIDATED** with that blocker in `mobile/README.md`; do not run or report any Android result as passed
- [x] 7.3 On the iOS device, rotate the pet continuously for 30 seconds on each species and record the sustained frame rate (target at least 30 fps); record as NOT MEASURED if the device cannot report it
- [x] 7.4 Review screenshots of both species against the spec scenarios for visible differences in muzzle, ears and tail and for a coherent style, and note any visual defects

## 8. End-to-end tests (when applicable)

- [x] 8.1 Record that Maestro and Detox are not configured in the project, so no automated E2E flow exists for this change, and that device validation in section 7 is the end-to-end evidence

## 9. Documentation (MANDATORY)

- [x] 9.1 Update `mobile/README.md`: architecture tree, `PetConfig` contract, how to add a species (definition, model component, registry entry), and the species and customization validation results from section 7, with Android listed as NOT VALIDATED
- [x] 9.2 Update the recorded 3D validation table in `docs/frontend-standards.md` with the PET-002 evidence and the actual dependency versions
- [x] 9.3 Review `docs/data-model.md` and record whether `PetConfig` needs an entry (it is not persisted in this change, so expected result: no entry, with the decision noted in the README)
- [x] 9.4 Confirm no endpoint changed, so `docs/api-spec.yml` needs no update

## 10. Final verification

- [x] 10.1 Re-run `npm run typecheck` and `npm test` from `mobile/` and confirm both pass
- [x] 10.2 Verify each scenario in `specs/pet-species-generator/spec.md` and `specs/pet-3d-viewer/spec.md` against a test or a recorded device result, and list any scenario that has neither
- [x] 10.3 Run `/verify multispecies-pet-generator` before `/archive`

## 11. Code review follow-up (MANDATORY)

- [x] 11.1 Write failing tests: a species without accents creates exactly the body, eye and nose materials; the tail tip and the chest use independent materials with the colors the definition gives them
- [x] 11.2 Give each accent part (tail tip, chest) its own material, create it only when the species defines that accent, and remove the shared accent material
- [x] 11.3 Re-run `npm run typecheck`, `npx expo lint` and `npm test` from `mobile/` (AGENT MUST EXECUTE)
- [x] 11.4 Re-record the code review with outcomes: findings 3 and 4 fixed, findings 1, 2, 5 and 6 skipped with the reason of each, and re-run `/verify`
