import { PET_SPECIES } from '../../domain/petSpecies';
import { ProceduralPetModel } from '../parts/ProceduralPetModel';
import type { SpeciesModelProps } from '../parts/ProceduralPetModel';

/** Wolf: long muzzle, medium upright ears and a thick hanging tail, from its definition. */
export function WolfModel({ config }: SpeciesModelProps): React.JSX.Element {
  return <ProceduralPetModel config={config} definition={PET_SPECIES.wolf} />;
}
