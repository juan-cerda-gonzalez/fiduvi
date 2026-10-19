import type { RotatedPartTransform } from '../petLayout';
import type { PetResources } from './petResources';

type PetEarProps = {
  resources: PetResources;
  transform: RotatedPartTransform;
};

export function PetEar({ resources, transform }: PetEarProps): React.JSX.Element {
  return (
    <mesh
      geometry={resources.geometries.cone}
      material={resources.materials.body}
      position={transform.position}
      rotation={transform.rotation}
      scale={transform.scale}
    />
  );
}
