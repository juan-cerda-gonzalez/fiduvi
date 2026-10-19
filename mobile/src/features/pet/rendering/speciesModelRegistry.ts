import type { ComponentType } from 'react';

import { DEFAULT_SPECIES_ID } from '../domain/petConfig';
import type { SpeciesId } from '../domain/petSpecies';
import type { SpeciesModelProps } from './parts/ProceduralPetModel';
import { FoxModel } from './species/FoxModel';
import { WolfModel } from './species/WolfModel';

export type SpeciesModel = ComponentType<SpeciesModelProps>;

/**
 * Maps every species id to its model component. To add a species, add its definition in
 * `domain/petSpecies.ts`, create a model component and register it here; `PetScene` and
 * `PetCanvas` stay unchanged. A GLB-based component with the same props can replace an entry.
 */
export const SPECIES_MODELS: Readonly<Record<SpeciesId, SpeciesModel>> = {
  wolf: WolfModel,
  fox: FoxModel,
};

export function getSpeciesModel(speciesId: string): SpeciesModel {
  return (
    (SPECIES_MODELS as Readonly<Record<string, SpeciesModel | undefined>>)[speciesId] ??
    SPECIES_MODELS[DEFAULT_SPECIES_ID]
  );
}
