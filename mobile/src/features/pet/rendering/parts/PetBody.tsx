import type { PartTransform } from '../petLayout';
import type { PetResources } from './petResources';

type PetBodyProps = {
  resources: PetResources;
  transform: PartTransform;
};

export function PetBody({ resources, transform }: PetBodyProps): React.JSX.Element {
  return (
    <mesh
      geometry={resources.geometries.sphere}
      material={resources.materials.body}
      position={transform.position}
      scale={transform.scale}
    />
  );
}
