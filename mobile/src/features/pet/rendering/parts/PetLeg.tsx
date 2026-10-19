import type { PartTransform } from '../petLayout';
import type { PetResources } from './petResources';

type PetLegProps = {
  resources: PetResources;
  transform: PartTransform;
};

export function PetLeg({ resources, transform }: PetLegProps): React.JSX.Element {
  return (
    <mesh
      geometry={resources.geometries.cylinder}
      material={resources.materials.body}
      position={transform.position}
      scale={transform.scale}
    />
  );
}
