/**
 * Static references to bundled GLB models. Metro only bundles an asset that is referenced by a
 * literal `require`, so every model has one entry here.
 */

// eslint-disable-next-line @typescript-eslint/no-require-imports
export const PROVISIONAL_FOX_GLB_ASSET: number = require('../../../../assets/models/pets/provisional/pet_provisional_fox.glb');

// eslint-disable-next-line @typescript-eslint/no-require-imports
export const PROVISIONAL_WOLF_GLB_ASSET: number = require('../../../../assets/models/pets/provisional/pet_provisional_wolf.glb');

/** Professional FIDUVI fox (PET-004), shown only when `ENABLE_PROFESSIONAL_FOX` is open. */
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const PROFESSIONAL_FOX_GLB_ASSET: number = require('../../../../assets/models/pets/fox/pet_fox.glb');
