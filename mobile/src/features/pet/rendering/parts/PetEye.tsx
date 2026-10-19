import type { EyeTransform } from '../petLayout';
import type { PetResources } from './petResources';

type PetEyeProps = {
  resources: PetResources;
  transform: EyeTransform;
};

export function PetEye({ resources, transform }: PetEyeProps): React.JSX.Element {
  const { radius } = transform;
  return (
    <mesh
      geometry={resources.geometries.sphere}
      material={resources.materials.eye}
      position={transform.position}
      scale={[radius, radius, radius]}
    />
  );
}
