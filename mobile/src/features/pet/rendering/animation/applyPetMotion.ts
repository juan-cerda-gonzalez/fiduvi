import { Quaternion, Vector3 } from 'three';
import type { Object3D } from 'three';

import type { PetMotion } from './petMotion';

/**
 * Rig axes driven by the code animation, measured on the bundled GLBs (professional fox,
 * provisional fox and wolf) and recorded in `docs/pet-model-production-spec.md`:
 * - arm raise: `UpperArm_R` +Z, `UpperArm_L` −Z; arm swing forward: −X (both);
 * - leg spread: `UpperLeg_R` +Z, `UpperLeg_L` −Z; leg lift forward: −X (both); knee bend: +X;
 * - right hand wave: +Z; tail wag: `Tail_1` Z.
 * Asserted per exercise by `applyPetMotion.test.ts`.
 */
const X_AXIS = new Vector3(1, 0, 0);
const Z_AXIS = new Vector3(0, 0, 1);

type BoneRotation = { readonly z: number; readonly x: number };
type BoneDriver = (motion: PetMotion) => BoneRotation;

const BONE_DRIVERS: Readonly<Record<string, BoneDriver>> = {
  Bone_UpperArm_R: (motion) => ({ z: motion.armRaise.right, x: -motion.armSwing.right }),
  Bone_UpperArm_L: (motion) => ({ z: -motion.armRaise.left, x: -motion.armSwing.left }),
  Bone_Hand_R: (motion) => ({ z: motion.handWave, x: 0 }),
  Bone_UpperLeg_R: (motion) => ({ z: motion.legSpread.right, x: -motion.legLift.right }),
  Bone_UpperLeg_L: (motion) => ({ z: -motion.legSpread.left, x: -motion.legLift.left }),
  Bone_LowerLeg_R: (motion) => ({ z: 0, x: motion.kneeBend.right }),
  Bone_LowerLeg_L: (motion) => ({ z: 0, x: motion.kneeBend.left }),
  Bone_Tail_1: (motion) => ({ z: motion.tailWag, x: 0 }),
};

/** Display-pose rotation of each animated bone instance, captured the first time it is driven. */
const restRotations = new WeakMap<Object3D, Quaternion>();
const zRotation = new Quaternion();
const xRotation = new Quaternion();

function rotateFromRest(bone: Object3D, rotation: BoneRotation): void {
  let rest = restRotations.get(bone);
  if (rest === undefined) {
    rest = bone.quaternion.clone();
    restRotations.set(bone, rest);
  }
  bone.quaternion
    .copy(rest)
    .multiply(zRotation.setFromAxisAngle(Z_AXIS, rotation.z))
    .multiply(xRotation.setFromAxisAngle(X_AXIS, rotation.x));
}

/**
 * Writes the exercise motion on top of the display pose of every model under `root`. Models
 * without rig bones (procedural fallback) are left untouched. Never throws; allocates only when a
 * bone is seen for the first time.
 */
export function applyPetMotion(root: Object3D | null | undefined, motion: PetMotion): void {
  if (root === null || root === undefined) {
    return;
  }
  root.traverse((node) => {
    const driver = BONE_DRIVERS[node.name];
    if (driver !== undefined) {
      rotateFromRest(node, driver(motion));
    }
  });
}
