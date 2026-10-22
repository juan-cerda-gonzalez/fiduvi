import { Mesh } from 'three';
import type { Material, Object3D, Texture } from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

export type ModelLoader<Key> = (key: Key) => Promise<Object3D>;

/** A private copy of a cached model. Releasing it disposes the materials it owns. */
export type PetModelInstance = {
  readonly scene: Object3D;
  release: () => void;
};

export type PetModelCache<Key> = {
  /** Loads the model once per key and returns an independent instance of it. */
  acquire: (key: Key) => Promise<PetModelInstance>;
  /** Number of source models currently kept in memory. */
  size: () => number;
};

type Entry = {
  readonly source: Promise<Object3D>;
  references: number;
};

function listMaterials(mesh: Mesh): Material[] {
  return Array.isArray(mesh.material) ? mesh.material : [mesh.material];
}

function forEachMesh(root: Object3D, visit: (mesh: Mesh) => void): void {
  root.traverse((node) => {
    if (node instanceof Mesh) {
      visit(node);
    }
  });
}

function listTextures(material: Material): Texture[] {
  return Object.values(material).filter(
    (value): value is Texture => (value as Texture | null)?.isTexture === true,
  );
}

/** Disposes everything the source model owns: geometries, materials and their textures. */
function disposeSource(source: Object3D): void {
  const geometries = new Set<Mesh['geometry']>();
  const materials = new Set<Material>();
  forEachMesh(source, (mesh) => {
    geometries.add(mesh.geometry);
    listMaterials(mesh).forEach((material) => materials.add(material));
  });
  const textures = new Set<Texture>();
  materials.forEach((material) => listTextures(material).forEach((texture) => textures.add(texture)));

  geometries.forEach((geometry) => geometry.dispose());
  textures.forEach((texture) => texture.dispose());
  materials.forEach((material) => material.dispose());
}

/** Clones the scene and gives each mesh its own materials; geometries and textures stay shared. */
function createInstance(source: Object3D, onRelease: () => void): PetModelInstance {
  const scene = cloneSkinned(source);
  // Meshes that shared a material keep sharing one clone, so the material count is unchanged.
  const clonedBySource = new Map<Material, Material>();
  const cloneOnce = (material: Material): Material => {
    const existing = clonedBySource.get(material);
    if (existing !== undefined) {
      return existing;
    }
    const copy = material.clone();
    clonedBySource.set(material, copy);
    return copy;
  };
  forEachMesh(scene, (mesh) => {
    const cloned = listMaterials(mesh).map(cloneOnce);
    mesh.material = Array.isArray(mesh.material) ? cloned : cloned[0];
  });
  const ownedMaterials = Array.from(clonedBySource.values());

  let isReleased = false;
  return {
    scene,
    release: () => {
      if (isReleased) {
        return;
      }
      isReleased = true;
      ownedMaterials.forEach((material) => material.dispose());
      onRelease();
    },
  };
}

/**
 * Parses each model once and shares its geometries and textures between instances. The source
 * is disposed when the last instance is released, so a species that is no longer shown frees
 * its graphics memory.
 */
export function createPetModelCache<Key>(load: ModelLoader<Key>): PetModelCache<Key> {
  const entries = new Map<Key, Entry>();

  const releaseReference = (key: Key, entry: Entry): void => {
    entry.references -= 1;
    if (entry.references > 0) {
      return;
    }
    if (entries.get(key) === entry) {
      entries.delete(key);
    }
    entry.source.then(disposeSource, () => undefined);
  };

  return {
    acquire: async (key) => {
      let entry = entries.get(key);
      if (entry === undefined) {
        entry = { source: load(key), references: 0 };
        entries.set(key, entry);
      }
      const current = entry;
      current.references += 1;
      try {
        const source = await current.source;
        return createInstance(source, () => releaseReference(key, current));
      } catch (error) {
        releaseReference(key, current);
        throw error;
      }
    },
    size: () => entries.size,
  };
}
