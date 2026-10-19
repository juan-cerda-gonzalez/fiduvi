import type { PartTransform, PetLayout } from '../petLayout';
import { useColorMaterial } from './petResources';
import type { PetGeometries, PetResources } from './petResources';

type PetTailTipProps = {
  geometries: PetGeometries;
  color: string;
  transform: PartTransform;
};

/** Accent tip of the tail. Mounted only when the species defines a tail tip accent color. */
function PetTailTip({ geometries, color, transform }: PetTailTipProps): React.JSX.Element {
  const material = useColorMaterial(color);
  return (
    <mesh
      geometry={geometries.sphere}
      material={material}
      position={transform.position}
      scale={transform.scale}
    />
  );
}

type PetTailProps = {
  resources: PetResources;
  transform: PetLayout['tail'];
  /** Fixed accent color of the tail tip, when the species defines one. */
  tipColor?: string;
};

export function PetTail({ resources, transform, tipColor }: PetTailProps): React.JSX.Element {
  const { geometries, materials } = resources;
  return (
    <group position={transform.pivot} rotation={[transform.rotationX, 0, 0]}>
      <mesh
        geometry={geometries.sphere}
        material={materials.body}
        position={transform.position}
        scale={transform.scale}
      />
      {tipColor !== undefined ? (
        <PetTailTip geometries={geometries} color={tipColor} transform={transform.tip} />
      ) : null}
    </group>
  );
}
