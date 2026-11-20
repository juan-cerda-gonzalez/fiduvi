/**
 * Activation gate for the provisional GLB fox. It was opened on 2026-10-20 after the Expo Go
 * validation on a physical iPhone 12 Pro Max (iOS 26.6.2): GLB load, embedded texture, rotation and
 * body color change passed (see `mobile/README.md`). Android is NOT validated. If the GLB fails to
 * load or validate, the procedural fox is rendered as the fallback. Set it to `false` to revert.
 */
export const ENABLE_GLB_FOX = true;

/**
 * Activation gate for the toy-style GLB wolf (design D18). It was opened on 2026-10-21 after the
 * user reported on an iPhone in Expo Go that the movement works and that everything looks right
 * (user-reported evidence, no report text or screenshot; see `mobile/README.md`). Android is NOT
 * validated and frame rate and memory were not measured. If the GLB fails to load or validate, the
 * procedural wolf is rendered as the fallback. Set it to `false` to revert.
 */
export const ENABLE_GLB_WOLF = true;

/**
 * Activation gate for the professional FIDUVI fox (PET-004, `assets/models/pets/fox/pet_fox.glb`).
 * It was opened on 2026-11-09 after the user approved the v14 art (2026-11-05) and reported that the
 * eight-point iPhone 12 Pro Max (iOS 26.6.2) run in Expo Go passed (user statement, no report text;
 * see `mobile/README.md`). Android is NOT validated and frame rate was not measured. Set it to
 * `false` to go back to the provisional fox GLB; `ENABLE_GLB_FOX = false` still forces the
 * procedural fox.
 */
export const ENABLE_PROFESSIONAL_FOX = true;
