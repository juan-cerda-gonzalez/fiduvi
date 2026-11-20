/**
 * @jest-environment node
 */
import path from 'path';
import { Box3, Color, Vector3 } from 'three';
import type { Mesh, MeshStandardMaterial, Object3D } from 'three';

import { createDefaultPetConfig } from '../../../domain/petConfig';
import { DISPLAY_POSE_CLIP_NAME, RIG_BONE_NAMES } from '../../../domain/petModelContract';
import { applyDisplayPose } from '../applyDisplayPose';
import { applyPetConfig } from '../applyPetConfig';
import {
  decodePng,
  embeddedImage,
  linearToSrgbByte,
  materialBorderTurningAngles,
  meanLuminance,
  meshesOf,
  normalsByPosition,
  parseGlb,
  radiusProfileAlong,
  readGlb,
  skinnedMeshesOf,
  triangleCount,
} from '../testing/glbTestUtils';
import type { GlbFile } from '../testing/glbTestUtils';
import { validatePetModel } from '../validatePetModel';

const ASSETS_DIR = path.resolve(__dirname, '../../../../../../assets/models/pets');
const FOX_FILE = path.join(ASSETS_DIR, 'fox', 'pet_fox.glb');
const PROVISIONAL_FOX_FILE = path.join(ASSETS_DIR, 'provisional', 'pet_provisional_fox.glb');

/** Region materials of the professional fox and their authored sRGB colors (`null` = tinted at runtime). */
const REGION_COLORS: Readonly<Record<string, string | null>> = {
  mat_body: null,
  mat_eye: null,
  mat_chest: '#F7E7D9',
  mat_muzzle: '#F7E7D9',
  mat_tail_tip: '#F7E7D9',
  mat_paws: '#4A2E24',
  mat_ear_tip: '#4A2E24',
  mat_inner_ear: '#F2C9B8',
  mat_nose: '#1E1412',
  mat_mouth: '#5A1E1E',
  mat_tongue: '#E9817F',
  mat_eye_shine: '#FFFFFF',
};
const FIXED_MATERIALS = Object.keys(REGION_COLORS).filter((name) => REGION_COLORS[name] !== null);
const COLOR_TOLERANCE = 2;

const MAX_TRIANGLES = 25000;
const MAX_MATERIALS = 14;
const MAX_BONES = 22;
const MAX_FILE_BYTES = 1.5 * 1024 * 1024;
const MAX_BODY_TEXTURE_SIZE = 512;
const MAX_OTHER_TEXTURE_SIZE = 64;
const MIN_BODY_TEXTURE_LUMINANCE = 0.8;

const EYE_MORPH_NODES = ['Eye_L', 'Eye_R', 'Pupil_L', 'Pupil_R', 'EyeShine_L', 'EyeShine_R', 'Lash_L', 'Lash_R'];
const BLINK_MORPH_NODES = ['Eyelid_L', 'Eyelid_R', 'Lash_L', 'Lash_R'];
const SEAMLESS_NEIGHBOURS: readonly (readonly [string, string, number])[] = [
  ['Head', 'Neck', 20],
  ['Neck', 'Body', 20],
  ['Arm_L', 'Body', 8],
  ['Arm_R', 'Body', 8],
  ['Leg_L', 'Body', 20],
  ['Leg_R', 'Body', 20],
  ['Tail', 'Body', 20],
  ['Ear_L', 'Head', 20],
  ['Ear_R', 'Head', 20],
];

const SKIN_NODES = ['Head', 'Neck', 'Body', 'Arm_L', 'Arm_R', 'Leg_L', 'Leg_R', 'Tail', 'Ear_L', 'Ear_R'];
/** Limb node and the two bones whose positions delimit the part of the limb that is measured. */
const LIMB_SPANS: readonly (readonly [string, string, string])[] = [
  ['Arm_L', 'Bone_UpperArm_L', 'Bone_Hand_L'],
  ['Arm_R', 'Bone_UpperArm_R', 'Bone_Hand_R'],
  ['Leg_L', 'Bone_UpperLeg_L', 'Bone_Foot_L'],
  ['Leg_R', 'Bone_UpperLeg_R', 'Bone_Foot_R'],
];
const LIMB_SLICE_COUNT = 10;
const MAX_BORDER_MEAN_TURNING_DEGREES = 30;
const MAX_LIMB_RADIUS_BEND_RATIO = 0.08;
const MIN_HEAD_TORSO_CLEARANCE = 0.02;
const MIN_NECK_HEIGHT = 0.05;
const MAX_NECK_TO_HEAD_WIDTH = 0.45;
const DEGREES_PER_RADIAN = 180 / Math.PI;

let fox: GlbFile;

beforeAll(() => {
  fox = readGlb(FOX_FILE);
});

const loadFox = (): Promise<Object3D> => parseGlb(fox.buffer);

function boundsOf(scene: Object3D, name: string): Box3 {
  const node = scene.getObjectByName(name);
  if (node === undefined) {
    throw new Error(`Node ${name} not found`);
  }
  return new Box3().setFromObject(node, true);
}

function sizeOf(scene: Object3D, name: string): Vector3 {
  return boundsOf(scene, name).getSize(new Vector3());
}

function materialsByName(scene: Object3D): Map<string, MeshStandardMaterial> {
  const found = new Map<string, MeshStandardMaterial>();
  scene.traverse((node) => {
    const mesh = node as Mesh;
    if (mesh.isMesh === true) {
      (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((material) =>
        found.set(material.name, material as MeshStandardMaterial),
      );
    }
  });
  return found;
}

function hexOf(color: Color): string {
  return `#${color.getHexString().toUpperCase()}`;
}

function worldPosition(scene: Object3D, name: string): Vector3 {
  const node = scene.getObjectByName(name);
  if (node === undefined) {
    throw new Error(`Node ${name} not found`);
  }
  return node.getWorldPosition(new Vector3());
}

describe('professional fox GLB file', () => {
  it('is a binary glTF 2.0 file within the size budget', () => {
    const view = new DataView(fox.buffer);
    expect(view.getUint32(0, true)).toBe(0x46546c67);
    expect(view.getUint32(4, true)).toBe(2);
    expect(fox.byteLength).toBeLessThanOrEqual(MAX_FILE_BYTES);
  });

  it('uses no glTF extension and no transparent material', () => {
    expect(fox.document.extensionsUsed ?? []).toEqual([]);
    fox.document.materials.forEach((material) => expect(material.alphaMode ?? 'OPAQUE').toBe('OPAQUE'));
  });

  it('has every region material exactly once and at most 14 materials', () => {
    const names = fox.document.materials.map((material) => material.name);
    expect(names).toEqual(expect.arrayContaining(Object.keys(REGION_COLORS)));
    expect(new Set(names).size).toBe(names.length);
    expect(names.length).toBeLessThanOrEqual(MAX_MATERIALS);
  });

  it('uses every region material on at least one primitive', () => {
    const used = new Set(fox.document.meshes.flatMap((mesh) => mesh.primitives.map((primitive) => primitive.material)));
    Object.keys(REGION_COLORS).forEach((name) => {
      const index = fox.document.materials.findIndex((material) => material.name === name);
      expect(used.has(index)).toBe(true);
    });
  });

  it.each(FIXED_MATERIALS)('authors %s with the reference palette color', (name) => {
    const factor = fox.document.materials.find((material) => material.name === name)?.pbrMetallicRoughness
      .baseColorFactor ?? [1, 1, 1, 1];
    // Parsed directly: `new Color(hex)` would convert the sRGB hex to linear (three color management).
    const hex = REGION_COLORS[name] as string;
    const expectedBytes = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
    const actualBytes = factor.slice(0, 3).map(linearToSrgbByte);
    actualBytes.forEach((value, channel) =>
      expect(Math.abs(value - expectedBytes[channel])).toBeLessThanOrEqual(COLOR_TOLERANCE),
    );
  });

  it('stays within the triangle budget', () => {
    expect(triangleCount(fox.document)).toBeLessThanOrEqual(MAX_TRIANGLES);
  });

  it('embeds one bright, power-of-two fur texture of at most 512 px on mat_body', () => {
    const bodyMaterial = fox.document.materials.find((material) => material.name === 'mat_body');
    const textureIndex = bodyMaterial?.pbrMetallicRoughness.baseColorTexture?.index;
    expect(textureIndex).toBeDefined();
    const imageIndex = fox.document.textures?.[textureIndex as number].source as number;
    const png = decodePng(embeddedImage(fox, imageIndex));

    expect(png.width).toBeLessThanOrEqual(MAX_BODY_TEXTURE_SIZE);
    expect(png.height).toBeLessThanOrEqual(MAX_BODY_TEXTURE_SIZE);
    expect(Math.log2(png.width) % 1).toBe(0);
    expect(Math.log2(png.height) % 1).toBe(0);
    expect(meanLuminance(png)).toBeGreaterThanOrEqual(MIN_BODY_TEXTURE_LUMINANCE);

    (fox.document.images ?? []).forEach((_image, index) => {
      if (index !== imageIndex) {
        const other = decodePng(embeddedImage(fox, index));
        expect(Math.max(other.width, other.height)).toBeLessThanOrEqual(MAX_OTHER_TEXTURE_SIZE);
      }
    });
  });

  it('has one skin with the 22 shared bones', () => {
    expect(fox.document.skins).toHaveLength(1);
    expect(fox.document.skins?.[0].joints.length).toBeLessThanOrEqual(MAX_BONES);
  });

  it('ships Pose_Display as its only clip, with tracks for contract bones only', () => {
    const animations = fox.document.animations ?? [];
    expect(animations.map((animation) => animation.name)).toEqual([DISPLAY_POSE_CLIP_NAME]);
    const targets = animations[0].channels.map((channel) => fox.document.nodes?.[channel.target.node]?.name);
    expect(targets.length).toBeGreaterThan(0);
    targets.forEach((name) => expect(RIG_BONE_NAMES).toContain(name));
  });
});

describe('professional fox model', () => {
  it('conforms to the asset contract as a final model', async () => {
    const scene = await loadFox();
    const { issues, supportedOptions } = validatePetModel(scene, { isFinal: true, extensionsUsed: [] });

    expect(issues).toEqual([]);
    expect(supportedOptions).toEqual({ eyeSize: ['normal', 'large'], earSize: ['small', 'large'] });
  });

  it('follows the reference proportions in its bind pose', async () => {
    const scene = await loadFox();
    const total = new Box3().setFromObject(scene, true).getSize(new Vector3()).y;
    const head = sizeOf(scene, 'Head');
    const headBounds = boundsOf(scene, 'Head');

    expect(Math.abs(total - 1)).toBeLessThanOrEqual(0.02);
    expect(head.y / total).toBeGreaterThanOrEqual(0.26);
    expect(head.y / total).toBeLessThanOrEqual(0.29);
    expect(boundsOf(scene, 'Ear_L').max.y - headBounds.max.y).toBeGreaterThanOrEqual(0.55 * head.y);
    expect(sizeOf(scene, 'Eye_L').y).toBeGreaterThanOrEqual(0.22 * head.y);
    expect(sizeOf(scene, 'Tail').length()).toBeGreaterThanOrEqual(0.55 * total);
    expect(sizeOf(scene, 'Tail').x).toBeGreaterThanOrEqual(0.6 * sizeOf(scene, 'Body').x);
    expect(headBounds.max.z - boundsOf(scene, 'Eye_L').max.z).toBeLessThanOrEqual(0.35 * head.z);
  });

  it('shows a natural neck between the head and the torso', async () => {
    const scene = await loadFox();
    const clearance = boundsOf(scene, 'Head').min.y - boundsOf(scene, 'Body').max.y;

    expect(clearance).toBeGreaterThanOrEqual(MIN_HEAD_TORSO_CLEARANCE);
    expect(sizeOf(scene, 'Neck').y).toBeGreaterThanOrEqual(MIN_NECK_HEIGHT);
    expect(sizeOf(scene, 'Neck').x / sizeOf(scene, 'Head').x).toBeLessThanOrEqual(MAX_NECK_TO_HEAD_WIDTH);
  });

  it('is clearly different from the provisional fox head proportion', async () => {
    const provisional = await parseGlb(readGlb(PROVISIONAL_FOX_FILE).buffer);
    const ratio = sizeOf(provisional, 'Head').y / new Box3().setFromObject(provisional, true).getSize(new Vector3()).y;

    expect(ratio < 0.26 || ratio > 0.29).toBe(true);
  });

  it('is bound in an A-pose with the upper arms 30 to 60 degrees below horizontal', async () => {
    const scene = await loadFox();
    (['L', 'R'] as const).forEach((side) => {
      const shoulder = worldPosition(scene, `Bone_UpperArm_${side}`);
      const elbow = worldPosition(scene, `Bone_LowerArm_${side}`);
      const direction = elbow.sub(shoulder).normalize();
      const degreesBelow = (Math.asin(-direction.y) * 180) / Math.PI;
      expect(degreesBelow).toBeGreaterThanOrEqual(30);
      expect(degreesBelow).toBeLessThanOrEqual(60);
    });
  });

  it('contains every shared rig bone and binds the skin with normalized weights', async () => {
    const scene = await loadFox();
    RIG_BONE_NAMES.forEach((name) => expect(scene.getObjectByName(name)).toBeDefined());
    const meshes = skinnedMeshesOf(scene);
    expect(meshes.length).toBeGreaterThanOrEqual(15);
    meshes.forEach((mesh) => {
      expect(mesh.geometry.attributes).not.toHaveProperty('skinIndex1');
      const weights = mesh.geometry.attributes.skinWeight;
      for (let vertex = 0; vertex < weights.count; vertex += 1) {
        const sum = weights.getX(vertex) + weights.getY(vertex) + weights.getZ(vertex) + weights.getW(vertex);
        expect(Math.abs(sum - 1)).toBeLessThan(0.001);
      }
    });
  });

  it('has the eye, ear and blink morph targets, all at influence 0', async () => {
    const scene = await loadFox();
    EYE_MORPH_NODES.forEach((name) =>
      expect(meshesOf(scene, name).some((mesh) => mesh.morphTargetDictionary?.eyeSize_large !== undefined)).toBe(true),
    );
    ['Ear_L', 'Ear_R'].forEach((name) =>
      expect(meshesOf(scene, name).some((mesh) => mesh.morphTargetDictionary?.earSize_large !== undefined)).toBe(true),
    );
    BLINK_MORPH_NODES.forEach((name) =>
      expect(meshesOf(scene, name).some((mesh) => mesh.morphTargetDictionary?.blink !== undefined)).toBe(true),
    );
    scene.traverse((node) => {
      ((node as Mesh).morphTargetInfluences ?? []).forEach((influence) => expect(influence).toBe(0));
    });
  });

  it('has the face overlay meshes and the accessory slots', async () => {
    const scene = await loadFox();
    ['Neck', 'Nose', 'Mouth', 'Tongue', 'Slot_Head', 'Slot_Neck', 'Slot_Back'].forEach((name) =>
      expect(scene.getObjectByName(name)).toBeDefined(),
    );
  });

  it.each(SEAMLESS_NEIGHBOURS)('%s and %s share boundary vertices with continuous shading', async (first, second, minimum) => {
    const scene = await loadFox();
    const firstNormals = normalsByPosition(scene, first);
    const secondNormals = normalsByPosition(scene, second);
    const shared = [...firstNormals.keys()].filter((key) => secondNormals.has(key));
    const maxAngle = (12 * Math.PI) / 180;
    const agreeing = shared.filter(
      (key) => (firstNormals.get(key) as Vector3).angleTo(secondNormals.get(key) as Vector3) < maxAngle,
    );

    expect(shared.length).toBeGreaterThanOrEqual(minimum);
    expect(agreeing.length / shared.length).toBeGreaterThanOrEqual(0.95);
  });

  it('has color zone borders that read as smooth curves', async () => {
    const scene = await loadFox();
    const angles = materialBorderTurningAngles(scene, SKIN_NODES);
    const meanDegrees = (angles.reduce((total, angle) => total + angle, 0) / angles.length) * DEGREES_PER_RADIAN;

    expect(angles.length).toBeGreaterThan(50);
    expect(meanDegrees).toBeLessThanOrEqual(MAX_BORDER_MEAN_TURNING_DEGREES);
  });

  it.each(LIMB_SPANS)('%s tapers without lumps or kinks', async (name, startBone, endBone) => {
    const scene = await loadFox();
    const profile = radiusProfileAlong(
      scene,
      name,
      worldPosition(scene, startBone),
      worldPosition(scene, endBone),
      LIMB_SLICE_COUNT,
    ).slice(1, -1); // the first slice joins the torso and the last one flares into the paw
    const meanRadius = profile.reduce((total, radius) => total + radius, 0) / profile.length;
    const bends = profile.slice(1, -1).map((radius, index) => Math.abs(profile[index] - 2 * radius + profile[index + 2]));

    expect(Math.max(...bends) / meanRadius).toBeLessThanOrEqual(MAX_LIMB_RADIUS_BEND_RATIO);
  });
});

describe('professional fox display pose', () => {
  it('relaxes both arms below the shoulders and keeps the feet on the ground', async () => {
    const scene = await loadFox();

    const result = applyDisplayPose(scene);

    expect(result).toEqual({ applied: true, issues: [] });
    (['L', 'R'] as const).forEach((side) => {
      const shoulder = worldPosition(scene, `Bone_UpperArm_${side}`);
      const direction = worldPosition(scene, `Bone_LowerArm_${side}`).sub(shoulder).normalize();
      expect((Math.asin(-direction.y) * 180) / Math.PI).toBeGreaterThanOrEqual(65);
      expect(worldPosition(scene, `Bone_Hand_${side}`).y).toBeLessThan(shoulder.y);
    });
    expect(Math.abs(new Box3().setFromObject(scene, true).min.y)).toBeLessThanOrEqual(0.01);
  });
});

describe('applyPetConfig on the professional fox', () => {
  function influencesOf(scene: Object3D, morphName: string): number[] {
    const influences: number[] = [];
    scene.traverse((node) => {
      const mesh = node as Mesh;
      const index = mesh.morphTargetDictionary?.[morphName];
      if (index !== undefined) {
        influences.push((mesh.morphTargetInfluences as number[])[index]);
      }
    });
    return influences;
  }

  it('drives the size morphs on every mesh that has them and leaves blink at 0', async () => {
    const scene = await loadFox();

    applyPetConfig(scene, { ...createDefaultPetConfig('fox'), eyeSize: 'large', earSize: 'large' });

    expect(influencesOf(scene, 'eyeSize_large').length).toBeGreaterThan(2);
    expect(influencesOf(scene, 'eyeSize_large').every((influence) => influence === 1)).toBe(true);
    expect(influencesOf(scene, 'earSize_large').every((influence) => influence === 1)).toBe(true);
    expect(influencesOf(scene, 'blink').every((influence) => influence === 0)).toBe(true);

    applyPetConfig(scene, { ...createDefaultPetConfig('fox'), eyeSize: 'normal', earSize: 'small' });

    expect(influencesOf(scene, 'eyeSize_large').every((influence) => influence === 0)).toBe(true);
    expect(influencesOf(scene, 'earSize_large').every((influence) => influence === 0)).toBe(true);
  });

  it('tints only mat_body and mat_eye and keeps every fixed region color', async () => {
    const scene = await loadFox();
    const materials = materialsByName(scene);
    const fixedBefore = FIXED_MATERIALS.map((name) => hexOf((materials.get(name) as MeshStandardMaterial).color));
    const materialCount = materials.size;

    applyPetConfig(scene, { ...createDefaultPetConfig('fox'), bodyColor: '#54A0FF', eyeColor: '#A55EEA' });

    const after = materialsByName(scene);
    expect(hexOf((after.get('mat_body') as MeshStandardMaterial).color)).toBe('#54A0FF');
    expect(hexOf((after.get('mat_eye') as MeshStandardMaterial).color)).toBe('#A55EEA');
    expect(FIXED_MATERIALS.map((name) => hexOf((after.get(name) as MeshStandardMaterial).color))).toEqual(fixedBefore);
    expect(after.size).toBe(materialCount);
    FIXED_MATERIALS.forEach((name) => expect(after.get(name)).toBe(materials.get(name)));
  });
});
