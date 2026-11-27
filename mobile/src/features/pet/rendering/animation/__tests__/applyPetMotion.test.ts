import path from 'path';
import { Box3, Group, Quaternion, Vector3 } from 'three';
import type { Object3D } from 'three';

import { applyDisplayPose } from '../../glb/applyDisplayPose';
import { parseGlb, readGlb } from '../../glb/testing/glbTestUtils';
import { applyPetMotion } from '../applyPetMotion';
import {
  HIGH_KNEES_RIGHT_PEAK_SECONDS,
  JUMPING_JACK_OPEN_PEAK_SECONDS,
  EXERCISE_DURATION_SECONDS,
  LATERAL_RAISE_TOP_SECONDS,
  PET_EXERCISES,
  REST_MOTION,
  computePetMotion,
} from '../petMotion';
import type { PetExercise, PetMotion } from '../petMotion';

const ASSETS_DIR = path.resolve(__dirname, '../../../../../../assets/models/pets');
const MODELS = {
  'professional fox': path.join(ASSETS_DIR, 'fox', 'pet_fox.glb'),
  'provisional fox': path.join(ASSETS_DIR, 'provisional', 'pet_provisional_fox.glb'),
  'provisional wolf': path.join(ASSETS_DIR, 'provisional', 'pet_provisional_wolf.glb'),
} as const;
type ModelName = keyof typeof MODELS;
const MODEL_NAMES = Object.keys(MODELS) as ModelName[];

const ANIMATED_BONES = [
  'Bone_UpperArm_L',
  'Bone_UpperArm_R',
  'Bone_Hand_R',
  'Bone_UpperLeg_L',
  'Bone_UpperLeg_R',
  'Bone_LowerLeg_L',
  'Bone_LowerLeg_R',
  'Bone_Tail_1',
];

const motionAt = (exercise: PetExercise, elapsed: number): PetMotion =>
  computePetMotion({ exercise, elapsed, time: elapsed, reduceMotion: true });

async function loadPosed(model: ModelName): Promise<Object3D> {
  const scene = await parseGlb(readGlb(MODELS[model]).buffer);
  applyDisplayPose(scene);
  return scene;
}

function worldPosition(scene: Object3D, name: string): Vector3 {
  scene.updateMatrixWorld(true);
  const node = scene.getObjectByName(name);
  if (node === undefined) {
    throw new Error(`Node ${name} not found`);
  }
  return node.getWorldPosition(new Vector3());
}

/** True when the hand is hidden by the head seen from the front (inside the Head mesh bounds). */
function isHiddenByHead(scene: Object3D, hand: Vector3): boolean {
  const head = new Box3().setFromObject(scene.getObjectByName('Head') as Object3D, true);
  return hand.x > head.min.x && hand.x < head.max.x && hand.y > head.min.y && hand.y < head.max.y && hand.z < head.max.z;
}

describe.each(MODEL_NAMES)('hands stay visible on the %s (user report: arms hidden behind the face)', (model) => {
  it.each(PET_EXERCISES)('%s never puts a hand inside the head', async (exercise) => {
    const scene = await loadPosed(model);
    const hidden: string[] = [];
    for (let elapsed = 0; elapsed <= EXERCISE_DURATION_SECONDS; elapsed += 0.05) {
      applyPetMotion(scene, motionAt(exercise, elapsed));
      (['L', 'R'] as const).forEach((side) => {
        if (isHiddenByHead(scene, worldPosition(scene, `Bone_Hand_${side}`))) {
          hidden.push(`${side} at ${elapsed.toFixed(2)} s`);
        }
      });
    }
    expect(hidden).toEqual([]);
  });
});

describe.each(MODEL_NAMES)('applyPetMotion on the %s', (model) => {
  it('wave: right hand above the shoulder and outside the head', async () => {
    const scene = await loadPosed(model);
    applyPetMotion(scene, motionAt('wave', 1.0));
    const hand = worldPosition(scene, 'Bone_Hand_R');
    expect(hand.y).toBeGreaterThan(worldPosition(scene, 'Bone_UpperArm_R').y);
    expect(isHiddenByHead(scene, hand)).toBe(false);
  });

  it('lateral raises: both hands above both shoulders', async () => {
    const scene = await loadPosed(model);
    applyPetMotion(scene, motionAt('lateralRaises', LATERAL_RAISE_TOP_SECONDS));
    const shoulderHeight = Math.max(worldPosition(scene, 'Bone_UpperArm_L').y, worldPosition(scene, 'Bone_UpperArm_R').y);
    expect(worldPosition(scene, 'Bone_Hand_L').y).toBeGreaterThan(shoulderHeight);
    expect(worldPosition(scene, 'Bone_Hand_R').y).toBeGreaterThan(shoulderHeight);
  });

  it('jumping jacks: both hands above both shoulders and feet wider apart', async () => {
    const scene = await loadPosed(model);
    const restFeetGap = Math.abs(worldPosition(scene, 'Bone_Foot_L').x - worldPosition(scene, 'Bone_Foot_R').x);
    applyPetMotion(scene, motionAt('jumpingJacks', JUMPING_JACK_OPEN_PEAK_SECONDS));
    const shoulderHeight = Math.max(worldPosition(scene, 'Bone_UpperArm_L').y, worldPosition(scene, 'Bone_UpperArm_R').y);
    expect(worldPosition(scene, 'Bone_Hand_L').y).toBeGreaterThan(shoulderHeight);
    expect(worldPosition(scene, 'Bone_Hand_R').y).toBeGreaterThan(shoulderHeight);
    const feetGap = Math.abs(worldPosition(scene, 'Bone_Foot_L').x - worldPosition(scene, 'Bone_Foot_R').x);
    expect(feetGap).toBeGreaterThan(restFeetGap);
  });

  it('high knees: right foot above the left one and the left arm forward', async () => {
    const scene = await loadPosed(model);
    const restLeftHandZ = worldPosition(scene, 'Bone_Hand_L').z;
    applyPetMotion(scene, motionAt('highKnees', HIGH_KNEES_RIGHT_PEAK_SECONDS));
    expect(worldPosition(scene, 'Bone_Foot_R').y).toBeGreaterThan(worldPosition(scene, 'Bone_Foot_L').y + 0.02);
    expect(worldPosition(scene, 'Bone_Hand_L').z).toBeGreaterThan(restLeftHandZ);
  });

  it('restores the display pose of every animated bone with zero motion', async () => {
    const scene = await loadPosed(model);
    const rest = ANIMATED_BONES.map((bone) => (scene.getObjectByName(bone) as Object3D).quaternion.clone());
    applyPetMotion(scene, motionAt('jumpingJacks', JUMPING_JACK_OPEN_PEAK_SECONDS));
    applyPetMotion(scene, motionAt('highKnees', HIGH_KNEES_RIGHT_PEAK_SECONDS));
    applyPetMotion(scene, { ...REST_MOTION, tailWag: 0.3 });
    applyPetMotion(scene, REST_MOTION);
    // Component comparison: `angleTo` uses acos near 1 and turns float32 rounding (~1e-8) into ~1e-4 rad.
    ANIMATED_BONES.forEach((bone, index) => {
      const restored = (scene.getObjectByName(bone) as Object3D).quaternion.toArray();
      rest[index].toArray().forEach((component, axis) => {
        expect(restored[axis]).toBeCloseTo(component, 6);
      });
    });
  });
});

describe('applyPetMotion: tail', () => {
  it('wags the tail tip sideways', async () => {
    const scene = await loadPosed('professional fox');
    const before = worldPosition(scene, 'Bone_Tail_3');
    applyPetMotion(scene, { ...REST_MOTION, tailWag: 0.35 });
    const after = worldPosition(scene, 'Bone_Tail_3');
    expect(Math.abs(after.x - before.x)).toBeGreaterThan(Math.abs(after.y - before.y));
    expect(Math.abs(after.x - before.x)).toBeGreaterThan(0.02);
  });
});

describe('applyPetMotion: models without rig bones', () => {
  it('does not throw and changes nothing', () => {
    const root = new Group();
    const child = new Group();
    root.add(child);
    expect(() => applyPetMotion(root, motionAt('jumpingJacks', JUMPING_JACK_OPEN_PEAK_SECONDS))).not.toThrow();
    expect(child.quaternion.equals(new Quaternion())).toBe(true);
  });

  it('does not throw for a missing root', () => {
    expect(() => applyPetMotion(null, REST_MOTION)).not.toThrow();
  });
});
