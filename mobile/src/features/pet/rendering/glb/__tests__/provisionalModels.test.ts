/**
 * @jest-environment node
 */
import fs from 'fs';
import path from 'path';
import { Box3, LoadingManager, Texture, Vector3 } from 'three';
import type { Mesh, Object3D, SkinnedMesh } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

import { applyPetConfig } from '../applyPetConfig';
import { RIG_BONE_NAMES } from '../../../domain/petModelContract';
import { createDefaultPetConfig } from '../../../domain/petConfig';
import { extractPetRoot } from '../extractPetRoot';
import { validatePetModel } from '../validatePetModel';

const MODELS_DIR = path.resolve(__dirname, '../../../../../../assets/models/pets/provisional');
const FILES = ['pet_provisional_fox.glb', 'pet_provisional_wolf.glb'];
const TOY_FILES = FILES;

type GlbDocument = {
  extensionsUsed?: string[];
  images?: { mimeType: string; bufferView: number }[];
  materials: { name: string; pbrMetallicRoughness: { baseColorTexture?: unknown } }[];
  meshes: { primitives: { material: number; attributes: Record<string, number>; indices?: number }[] }[];
  accessors?: { count: number }[];
  skins?: { joints: number[] }[];
};

function readGlb(fileName: string): { buffer: ArrayBuffer; document: GlbDocument } {
  const file = fs.readFileSync(path.join(MODELS_DIR, fileName));
  const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
  const jsonLength = file.readUInt32LE(12);
  const document = JSON.parse(file.subarray(20, 20 + jsonLength).toString('utf8')) as GlbDocument;
  return { buffer, document };
}

/**
 * Node has no image decoding, so textures are replaced by empty ones. Decoding embedded PNGs on a
 * device is a separate proof (tasks 3.6 and 3.7); this test checks the model structure only.
 */
function createManagerWithStubTextures(): LoadingManager {
  const manager = new LoadingManager();
  manager.addHandler(/.*/, {
    load: (_url: string, onLoad: (texture: Texture) => void) => onLoad(new Texture()),
  } as never);
  return manager;
}

function parse(buffer: ArrayBuffer): Promise<Object3D> {
  (globalThis as { self?: unknown }).self = globalThis;
  return new Promise((resolve, reject) => {
    new GLTFLoader(createManagerWithStubTextures()).parse(
      buffer,
      '',
      (gltf) => resolve(extractPetRoot(gltf.scene)),
      reject,
    );
  });
}

/**
 * A node whose mesh uses several materials is loaded as a Group with one Mesh per material (the
 * zones of the same surface). This returns the meshes of a node, or the node itself if it is one.
 */
function meshesOf(scene: Object3D, name: string): Mesh[] {
  const node = scene.getObjectByName(name);
  const found: Mesh[] = [];
  node?.traverse((child) => {
    if ((child as Mesh).isMesh === true) {
      found.push(child as Mesh);
    }
  });
  return found;
}

describe.each(FILES)('provisional model %s', (fileName) => {
  it('is a binary glTF 2.0 file', () => {
    const { buffer } = readGlb(fileName);
    const view = new DataView(buffer);
    expect(view.getUint32(0, true)).toBe(0x46546c67); // "glTF"
    expect(view.getUint32(4, true)).toBe(2);
    expect(view.getUint32(8, true)).toBe(buffer.byteLength);
  });

  it('embeds a PNG texture on mat_body only and uses no unsupported extension', () => {
    const { document } = readGlb(fileName);
    expect(document.extensionsUsed ?? []).toEqual([]);
    expect(document.images?.map((image) => image.mimeType)).toEqual(['image/png']);
    const textured = document.materials.filter(
      (material) => material.pbrMetallicRoughness.baseColorTexture !== undefined,
    );
    expect(textured.map((material) => material.name)).toEqual(['mat_body']);
  });

  it('gives every mesh that uses the textured material UV coordinates', () => {
    const { document } = readGlb(fileName);
    const bodyIndex = document.materials.findIndex((material) => material.name === 'mat_body');
    const texturedPrimitives = document.meshes
      .flatMap((mesh) => mesh.primitives)
      .filter((primitive) => primitive.material === bodyIndex);
    expect(texturedPrimitives.length).toBeGreaterThan(0);
    texturedPrimitives.forEach((primitive) =>
      expect(primitive.attributes).toHaveProperty('TEXCOORD_0'),
    );
    const texture = document.materials[bodyIndex].pbrMetallicRoughness.baseColorTexture as {
      texCoord?: number;
    };
    expect(texture.texCoord ?? 0).toBeGreaterThanOrEqual(0);
  });

  it('conforms to the asset contract when parsed by GLTFLoader', async () => {
    const { buffer } = readGlb(fileName);
    const scene = await parse(buffer);

    const { issues, supportedOptions } = validatePetModel(scene, { isFinal: false });

    expect(issues).toEqual([]);
    expect(supportedOptions).toEqual({
      eyeSize: ['normal', 'large'],
      earSize: ['small', 'large'],
    });
  });

  it('accepts a PetConfig through the named materials and morph targets', async () => {
    const scene = await parse(readGlb(fileName).buffer);
    expect(() => applyPetConfig(scene, createDefaultPetConfig('fox'))).not.toThrow();
  });
});

describe.each(TOY_FILES)('stylized provisional model %s', (fileName) => {
  const ROUNDED_NODES = ['Body', 'Head', 'Ear_L', 'Ear_R', 'Arm_L', 'Arm_R', 'Leg_L', 'Leg_R', 'Tail'];
  const REGION_MATERIALS = [
    'mat_body',
    'mat_eye',
    'mat_muzzle',
    'mat_chest',
    'mat_tail_tip',
    'mat_nose',
    'mat_inner_ear',
    'mat_paws',
  ];
  const MAX_TRIANGLES = 25000;

  function triangleCount(document: GlbDocument): number {
    return document.meshes
      .flatMap((mesh) => mesh.primitives)
      .reduce((total, primitive) => total + (document.accessors?.[primitive.indices ?? 0]?.count ?? 0) / 3, 0);
  }

  it('is rounded: every body part has far more vertices than a box', async () => {
    const scene = await parse(readGlb(fileName).buffer);

    ROUNDED_NODES.forEach((name) => {
      expect(scene.getObjectByName(name)).toBeDefined();
      const vertices = meshesOf(scene, name).reduce((total, mesh) => total + mesh.geometry.attributes.position.count, 0);
      expect(vertices).toBeGreaterThanOrEqual(100);
    });
  });

  it('has one material per region', () => {
    const { document } = readGlb(fileName);
    const names = document.materials.map((material) => material.name);
    expect(names).toEqual(expect.arrayContaining(REGION_MATERIALS));
    expect(new Set(names).size).toBe(names.length);
  });

  it('stays within the triangle budget', () => {
    const { document } = readGlb(fileName);
    expect(triangleCount(document)).toBeLessThanOrEqual(MAX_TRIANGLES);
  });

  it('keeps the eye and ear morph targets on the eyes and ears', async () => {
    const scene = await parse(readGlb(fileName).buffer);
    ['Eye_L', 'Eye_R'].forEach((name) =>
      expect((scene.getObjectByName(name) as Mesh).morphTargetDictionary).toHaveProperty('eyeSize_large'),
    );
    ['Ear_L', 'Ear_R'].forEach((name) =>
      expect(meshesOf(scene, name).some((mesh) => mesh.morphTargetDictionary?.earSize_large !== undefined)).toBe(true),
    );
  });
});

describe.each(TOY_FILES)('toy-style model from the approved design %s', (fileName) => {
  it('has a neck and the accessory slots', async () => {
    const scene = await parse(readGlb(fileName).buffer);

    ['Neck', 'Slot_Head', 'Slot_Neck', 'Slot_Back'].forEach((name) =>
      expect(scene.getObjectByName(name)).toBeDefined(),
    );
  });

  it('leaves a visible neck: the head is not sunk into the torso (at most 0.1 overlap)', async () => {
    const scene = await parse(readGlb(fileName).buffer);
    const bottomOf = (name: string): number =>
      new Box3().setFromObject(scene.getObjectByName(name) as Object3D).min.y;
    const topOf = (name: string): number =>
      new Box3().setFromObject(scene.getObjectByName(name) as Object3D).max.y;

    // The torso narrows towards the top, so a small overlap of the bounding boxes still shows a neck.
    expect(bottomOf('Head')).toBeGreaterThanOrEqual(topOf('Body') - 0.1);
  });

  it('applies the eye morph to pupils and highlights and the ear morph to inner ears', async () => {
    const scene = await parse(readGlb(fileName).buffer);
    const dictionaryOf = (name: string): Record<string, number> | undefined =>
      (scene.getObjectByName(name) as Mesh).morphTargetDictionary;

    ['Pupil_L', 'Pupil_R', 'EyeShine_L', 'EyeShine_R'].forEach((name) =>
      expect(dictionaryOf(name)).toHaveProperty('eyeSize_large'),
    );
    ['Ear_L', 'Ear_R'].forEach((name) =>
      expect(meshesOf(scene, name).some((mesh) => mesh.morphTargetDictionary?.earSize_large !== undefined)).toBe(true),
    );
  });
});

describe.each(FILES)('default morph state of %s', (fileName) => {
  it('starts with every morph influence at 0 (normal eyes, small ears)', async () => {
    const scene = await parse(readGlb(fileName).buffer);
    const influences: number[] = [];
    scene.traverse((node) => {
      const mesh = node as Mesh;
      if (mesh.morphTargetInfluences !== undefined) {
        influences.push(...mesh.morphTargetInfluences);
      }
    });

    expect(influences.length).toBeGreaterThan(0);
    expect(influences.every((value) => value === 0)).toBe(true);
  });
});

describe.each(TOY_FILES)('provisional rig %s', (fileName) => {
  const MAX_BONES = 70;

  function skinnedMeshes(scene: Object3D): SkinnedMesh[] {
    const found: SkinnedMesh[] = [];
    scene.traverse((node) => {
      if ((node as SkinnedMesh).isSkinnedMesh === true) {
        found.push(node as SkinnedMesh);
      }
    });
    return found;
  }

  it('has an Armature node and a single skin with at most 70 bones', async () => {
    const { buffer, document } = readGlb(fileName);
    const scene = await parse(buffer);

    expect(scene.getObjectByName('Armature')).toBeDefined();
    expect(document.skins).toHaveLength(1);
    expect(document.skins?.[0].joints.length).toBeLessThanOrEqual(MAX_BONES);
  });

  it('contains every shared rig bone name', async () => {
    const scene = await parse(readGlb(fileName).buffer);

    RIG_BONE_NAMES.forEach((name) => expect(scene.getObjectByName(name)).toBeDefined());
  });

  it('binds every body part to the skeleton with normalized weights', async () => {
    const scene = await parse(readGlb(fileName).buffer);
    const meshes = skinnedMeshes(scene);

    expect(meshes.length).toBeGreaterThanOrEqual(15);
    meshes.forEach((mesh) => {
      expect(mesh.skeleton.bones.length).toBeGreaterThan(0);
      const weights = mesh.geometry.attributes.skinWeight;
      for (let vertex = 0; vertex < weights.count; vertex += 1) {
        const sum = weights.getX(vertex) + weights.getY(vertex) + weights.getZ(vertex) + weights.getW(vertex);
        expect(Math.abs(sum - 1)).toBeLessThan(0.001);
      }
    });
  });

  it('still conforms to the asset contract', async () => {
    const scene = await parse(readGlb(fileName).buffer);

    const { issues } = validatePetModel(scene, { isFinal: true });

    expect(issues).toEqual([]);
  });
});

describe.each(TOY_FILES)('seamless skin %s', (fileName) => {
  const NEIGHBOURS: readonly (readonly [string, string])[] = [
    ['Head', 'Neck'],
    ['Neck', 'Body'],
    ['Arm_L', 'Body'],
    ['Arm_R', 'Body'],
    ['Leg_L', 'Body'],
    ['Leg_R', 'Body'],
    ['Tail', 'Body'],
    ['Ear_L', 'Head'],
    ['Ear_R', 'Head'],
  ];
  const MIN_SHARED_VERTICES = 20;
  // The arms hang beside the torso and only touch it at the shoulder, so their contact is smaller.
  const MIN_SHARED_VERTICES_ARM = 8;
  const MIN_AGREEING_NORMALS = 0.95;
  const MAX_NORMAL_ANGLE_DEGREES = 12;

  function normalsByPosition(scene: Object3D, name: string): Map<string, Vector3> {
    const byPosition = new Map<string, Vector3>();
    meshesOf(scene, name).forEach((mesh) => {
      const positions = mesh.geometry.attributes.position;
      const normals = mesh.geometry.attributes.normal;
      for (let index = 0; index < positions.count; index += 1) {
        const key = [positions.getX(index), positions.getY(index), positions.getZ(index)]
          .map((value) => Math.round(value * 1000))
          .join(',');
        if (!byPosition.has(key)) {
          byPosition.set(key, new Vector3(normals.getX(index), normals.getY(index), normals.getZ(index)).normalize());
        }
      }
    });
    return byPosition;
  }

  it.each(NEIGHBOURS)('%s and %s share their boundary vertices', async (first, second) => {
    const scene = await parse(readGlb(fileName).buffer);
    const firstPositions = normalsByPosition(scene, first);
    const secondPositions = normalsByPosition(scene, second);

    const shared = [...firstPositions.keys()].filter((key) => secondPositions.has(key));

    const minimum = first.startsWith('Arm_') ? MIN_SHARED_VERTICES_ARM : MIN_SHARED_VERTICES;
    expect(shared.length).toBeGreaterThanOrEqual(minimum);
  });

  it.each(NEIGHBOURS)('%s and %s have continuous shading across the cut', async (first, second) => {
    const scene = await parse(readGlb(fileName).buffer);
    const firstNormals = normalsByPosition(scene, first);
    const secondNormals = normalsByPosition(scene, second);
    const shared = [...firstNormals.keys()].filter((key) => secondNormals.has(key));
    const maxAngle = (MAX_NORMAL_ANGLE_DEGREES * Math.PI) / 180;

    const agreeing = shared.filter((key) => {
      const angle = (firstNormals.get(key) as Vector3).angleTo(secondNormals.get(key) as Vector3);
      return angle < maxAngle;
    });

    expect(shared.length).toBeGreaterThan(0);
    expect(agreeing.length / shared.length).toBeGreaterThanOrEqual(MIN_AGREEING_NORMALS);
  });
});

describe('provisional models', () => {
  it('differ in silhouette (the wolf has a longer head with its muzzle and a taller body than the fox)', async () => {
    const [fox, wolf] = await Promise.all(FILES.map((file) => parse(readGlb(file).buffer)));
    const sizeOf = (scene: Object3D, nodeName: string): { y: number; z: number } => {
      const size = new Box3().setFromObject(scene.getObjectByName(nodeName) as Object3D).getSize(new Vector3());
      return { y: size.y, z: size.z };
    };
    expect(sizeOf(wolf, 'Head').z).toBeGreaterThan(sizeOf(fox, 'Head').z);
    expect(sizeOf(wolf, 'Body').y).toBeGreaterThan(sizeOf(fox, 'Body').y);
  });
});
