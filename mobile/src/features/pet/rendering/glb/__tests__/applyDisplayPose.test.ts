import { readFileSync } from 'fs';
import { join } from 'path';

import {
  AnimationClip,
  Bone,
  Group,
  Quaternion,
  QuaternionKeyframeTrack,
  Vector3,
  VectorKeyframeTrack,
} from 'three';
import type { Object3D } from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

import { applyDisplayPose } from '../applyDisplayPose';

const ARM_DOWN = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 3);

/** `Pet` root with a hips, upper arm and hand bone chain; the arm points along +X at rest. */
function createRiggedFixture(clips: readonly AnimationClip[] = []): Group {
  const root = new Group();
  root.name = 'Pet';
  const hips = new Bone();
  hips.name = 'Bone_Hips';
  hips.position.set(0, 1, 0);
  const upperArm = new Bone();
  upperArm.name = 'Bone_UpperArm_L';
  upperArm.position.set(0.2, 0.3, 0);
  const hand = new Bone();
  hand.name = 'Bone_Hand_L';
  hand.position.set(0.4, 0, 0);
  upperArm.add(hand);
  hips.add(upperArm);
  root.add(hips);
  root.animations = [...clips];
  root.updateMatrixWorld(true);
  return root;
}

function displayPoseClip(extraTracks: readonly QuaternionKeyframeTrack[] = []): AnimationClip {
  return new AnimationClip('Pose_Display', 0, [
    new QuaternionKeyframeTrack('Bone_UpperArm_L.quaternion', [0], ARM_DOWN.toArray()),
    new VectorKeyframeTrack('Bone_Hips.position', [0], [0, 0.95, 0.02]),
    ...extraTracks,
  ]);
}

function worldPosition(root: Object3D, name: string): Vector3 {
  const node = root.getObjectByName(name);
  if (node === undefined) {
    throw new Error(`Node ${name} not found`);
  }
  return node.getWorldPosition(new Vector3());
}

describe('applyDisplayPose', () => {
  it('writes the first keyframe of Pose_Display to the bones of the model', () => {
    const model = createRiggedFixture([displayPoseClip()]);

    const result = applyDisplayPose(model);

    expect(result).toEqual({ applied: true, issues: [] });
    const upperArm = model.getObjectByName('Bone_UpperArm_L');
    expect(upperArm?.quaternion.angleTo(ARM_DOWN)).toBeLessThan(1e-3);
    // Keyframe values are stored as float32.
    expect(model.getObjectByName('Bone_Hips')?.position.distanceTo(new Vector3(0, 0.95, 0.02))).toBeLessThan(1e-6);
  });

  it('updates the world matrices so the posed hand hangs below the shoulder', () => {
    const model = createRiggedFixture([displayPoseClip()]);

    applyDisplayPose(model);

    expect(worldPosition(model, 'Bone_Hand_L').y).toBeLessThan(worldPosition(model, 'Bone_UpperArm_L').y);
  });

  it('leaves a model without Pose_Display in its bind pose and reports no issue', () => {
    const model = createRiggedFixture([new AnimationClip('Idle', 1, [])]);
    const restQuaternion = model.getObjectByName('Bone_UpperArm_L')?.quaternion.clone();

    const result = applyDisplayPose(model);

    expect(result).toEqual({ applied: false, issues: [] });
    expect(model.getObjectByName('Bone_UpperArm_L')?.quaternion.equals(restQuaternion as Quaternion)).toBe(true);
  });

  it('reports a track for a missing bone and still applies the other tracks', () => {
    const missing = new QuaternionKeyframeTrack('Bone_Tail_9.quaternion', [0], [0, 0, 0, 1]);
    const model = createRiggedFixture([displayPoseClip([missing])]);

    const result = applyDisplayPose(model);

    expect(result.applied).toBe(true);
    expect(result.issues).toEqual(['Display pose track targets the missing node "Bone_Tail_9"']);
    expect(model.getObjectByName('Bone_UpperArm_L')?.quaternion.angleTo(ARM_DOWN)).toBeLessThan(1e-3);
  });

  it('poses only the given instance, not the cached source or another instance', () => {
    const source = createRiggedFixture([displayPoseClip()]);
    const posed = cloneSkinned(source);
    const other = cloneSkinned(source);

    applyDisplayPose(posed);

    expect(source.getObjectByName('Bone_UpperArm_L')?.quaternion.angleTo(ARM_DOWN)).toBeGreaterThan(0.5);
    expect(other.getObjectByName('Bone_UpperArm_L')?.quaternion.angleTo(ARM_DOWN)).toBeGreaterThan(0.5);
  });

  it('never throws on a missing model', () => {
    expect(applyDisplayPose(null)).toEqual({ applied: false, issues: ['The model scene is missing'] });
  });

  it('applies the pose without an animation mixer', () => {
    const source = readFileSync(join(__dirname, '..', 'applyDisplayPose.ts'), 'utf8');
    expect(source).not.toContain('AnimationMixer');
  });
});
