import {
  AnimationClip,
  Bone,
  BoxGeometry,
  BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  QuaternionKeyframeTrack,
  Texture,
  Vector3,
} from 'three';

import { DISPLAY_POSE_CLIP_NAME } from '../../../domain/petModelContract';

export type PetFixtureOptions = {
  /** Node names and material names to leave out of the fixture. */
  readonly omit?: readonly string[];
  /** Adds a second, distinct material that is also named `mat_body`. */
  readonly duplicateBodyMaterial?: boolean;
  /** Adds an `Armature` node. */
  readonly withArmature?: boolean;
  /** Moves the whole model up, so its lowest vertex is above y = 0. */
  readonly offsetY?: number;
  /** Scale of the root node. */
  readonly rootScale?: number;
  /** Mesh names that get no morph target. */
  readonly withoutMorphTargets?: readonly string[];
  /** Gives `mat_body` a base color map. */
  readonly withBodyTexture?: boolean;
  /** Adds a `Bone_UpperArm_L` bone and a `Pose_Display` clip that rotates it to `DISPLAY_POSE_ARM_ROTATION`. */
  readonly withDisplayPose?: boolean;
};

/** Rotation of `Bone_UpperArm_L` in the fixture `Pose_Display` clip (arm lowered by 60 degrees). */
export const DISPLAY_POSE_ARM_ROTATION = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 3);

const MORPH_NAME_BY_NODE: Readonly<Record<string, string>> = {
  Eye_L: 'eyeSize_large',
  Eye_R: 'eyeSize_large',
  Ear_L: 'earSize_large',
  Ear_R: 'earSize_large',
};

function createMaterial(name: string, color: string): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color });
  material.name = name;
  return material;
}

function createMesh(
  name: string,
  material: MeshStandardMaterial | undefined,
  size: readonly [number, number, number],
  position: readonly [number, number, number],
  withMorphTarget: boolean,
): Mesh {
  const geometry = new BoxGeometry(size[0], size[1], size[2]);
  const mesh = new Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(position[0], position[1], position[2]);

  const morphName = MORPH_NAME_BY_NODE[name];
  if (withMorphTarget && morphName !== undefined) {
    const base = geometry.getAttribute('position');
    const target = new BufferAttribute(new Float32Array(base.count * 3), 3);
    target.name = morphName;
    geometry.morphAttributes.position = [target];
    mesh.morphTargetDictionary = { [morphName]: 0 };
    mesh.morphTargetInfluences = [0];
  }
  return mesh;
}

/**
 * Builds a small hierarchy that follows the asset contract: bipedal nodes, named materials and
 * eye/ear morph targets. The lowest vertex is at y = 0. Options remove or break parts of it.
 */
export function createPetFixture(options: PetFixtureOptions = {}): Group {
  const omit = new Set(options.omit ?? []);
  const withoutMorph = new Set(options.withoutMorphTargets ?? []);
  const offsetY = options.offsetY ?? 0;

  const materials: Record<string, MeshStandardMaterial> = {
    mat_body: createMaterial('mat_body', '#FF9F43'),
    mat_eye: createMaterial('mat_eye', '#1DD1A1'),
    mat_chest: createMaterial('mat_chest', '#F8FAFC'),
    mat_tail_tip: createMaterial('mat_tail_tip', '#FFFFFF'),
  };
  if (options.withBodyTexture === true) {
    materials.mat_body.map = new Texture();
  }

  const pick = (name: string): MeshStandardMaterial | undefined =>
    omit.has(name) ? undefined : materials[name];

  const root = new Group();
  root.name = 'Pet';
  root.position.y = offsetY;
  root.scale.setScalar(options.rootScale ?? 1);

  const parts: readonly (readonly [
    string,
    string,
    [number, number, number],
    [number, number, number],
  ])[] = [
    ['Body', 'mat_body', [0.5, 0.6, 0.3], [0, 0.9, 0]],
    ['Head', 'mat_body', [0.4, 0.4, 0.4], [0, 1.4, 0]],
    ['Eye_L', 'mat_eye', [0.06, 0.06, 0.02], [-0.1, 1.45, 0.2]],
    ['Eye_R', 'mat_eye', [0.06, 0.06, 0.02], [0.1, 1.45, 0.2]],
    ['Ear_L', 'mat_body', [0.1, 0.25, 0.05], [-0.15, 1.7, 0]],
    ['Ear_R', 'mat_body', [0.1, 0.25, 0.05], [0.15, 1.7, 0]],
    ['Arm_L', 'mat_body', [0.1, 0.5, 0.1], [-0.35, 0.9, 0]],
    ['Arm_R', 'mat_body', [0.1, 0.5, 0.1], [0.35, 0.9, 0]],
    ['Leg_L', 'mat_body', [0.15, 0.6, 0.15], [-0.12, 0.3, 0]],
    ['Leg_R', 'mat_body', [0.15, 0.6, 0.15], [0.12, 0.3, 0]],
    ['Tail', 'mat_tail_tip', [0.1, 0.1, 0.5], [0, 0.7, -0.4]],
    ['Chest', 'mat_chest', [0.3, 0.4, 0.05], [0, 0.95, 0.16]],
  ];

  parts.forEach(([name, materialName, size, position]) => {
    if (omit.has(name)) {
      return;
    }
    root.add(createMesh(name, pick(materialName), size, position, !withoutMorph.has(name)));
  });

  if (options.duplicateBodyMaterial === true) {
    root.add(createMesh('Extra', createMaterial('mat_body', '#000000'), [0.1, 0.1, 0.1], [0, 1, 0], false));
  }
  if (options.withArmature === true) {
    const armature = new Object3D();
    armature.name = 'Armature';
    root.add(armature);
  }
  if (options.withDisplayPose === true) {
    const upperArm = new Bone();
    upperArm.name = 'Bone_UpperArm_L';
    upperArm.position.set(-0.3, 1.1, 0);
    root.add(upperArm);
    root.animations = [
      new AnimationClip(DISPLAY_POSE_CLIP_NAME, 0, [
        new QuaternionKeyframeTrack('Bone_UpperArm_L.quaternion', [0], DISPLAY_POSE_ARM_ROTATION.toArray()),
      ]),
    ];
  }
  return root;
}
