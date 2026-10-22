import type { Object3D } from 'three';

import { PET_MODEL_NODE_NAMES } from '../../domain/petModelContract';

/**
 * `GLTFLoader` wraps the file content in an unnamed scene group. The contract is defined on the
 * `Pet` node, so the model is the `Pet` node when it exists; otherwise the scene itself is
 * returned and the validator reports the missing root.
 */
export function extractPetRoot(scene: Object3D): Object3D {
  return scene.getObjectByName(PET_MODEL_NODE_NAMES.root) ?? scene;
}
