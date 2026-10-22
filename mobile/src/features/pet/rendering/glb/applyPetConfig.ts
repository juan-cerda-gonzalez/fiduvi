import { Mesh } from 'three';
import type { Material, Object3D } from 'three';

import type { PetConfig } from '../../domain/petConfig';
import { PET_MODEL_MORPH_TARGETS, PET_MODEL_NODE_NAMES } from '../../domain/petModelContract';

const BODY_MATERIAL = 'mat_body';
const EYE_MATERIAL = 'mat_eye';

function forEachMesh(root: Object3D, visit: (mesh: Mesh) => void): void {
  root.traverse((node) => {
    if (node instanceof Mesh) {
      visit(node);
    }
  });
}

function setMaterialColor(root: Object3D, materialName: string, color: string): void {
  forEachMesh(root, (mesh) => {
    const materials: Material[] = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    materials.forEach((material) => {
      if (material.name === materialName && 'color' in material) {
        (material as Material & { color: { set: (value: string) => void } }).color.set(color);
      }
    });
  });
}

function setMorphInfluence(
  root: Object3D,
  nodeNames: readonly string[],
  target: string,
  influence: number,
): void {
  nodeNames.forEach((nodeName) => {
    const node = root.getObjectByName(nodeName);
    if (node === undefined) {
      return;
    }
    forEachMesh(node, (mesh) => {
      const index = mesh.morphTargetDictionary?.[target];
      if (index !== undefined && mesh.morphTargetInfluences !== undefined) {
        mesh.morphTargetInfluences[index] = influence;
      }
    });
  });
}

/**
 * Applies a `PetConfig` to a loaded model by stable names. Colors and morph influences are
 * updated in place; no geometry, material or texture is created or disposed. Secondary
 * materials (chest, muzzle, tail tip...) keep their authored color.
 */
export function applyPetConfig(root: Object3D, config: PetConfig): void {
  setMaterialColor(root, BODY_MATERIAL, config.bodyColor);
  setMaterialColor(root, EYE_MATERIAL, config.eyeColor);
  setMorphInfluence(
    root,
    [PET_MODEL_NODE_NAMES.eyeLeft, PET_MODEL_NODE_NAMES.eyeRight],
    PET_MODEL_MORPH_TARGETS.eyeSizeLarge,
    config.eyeSize === 'large' ? 1 : 0,
  );
  setMorphInfluence(
    root,
    [PET_MODEL_NODE_NAMES.earLeft, PET_MODEL_NODE_NAMES.earRight],
    PET_MODEL_MORPH_TARGETS.earSizeLarge,
    config.earSize === 'large' ? 1 : 0,
  );
}
