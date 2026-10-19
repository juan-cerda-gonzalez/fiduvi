import { PET_SPECIES } from '../../domain/petSpecies';
import { ProceduralPetModel } from '../parts/ProceduralPetModel';
import type { SpeciesModelProps } from '../parts/ProceduralPetModel';

/** Fox: narrow pointed muzzle, tall ears and a bushy tail with a light tip, from its definition. */
export function FoxModel({ config }: SpeciesModelProps): React.JSX.Element {
  return <ProceduralPetModel config={config} definition={PET_SPECIES.fox} />;
}
