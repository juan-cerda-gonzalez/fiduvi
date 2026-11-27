export { ColorPicker } from './components/ColorPicker';
export { PetCustomizationPanel } from './components/PetCustomizationPanel';
export {
  DEFAULT_SPECIES_ID,
  PET_COLORS,
  createDefaultPetConfig,
  isPetColor,
  switchSpecies,
} from './domain/petConfig';
export type { PetColor, PetConfig } from './domain/petConfig';
export { validatePetConfig } from './domain/petConfigValidation';
export type { PetConfigIssue, PetConfigValidationResult } from './domain/petConfigValidation';
export { PET_SPECIES, SPECIES_IDS } from './domain/petSpecies';
export type { EarSize, EyeSize, PetSpeciesDefinition, SpeciesId } from './domain/petSpecies';
export { PetCanvas } from './rendering/PetCanvas';
export { PET_EXERCISES } from './rendering/animation/petMotion';
export type { PetExercise } from './rendering/animation/petMotion';
