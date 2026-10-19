import type { PartTransform } from '../petLayout';
import { useColorMaterial } from './petResources';
import type { PetGeometries } from './petResources';

type PetChestProps = {
  geometries: PetGeometries;
  /** Fixed accent color from the species definition. The part owns its material. */
  color: string;
  transform: PartTransform;
};

/** Accent patch on the chest. Mounted only when the species defines a chest accent color. */
export function PetChest({ geometries, color, transform }: PetChestProps): React.JSX.Element {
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
