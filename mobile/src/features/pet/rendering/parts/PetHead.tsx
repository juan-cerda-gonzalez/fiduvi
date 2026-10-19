import type { PartTransform, RotatedPartTransform } from '../petLayout';
import type { PetResources } from './petResources';

type PetHeadProps = {
  resources: PetResources;
  head: PartTransform;
  muzzle: RotatedPartTransform;
  nose: PartTransform;
};

/** Head sphere with its muzzle cone and nose. */
export function PetHead({ resources, head, muzzle, nose }: PetHeadProps): React.JSX.Element {
  const { geometries, materials } = resources;
  return (
    <group>
      <mesh
        geometry={geometries.sphere}
        material={materials.body}
        position={head.position}
        scale={head.scale}
      />
      <mesh
        geometry={geometries.cone}
        material={materials.body}
        position={muzzle.position}
        rotation={muzzle.rotation}
        scale={muzzle.scale}
      />
      <mesh
        geometry={geometries.sphere}
        material={materials.nose}
        position={nose.position}
        scale={nose.scale}
      />
    </group>
  );
}
