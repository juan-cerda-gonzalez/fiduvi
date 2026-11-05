import fs from 'fs';
import zlib from 'zlib';
import { LoadingManager, Texture, Vector3 } from 'three';
import type { AnimationClip, BufferAttribute, Material, Mesh, Object3D, SkinnedMesh } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

import { extractPetRoot } from '../extractPetRoot';

/** The parts of the glTF JSON chunk that the model tests read. */
export type GlbDocument = {
  extensionsUsed?: string[];
  images?: { mimeType: string; bufferView: number }[];
  textures?: { source: number }[];
  bufferViews?: { byteOffset?: number; byteLength: number }[];
  materials: {
    name: string;
    alphaMode?: string;
    pbrMetallicRoughness: { baseColorFactor?: number[]; baseColorTexture?: { index: number; texCoord?: number } };
  }[];
  meshes: { primitives: { material: number; attributes: Record<string, number>; indices?: number }[] }[];
  accessors?: { count: number }[];
  skins?: { joints: number[] }[];
  animations?: { name: string; channels: { target: { node: number; path: string } }[] }[];
  nodes?: { name?: string }[];
};

export type GlbFile = {
  readonly buffer: ArrayBuffer;
  readonly document: GlbDocument;
  /** The binary chunk (embedded images and geometry). */
  readonly binary: Buffer;
  readonly byteLength: number;
};

/** Reads a `.glb` file and splits it into its JSON and binary chunks. */
export function readGlb(filePath: string): GlbFile {
  const file = fs.readFileSync(filePath);
  const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
  const jsonLength = file.readUInt32LE(12);
  const document = JSON.parse(file.subarray(20, 20 + jsonLength).toString('utf8')) as GlbDocument;
  const binaryStart = 20 + jsonLength;
  const binary = binaryStart < file.byteLength ? file.subarray(binaryStart + 8) : Buffer.alloc(0);
  return { buffer, document, binary, byteLength: file.byteLength };
}

/**
 * Node has no image decoding, so textures are replaced by empty ones. Decoding embedded PNGs on a
 * device is a separate proof; the model tests check the structure only.
 */
function createManagerWithStubTextures(): LoadingManager {
  const manager = new LoadingManager();
  manager.addHandler(/.*/, {
    load: (_url: string, onLoad: (texture: Texture) => void) => onLoad(new Texture()),
  } as never);
  return manager;
}

/** Parses a GLB like the app loader: returns the `Pet` root with the glTF clips on `animations`. */
export function parseGlb(buffer: ArrayBuffer): Promise<Object3D> {
  (globalThis as { self?: unknown }).self = globalThis;
  return new Promise((resolve, reject) => {
    new GLTFLoader(createManagerWithStubTextures()).parse(
      buffer,
      '',
      (gltf) => {
        const root = extractPetRoot(gltf.scene);
        root.animations = gltf.animations as AnimationClip[];
        resolve(root);
      },
      reject,
    );
  });
}

/**
 * A node whose mesh uses several materials is loaded as a Group with one Mesh per material (the
 * zones of the same surface). This returns the meshes of a node, or the node itself if it is one.
 */
export function meshesOf(scene: Object3D, name: string): Mesh[] {
  const node = scene.getObjectByName(name);
  const found: Mesh[] = [];
  node?.traverse((child) => {
    if ((child as Mesh).isMesh === true) {
      found.push(child as Mesh);
    }
  });
  return found;
}

export function skinnedMeshesOf(scene: Object3D): SkinnedMesh[] {
  const found: SkinnedMesh[] = [];
  scene.traverse((node) => {
    if ((node as SkinnedMesh).isSkinnedMesh === true) {
      found.push(node as SkinnedMesh);
    }
  });
  return found;
}

export function triangleCount(document: GlbDocument): number {
  return document.meshes
    .flatMap((mesh) => mesh.primitives)
    .reduce((total, primitive) => total + (document.accessors?.[primitive.indices ?? 0]?.count ?? 0) / 3, 0);
}

/** Unit normals of a node's meshes keyed by vertex position rounded to 1 mm. */
export function normalsByPosition(scene: Object3D, name: string): Map<string, Vector3> {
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

function positionKey(positions: BufferAttribute, index: number): string {
  return [positions.getX(index), positions.getY(index), positions.getZ(index)]
    .map((value) => Math.round(value * 10000))
    .join(',');
}

function vectorAt(positions: BufferAttribute, index: number): Vector3 {
  return new Vector3(positions.getX(index), positions.getY(index), positions.getZ(index));
}

function triangleCornersOf(mesh: Mesh): number[] {
  const indices = mesh.geometry.index;
  if (indices === null) {
    return Array.from({ length: mesh.geometry.attributes.position.count }, (_value, index) => index);
  }
  return Array.from({ length: indices.count }, (_value, index) => indices.getX(index));
}

/**
 * Turning angle (radians) at each vertex of the borders between material zones. Vertices are matched
 * by position because a border can cross several meshes; a zigzag gives large angles, a curve small ones.
 * Junctions of more than two border edges are skipped.
 */
export function materialBorderTurningAngles(scene: Object3D, nodeNames: readonly string[]): number[] {
  const materialsOfEdge = new Map<string, { ends: [string, string]; materials: string[] }>();
  const pointOf = new Map<string, Vector3>();
  nodeNames.forEach((name) => {
    meshesOf(scene, name).forEach((mesh) => {
      const positions = mesh.geometry.attributes.position as BufferAttribute;
      const materialName = (mesh.material as Material).name;
      const corners = triangleCornersOf(mesh);
      for (let start = 0; start + 2 < corners.length; start += 3) {
        const keys = corners.slice(start, start + 3).map((corner) => {
          const key = positionKey(positions, corner);
          pointOf.set(key, vectorAt(positions, corner));
          return key;
        });
        [[keys[0], keys[1]], [keys[1], keys[2]], [keys[2], keys[0]]].forEach(([first, second]) => {
          const ends: [string, string] = first < second ? [first, second] : [second, first];
          const edgeKey = ends.join('|');
          const edge = materialsOfEdge.get(edgeKey) ?? { ends, materials: [] };
          edge.materials.push(materialName);
          materialsOfEdge.set(edgeKey, edge);
        });
      }
    });
  });

  const borderNeighbours = new Map<string, string[]>();
  materialsOfEdge.forEach(({ ends, materials }) => {
    if (materials.length === 2 && materials[0] !== materials[1]) {
      borderNeighbours.set(ends[0], [...(borderNeighbours.get(ends[0]) ?? []), ends[1]]);
      borderNeighbours.set(ends[1], [...(borderNeighbours.get(ends[1]) ?? []), ends[0]]);
    }
  });

  const angles: number[] = [];
  borderNeighbours.forEach((neighbours, key) => {
    if (neighbours.length === 2) {
      const point = pointOf.get(key) as Vector3;
      const incoming = point.clone().sub(pointOf.get(neighbours[0]) as Vector3);
      const outgoing = (pointOf.get(neighbours[1]) as Vector3).clone().sub(point);
      angles.push(incoming.angleTo(outgoing));
    }
  });
  return angles;
}

/**
 * Mean radius of a node's surface around the straight line `start` -> `end`, in `sliceCount` equal
 * slices along it. Weighted by triangle area, so it does not depend on how decimation spreads the
 * vertices. Lumps and kinks show up as jumps between neighbouring slices.
 */
export function radiusProfileAlong(scene: Object3D, name: string, start: Vector3, end: Vector3, sliceCount: number): number[] {
  const axis = end.clone().sub(start);
  const length = axis.length();
  axis.normalize();
  const totals = new Array<number>(sliceCount).fill(0);
  const areas = new Array<number>(sliceCount).fill(0);
  meshesOf(scene, name).forEach((mesh) => {
    const positions = mesh.geometry.attributes.position as BufferAttribute;
    const corners = triangleCornersOf(mesh);
    for (let first = 0; first + 2 < corners.length; first += 3) {
      const [a, b, c] = corners.slice(first, first + 3).map((corner) => vectorAt(positions, corner));
      const area = b.clone().sub(a).cross(c.clone().sub(a)).length() / 2;
      const offset = a.clone().add(b).add(c).divideScalar(3).sub(start);
      const along = offset.dot(axis);
      const slice = Math.floor((along / length) * sliceCount);
      if (slice >= 0 && slice < sliceCount) {
        totals[slice] += offset.sub(axis.clone().multiplyScalar(along)).length() * area;
        areas[slice] += area;
      }
    }
  });
  return totals.map((total, slice) => total / Math.max(1e-9, areas[slice]));
}

export type DecodedPng = {
  readonly width: number;
  readonly height: number;
  /** Channels per pixel (1 gray, 2 gray + alpha, 3 RGB, 4 RGBA). */
  readonly channels: number;
  readonly pixels: Uint8Array;
};

const CHANNELS_BY_COLOR_TYPE: Readonly<Record<number, number>> = { 0: 1, 2: 3, 4: 2, 6: 4 };

function paeth(left: number, up: number, upLeft: number): number {
  const estimate = left + up - upLeft;
  const toLeft = Math.abs(estimate - left);
  const toUp = Math.abs(estimate - up);
  const toUpLeft = Math.abs(estimate - upLeft);
  if (toLeft <= toUp && toLeft <= toUpLeft) {
    return left;
  }
  return toUp <= toUpLeft ? up : upLeft;
}

/** Decodes a non-interlaced 8-bit PNG (gray, gray + alpha, RGB or RGBA). Enough for the test textures. */
export function decodePng(png: Buffer): DecodedPng {
  let offset = 8;
  let width = 0;
  let height = 0;
  let channels = 0;
  const compressed: Buffer[] = [];
  while (offset < png.length) {
    const length = png.readUInt32BE(offset);
    const type = png.toString('latin1', offset + 4, offset + 8);
    const data = png.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      const bitDepth = data[8];
      channels = CHANNELS_BY_COLOR_TYPE[data[9]] ?? 0;
      if (bitDepth !== 8 || channels === 0 || data[12] !== 0) {
        throw new Error(`Unsupported PNG: bit depth ${bitDepth}, color type ${data[9]}, interlace ${data[12]}`);
      }
    } else if (type === 'IDAT') {
      compressed.push(data);
    }
    offset += 12 + length;
  }
  const raw = zlib.inflateSync(Buffer.concat(compressed));
  const stride = width * channels;
  const pixels = new Uint8Array(stride * height);
  for (let row = 0; row < height; row += 1) {
    const filter = raw[row * (stride + 1)];
    for (let column = 0; column < stride; column += 1) {
      const value = raw[row * (stride + 1) + 1 + column];
      const left = column >= channels ? pixels[row * stride + column - channels] : 0;
      const up = row > 0 ? pixels[(row - 1) * stride + column] : 0;
      const upLeft = row > 0 && column >= channels ? pixels[(row - 1) * stride + column - channels] : 0;
      const predictor = [0, left, up, (left + up) >> 1, paeth(left, up, upLeft)][filter] ?? 0;
      pixels[row * stride + column] = (value + predictor) & 0xff;
    }
  }
  return { width, height, channels, pixels };
}

/** Bytes of an embedded image of a GLB file. */
export function embeddedImage(file: GlbFile, imageIndex: number): Buffer {
  const image = file.document.images?.[imageIndex];
  const view = image === undefined ? undefined : file.document.bufferViews?.[image.bufferView];
  if (view === undefined) {
    throw new Error(`Image ${imageIndex} has no buffer view`);
  }
  const start = view.byteOffset ?? 0;
  return file.binary.subarray(start, start + view.byteLength);
}

/** Mean relative luminance (0-1) of the color channels of a decoded PNG. */
export function meanLuminance(png: DecodedPng): number {
  const pixelCount = png.width * png.height;
  let total = 0;
  for (let pixel = 0; pixel < pixelCount; pixel += 1) {
    const base = pixel * png.channels;
    if (png.channels >= 3) {
      total += 0.2126 * png.pixels[base] + 0.7152 * png.pixels[base + 1] + 0.0722 * png.pixels[base + 2];
    } else {
      total += png.pixels[base];
    }
  }
  return total / pixelCount / 255;
}

/** Converts a glTF linear color factor channel to an sRGB byte. */
export function linearToSrgbByte(linear: number): number {
  const srgb = linear <= 0.0031308 ? linear * 12.92 : 1.055 * Math.pow(linear, 1 / 2.4) - 0.055;
  return Math.round(Math.min(1, Math.max(0, srgb)) * 255);
}
