import { Box3, Mesh } from 'three';
import type { Material, Object3D } from 'three';

import {
  ALLOWED_GLTF_EXTENSIONS,
  MODEL_ORIGIN_TOLERANCE,
  PET_MODEL_MORPH_TARGETS,
  PET_MODEL_NODE_NAMES,
  REQUIRED_MATERIAL_IDS,
  REQUIRED_NODE_NAMES,
} from '../../domain/petModelContract';
import { EAR_SIZES, EYE_SIZES } from '../../domain/petSpecies';
import type { EarSize, EyeSize } from '../../domain/petSpecies';

export type PetModelIssueCode =
  | 'missing-model'
  | 'missing-root'
  | 'missing-material'
  | 'duplicate-material'
  | 'missing-node'
  | 'missing-armature'
  | 'bad-origin'
  | 'bad-scale'
  | 'unsupported-extension';

export type PetModelIssue = {
  readonly code: PetModelIssueCode;
  readonly message: string;
};

export type ModelSupportedOptions = {
  readonly eyeSize: readonly EyeSize[];
  readonly earSize: readonly EarSize[];
};

export type PetModelValidationResult = {
  readonly issues: readonly PetModelIssue[];
  /** Options that the model can really represent, detected from its morph targets. */
  readonly supportedOptions: ModelSupportedOptions;
};

export type PetModelValidationOptions = {
  /** Final models must contain an armature; provisional models may omit it. */
  readonly isFinal?: boolean;
  /** `extensionsUsed` of the parsed glTF, when known. */
  readonly extensionsUsed?: readonly string[];
};

const DEFAULT_ONLY: ModelSupportedOptions = { eyeSize: ['normal'], earSize: ['small'] };

function listMeshes(root: Object3D): Mesh[] {
  const meshes: Mesh[] = [];
  root.traverse((node) => {
    if (node instanceof Mesh) {
      meshes.push(node);
    }
  });
  return meshes;
}

function listMaterials(mesh: Mesh): Material[] {
  return Array.isArray(mesh.material) ? mesh.material : [mesh.material];
}

function hasMorphTarget(root: Object3D, nodeNames: readonly string[], target: string): boolean {
  return nodeNames.every((nodeName) => {
    const node = root.getObjectByName(nodeName);
    if (node === undefined) {
      return false;
    }
    return listMeshes(node).some(
      (mesh) => mesh.morphTargetDictionary !== undefined && target in mesh.morphTargetDictionary,
    );
  });
}

function detectSupportedOptions(root: Object3D): ModelSupportedOptions {
  const eyesResize = hasMorphTarget(
    root,
    [PET_MODEL_NODE_NAMES.eyeLeft, PET_MODEL_NODE_NAMES.eyeRight],
    PET_MODEL_MORPH_TARGETS.eyeSizeLarge,
  );
  const earsResize = hasMorphTarget(
    root,
    [PET_MODEL_NODE_NAMES.earLeft, PET_MODEL_NODE_NAMES.earRight],
    PET_MODEL_MORPH_TARGETS.earSizeLarge,
  );
  return {
    eyeSize: eyesResize ? EYE_SIZES : DEFAULT_ONLY.eyeSize,
    earSize: earsResize ? EAR_SIZES : DEFAULT_ONLY.earSize,
  };
}

function checkMaterials(root: Object3D): PetModelIssue[] {
  const materialsByName = new Map<string, Set<Material>>();
  listMeshes(root).forEach((mesh) =>
    listMaterials(mesh).forEach((material) => {
      const group = materialsByName.get(material.name) ?? new Set<Material>();
      group.add(material);
      materialsByName.set(material.name, group);
    }),
  );

  const issues: PetModelIssue[] = [];
  REQUIRED_MATERIAL_IDS.forEach((id) => {
    if (!materialsByName.has(id)) {
      issues.push({ code: 'missing-material', message: `Required material "${id}" is missing` });
    }
  });
  materialsByName.forEach((group, name) => {
    if (name !== '' && group.size > 1) {
      issues.push({ code: 'duplicate-material', message: `Material name "${name}" is not unique` });
    }
  });
  return issues;
}

function checkNodes(root: Object3D, isFinal: boolean): PetModelIssue[] {
  const issues: PetModelIssue[] = [];
  if (root.name !== PET_MODEL_NODE_NAMES.root) {
    issues.push({
      code: 'missing-root',
      message: `Root node must be named "${PET_MODEL_NODE_NAMES.root}"`,
    });
  }
  REQUIRED_NODE_NAMES.forEach((name) => {
    if (root.getObjectByName(name) === undefined) {
      issues.push({ code: 'missing-node', message: `Required node "${name}" is missing` });
    }
  });
  if (isFinal && root.getObjectByName(PET_MODEL_NODE_NAMES.armature) === undefined) {
    issues.push({
      code: 'missing-armature',
      message: `Final models require an "${PET_MODEL_NODE_NAMES.armature}" node`,
    });
  }
  return issues;
}

function checkTransform(root: Object3D): PetModelIssue[] {
  const issues: PetModelIssue[] = [];
  const isUnitScale = [root.scale.x, root.scale.y, root.scale.z].every(
    (value) => Math.abs(value - 1) < 1e-6,
  );
  if (!isUnitScale) {
    issues.push({ code: 'bad-scale', message: 'Root scale must be 1 (apply transforms)' });
  }
  const bounds = new Box3().setFromObject(root);
  if (!bounds.isEmpty() && Math.abs(bounds.min.y) > MODEL_ORIGIN_TOLERANCE) {
    issues.push({
      code: 'bad-origin',
      message: 'The lowest vertex must be at y = 0 (origin at the feet)',
    });
  }
  return issues;
}

function checkExtensions(extensionsUsed: readonly string[]): PetModelIssue[] {
  return extensionsUsed
    .filter((extension) => !ALLOWED_GLTF_EXTENSIONS.includes(extension))
    .map((extension) => ({
      code: 'unsupported-extension' as const,
      message: `glTF extension "${extension}" is not supported`,
    }));
}

/** Checks a parsed model against the asset contract. Never throws; returns issues instead. */
export function validatePetModel(
  root: Object3D | null | undefined,
  options: PetModelValidationOptions,
): PetModelValidationResult {
  if (root === null || root === undefined) {
    return {
      issues: [{ code: 'missing-model', message: 'The model scene is missing' }],
      supportedOptions: DEFAULT_ONLY,
    };
  }
  try {
    return {
      issues: [
        ...checkNodes(root, options.isFinal === true),
        ...checkMaterials(root),
        ...checkTransform(root),
        ...checkExtensions(options.extensionsUsed ?? []),
      ],
      supportedOptions: detectSupportedOptions(root),
    };
  } catch (error) {
    return {
      issues: [
        {
          code: 'missing-model',
          message: `The model could not be inspected: ${error instanceof Error ? error.message : 'unknown error'}`,
        },
      ],
      supportedOptions: DEFAULT_ONLY,
    };
  }
}
