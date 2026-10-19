import { useEffect } from 'react';
import {
  ConeGeometry,
  CylinderGeometry,
  MeshStandardMaterial,
  SphereGeometry,
} from 'three';

import { useDisposable } from '../useDisposable';

const NOSE_COLOR = '#1F2937';

/** Unit geometries shared by every part; each part sizes them with its mesh scale. */
export type PetGeometries = {
  readonly sphere: SphereGeometry;
  readonly cone: ConeGeometry;
  readonly cylinder: CylinderGeometry;
};

export type PetMaterials = {
  readonly body: MeshStandardMaterial;
  readonly eye: MeshStandardMaterial;
  readonly nose: MeshStandardMaterial;
};

export type PetResources = {
  readonly geometries: PetGeometries;
  readonly materials: PetMaterials;
};

export function usePetGeometries(): PetGeometries {
  const sphere = useDisposable(() => new SphereGeometry(1, 24, 16));
  const cone = useDisposable(() => new ConeGeometry(1, 1, 16));
  const cylinder = useDisposable(() => new CylinderGeometry(1, 0.85, 1, 12));
  return { sphere, cone, cylinder };
}

/**
 * A material is created once and its color is updated in place when the color prop changes,
 * so changing a color never creates or disposes a material.
 */
export function useColorMaterial(color: string): MeshStandardMaterial {
  const material = useDisposable(() => new MeshStandardMaterial({ color }));

  useEffect(() => {
    material.color.set(color);
  }, [material, color]);

  return material;
}

export type PetMaterialColors = {
  readonly bodyColor: string;
  readonly eyeColor: string;
};

export function usePetMaterials(colors: PetMaterialColors): PetMaterials {
  const body = useColorMaterial(colors.bodyColor);
  const eye = useColorMaterial(colors.eyeColor);
  const nose = useColorMaterial(NOSE_COLOR);
  return { body, eye, nose };
}

export function usePetResources(colors: PetMaterialColors): PetResources {
  const geometries = usePetGeometries();
  const materials = usePetMaterials(colors);
  return { geometries, materials };
}
