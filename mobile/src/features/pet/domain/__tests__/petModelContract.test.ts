import {
  DISPLAY_POSE_CLIP_NAME,
  OPTIONAL_MATERIAL_IDS,
  PET_MODEL_CONTRACT_VERSION,
  RESERVED_ANIMATION_CLIP_NAMES,
  PET_MODEL_MORPH_TARGETS,
  PET_MODEL_NODE_NAMES,
  REQUIRED_MATERIAL_IDS,
  REQUIRED_NODE_NAMES,
  RIG_BONE_NAMES,
} from '../petModelContract';

describe('petModelContract', () => {
  it('is at contract version 2', () => {
    expect(PET_MODEL_CONTRACT_VERSION).toBe(2);
  });

  it('adds the version 2 optional materials for ear tips, mouth, tongue and eye catchlights', () => {
    expect(OPTIONAL_MATERIAL_IDS).toEqual(
      expect.arrayContaining(['mat_ear_tip', 'mat_mouth', 'mat_tongue', 'mat_eye_shine']),
    );
  });

  it('reserves the display pose and the future animation clip names', () => {
    expect(DISPLAY_POSE_CLIP_NAME).toBe('Pose_Display');
    expect([...RESERVED_ANIMATION_CLIP_NAMES].sort()).toEqual(
      ['Pose_Display', 'Idle', 'Breathe', 'Blink', 'Walk', 'Run', 'Stretch', 'Celebrate'].sort(),
    );
  });

  it('requires the body and eye materials', () => {
    expect([...REQUIRED_MATERIAL_IDS].sort()).toEqual(['mat_body', 'mat_eye']);
  });

  it('lists optional materials for the fixed species regions', () => {
    expect(OPTIONAL_MATERIAL_IDS).toEqual(
      expect.arrayContaining([
        'mat_muzzle',
        'mat_chest',
        'mat_tail',
        'mat_tail_tip',
        'mat_nose',
        'mat_inner_ear',
        'mat_paws',
      ]),
    );
  });

  it('does not repeat a material id between required and optional lists', () => {
    const all = [...REQUIRED_MATERIAL_IDS, ...OPTIONAL_MATERIAL_IDS];
    expect(new Set(all).size).toBe(all.length);
  });

  it('requires the bipedal node names under the Pet root', () => {
    expect(PET_MODEL_NODE_NAMES.root).toBe('Pet');
    expect([...REQUIRED_NODE_NAMES].sort()).toEqual(
      [
        'Arm_L',
        'Arm_R',
        'Body',
        'Ear_L',
        'Ear_R',
        'Eye_L',
        'Eye_R',
        'Head',
        'Leg_L',
        'Leg_R',
        'Tail',
      ].sort(),
    );
  });

  it('names the armature and the morph targets', () => {
    expect(PET_MODEL_NODE_NAMES.armature).toBe('Armature');
    expect(PET_MODEL_MORPH_TARGETS).toEqual({
      eyeSizeLarge: 'eyeSize_large',
      earSizeLarge: 'earSize_large',
      blink: 'blink',
    });
  });

  it('defines the shared rig bone names without duplicates', () => {
    expect(RIG_BONE_NAMES).toEqual(
      expect.arrayContaining(['Bone_Hips', 'Bone_Spine', 'Bone_Chest', 'Bone_Neck', 'Bone_Head', 'Bone_UpperArm_L', 'Bone_UpperLeg_R', 'Bone_Foot_L', 'Bone_Tail_1']),
    );
    expect(new Set(RIG_BONE_NAMES).size).toBe(RIG_BONE_NAMES.length);
    expect(RIG_BONE_NAMES.every((name) => name.startsWith('Bone_'))).toBe(true);
  });
});
