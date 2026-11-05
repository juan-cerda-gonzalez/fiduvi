/**
 * Asset contract that every GLB pet model must follow. Pure constants: the domain never
 * imports `three`. The production specification lives in `docs/pet-model-production-spec.md`.
 */
/** Version 2 (PET-004) only adds optional items, so every version 1 model stays valid. */
export const PET_MODEL_CONTRACT_VERSION = 2;

export const REQUIRED_MATERIAL_IDS = ['mat_body', 'mat_eye'] as const;

/** Regions with a fixed, species-defined color. Each region present in the art has its own material. */
export const OPTIONAL_MATERIAL_IDS = [
  'mat_muzzle',
  'mat_chest',
  'mat_tail',
  'mat_tail_tip',
  'mat_nose',
  'mat_inner_ear',
  'mat_paws',
  'mat_ear_tip',
  'mat_mouth',
  'mat_tongue',
  'mat_eye_shine',
] as const;

export type RequiredMaterialId = (typeof REQUIRED_MATERIAL_IDS)[number];
export type OptionalMaterialId = (typeof OPTIONAL_MATERIAL_IDS)[number];

export const PET_MODEL_NODE_NAMES = {
  root: 'Pet',
  armature: 'Armature',
  body: 'Body',
  head: 'Head',
  eyeLeft: 'Eye_L',
  eyeRight: 'Eye_R',
  earLeft: 'Ear_L',
  earRight: 'Ear_R',
  armLeft: 'Arm_L',
  armRight: 'Arm_R',
  legLeft: 'Leg_L',
  legRight: 'Leg_R',
  tail: 'Tail',
} as const;

/** Nodes that must exist under the root. The armature is required only for final models. */
export const REQUIRED_NODE_NAMES: readonly string[] = [
  PET_MODEL_NODE_NAMES.body,
  PET_MODEL_NODE_NAMES.head,
  PET_MODEL_NODE_NAMES.eyeLeft,
  PET_MODEL_NODE_NAMES.eyeRight,
  PET_MODEL_NODE_NAMES.earLeft,
  PET_MODEL_NODE_NAMES.earRight,
  PET_MODEL_NODE_NAMES.armLeft,
  PET_MODEL_NODE_NAMES.armRight,
  PET_MODEL_NODE_NAMES.legLeft,
  PET_MODEL_NODE_NAMES.legRight,
  PET_MODEL_NODE_NAMES.tail,
];

/**
 * Morph target influence 0 = `normal`/`small`/open eyes, 1 = `large`/closed eyes. `blink` is
 * optional and prepared for a future blink animation; no control drives it yet.
 */
export const PET_MODEL_MORPH_TARGETS = {
  eyeSizeLarge: 'eyeSize_large',
  earSizeLarge: 'earSize_large',
  blink: 'blink',
} as const;

/** Single-keyframe clip with the relaxed pose shown in the app; the bind pose is only for the rig. */
export const DISPLAY_POSE_CLIP_NAME = 'Pose_Display';

/** Clip names a model may contain. Only `Pose_Display` is used now; the others are for later stories. */
export const RESERVED_ANIMATION_CLIP_NAMES: readonly string[] = [
  DISPLAY_POSE_CLIP_NAME,
  'Idle',
  'Breathe',
  'Blink',
  'Walk',
  'Run',
  'Stretch',
  'Celebrate',
];

/** glTF extensions a model may use. Draco, meshopt and KTX2/Basis are not supported. */
export const ALLOWED_GLTF_EXTENSIONS: readonly string[] = [
  'KHR_mesh_quantization',
  'KHR_texture_transform',
];

/** Maximum distance in scene units between the lowest vertex and y = 0. */
export const MODEL_ORIGIN_TOLERANCE = 0.01;

/**
 * Bone names shared by every species rig, so that animation clips can be reused (assumption, open
 * question Q9). Humanoid-compatible: spine chain, arms, legs, and a three-bone tail.
 */
export const RIG_BONE_NAMES: readonly string[] = [
  'Bone_Hips',
  'Bone_Spine',
  'Bone_Chest',
  'Bone_Neck',
  'Bone_Head',
  'Bone_Shoulder_L',
  'Bone_Shoulder_R',
  'Bone_UpperArm_L',
  'Bone_UpperArm_R',
  'Bone_LowerArm_L',
  'Bone_LowerArm_R',
  'Bone_Hand_L',
  'Bone_Hand_R',
  'Bone_UpperLeg_L',
  'Bone_UpperLeg_R',
  'Bone_LowerLeg_L',
  'Bone_LowerLeg_R',
  'Bone_Foot_L',
  'Bone_Foot_R',
  'Bone_Tail_1',
  'Bone_Tail_2',
  'Bone_Tail_3',
];
