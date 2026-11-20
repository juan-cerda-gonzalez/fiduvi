// Side effect: `@react-three/fiber/native` patches `Blob`, `TextureLoader` and `FileLoader` for
// React Native. Embedded GLB textures and the `three-file-loader` read strategy depend on it.
import '@react-three/fiber/native';

import { Asset } from 'expo-asset';
import { TextureLoader } from 'three';
import type { Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

import { DEFAULT_FILE_READERS } from './defaultFileReaders';
import { extractPetRoot } from './extractPetRoot';
import { ensureThreeRuntimeGlobals } from './hermesGlobals';
import { loadPetModelWithReport } from './loadPetModelWithReport';
import { instrumentTextureLoader } from './textureErrorRecorder';
import type { LoadDependencies, PetModelLoadReport, PetModelLoadResult } from './loadPetModelWithReport';
import { readLocalFile } from './readLocalFile';

// `GLTFLoader` reads `navigator.userAgent` and `FileLoader` uses `ProgressEvent`; Hermes has neither.
ensureThreeRuntimeGlobals(globalThis);
const textureErrorRecorder = instrumentTextureLoader(TextureLoader.prototype);

/** Key of `Object3D.userData` where the loader stores the `extensionsUsed` of the parsed glTF. */
export const GLTF_EXTENSIONS_KEY = 'gltfExtensionsUsed';

/** Embedded textures are decoded during the parse; a stuck decode is reported after this time. */
const PARSE_TIMEOUT_MS = 20000;

function parseGlb(buffer: ArrayBuffer): Promise<Object3D> {
  return new Promise((resolve, reject) => {
    new GLTFLoader().parse(
      buffer,
      '',
      (gltf) => {
        const extensionsUsed = (gltf.parser.json as { extensionsUsed?: string[] }).extensionsUsed;
        const root = extractPetRoot(gltf.scene);
        root.userData[GLTF_EXTENSIONS_KEY] = extensionsUsed ?? [];
        // Clones keep `animations` (Object3D.copy), so every cached instance shares the clips.
        root.animations = gltf.animations;
        resolve(root);
      },
      (error) => reject(error instanceof Error ? error : new Error(String(error))),
    );
  });
}

const dependencies: LoadDependencies = {
  resolveAsset: async (assetModule) => {
    const asset = await Asset.fromModule(assetModule).downloadAsync();
    return { uri: asset.uri, localUri: asset.localUri };
  },
  readFile: (uri) => readLocalFile(uri, DEFAULT_FILE_READERS),
  parse: parseGlb,
  parseTimeoutMs: PARSE_TIMEOUT_MS,
  drainTextureErrors: () => {
    const errors = textureErrorRecorder.drain();
    if (__DEV__ && errors.length > 0) {
      // GLTFLoader hides the cause and logs only the (huge) data URI, so print the real error.
      console.warn(`Pet GLB texture decode failed (${errors.length}): ${errors.join(' | ')}`);
    }
    return errors;
  },
  now: Date.now,
};

const lastReports = new Map<number, PetModelLoadReport>();

/** The report of the most recent load of an asset, for the diagnostics screen. */
export function getLastLoadReport(assetModule: number): PetModelLoadReport | undefined {
  return lastReports.get(assetModule);
}

/** Loads a bundled GLB and returns the result with its report; never throws. */
export async function loadPetModelDetailed(assetModule: number): Promise<PetModelLoadResult> {
  const result = await loadPetModelWithReport(assetModule, dependencies);
  lastReports.set(assetModule, result.report);
  return result;
}

/**
 * Loads a bundled GLB. The asset module id comes from `require('./model.glb')`. The error message
 * names the failing step and the real cause.
 */
export async function loadPetModel(assetModule: number): Promise<Object3D> {
  const { root, error } = await loadPetModelDetailed(assetModule);
  if (error !== undefined || root === undefined) {
    throw error ?? new Error('The model could not be loaded');
  }
  return root;
}
