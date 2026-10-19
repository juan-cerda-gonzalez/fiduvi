import { PET_SPECIES } from './petSpecies';
import type { EarSize, EyeSize, SpeciesId } from './petSpecies';

export { PET_COLORS, isPetColor } from './petPalette';
export type { PetColor } from './petPalette';

export type PetConfig = {
  readonly speciesId: SpeciesId;
  readonly bodyColor: string;
  readonly eyeColor: string;
  readonly eyeSize: EyeSize;
  readonly earSize: EarSize;
};

export const DEFAULT_SPECIES_ID: SpeciesId = 'wolf';

export function createDefaultPetConfig(speciesId: SpeciesId): PetConfig {
  return { speciesId, ...PET_SPECIES[speciesId].defaults };
}

/**
 * Returns the configuration for another species. Only the species id changes; every
 * customization is kept, except a value the target species does not support, which falls
 * back to the target species default for that option only.
 */
export function switchSpecies(config: PetConfig, targetSpeciesId: SpeciesId): PetConfig {
  const target = PET_SPECIES[targetSpeciesId];
  return {
    ...config,
    speciesId: targetSpeciesId,
    eyeSize: target.supported.eyeSize.includes(config.eyeSize)
      ? config.eyeSize
      : target.defaults.eyeSize,
    earSize: target.supported.earSize.includes(config.earSize)
      ? config.earSize
      : target.defaults.earSize,
  };
}
