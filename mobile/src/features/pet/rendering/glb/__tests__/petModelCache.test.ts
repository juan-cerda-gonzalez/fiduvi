import { AnimationClip, Mesh, MeshStandardMaterial } from 'three';
import type { Object3D } from 'three';

import { createPetModelCache } from '../petModelCache';
import { createPetFixture } from '../testing/petModelFixture';

function firstMaterial(root: Object3D, name: string): MeshStandardMaterial {
  let found: MeshStandardMaterial | undefined;
  root.traverse((node) => {
    if (node instanceof Mesh && (node.material as MeshStandardMaterial).name === name) {
      found = node.material as MeshStandardMaterial;
    }
  });
  if (found === undefined) {
    throw new Error(`Material ${name} not found`);
  }
  return found;
}

function geometryOf(root: Object3D, nodeName: string): Mesh['geometry'] {
  return (root.getObjectByName(nodeName) as Mesh).geometry;
}

const flush = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

describe('petModelCache', () => {
  it('loads a model once for several instances', async () => {
    const load = jest.fn(() => Promise.resolve(createPetFixture()));
    const cache = createPetModelCache<string>(load);

    await Promise.all([cache.acquire('fox'), cache.acquire('fox')]);

    expect(load).toHaveBeenCalledTimes(1);
    expect(cache.size()).toBe(1);
  });

  it('shares geometries and clones materials between instances', async () => {
    const cache = createPetModelCache<string>(() => Promise.resolve(createPetFixture()));
    const first = await cache.acquire('fox');
    const second = await cache.acquire('fox');

    expect(geometryOf(first.scene, 'Body')).toBe(geometryOf(second.scene, 'Body'));
    expect(firstMaterial(first.scene, 'mat_body')).not.toBe(firstMaterial(second.scene, 'mat_body'));
  });

  it('keeps the animation clips of the source and shares them between instances', async () => {
    const source = createPetFixture();
    const displayPose = new AnimationClip('Pose_Display', 0, []);
    source.animations = [displayPose];
    const cache = createPetModelCache<string>(() => Promise.resolve(source));
    const first = await cache.acquire('fox');
    const second = await cache.acquire('fox');

    expect(first.scene.animations).toEqual([displayPose]);
    expect(second.scene.animations[0]).toBe(displayPose);
  });

  it('keeps meshes that shared a material sharing one cloned material', async () => {
    const cache = createPetModelCache<string>(() => Promise.resolve(createPetFixture()));
    const instance = await cache.acquire('fox');

    const bodyMaterial = (instance.scene.getObjectByName('Body') as Mesh).material;
    const headMaterial = (instance.scene.getObjectByName('Head') as Mesh).material;
    expect(bodyMaterial).toBe(headMaterial);
  });

  it('does not leak a color between instances', async () => {
    const cache = createPetModelCache<string>(() => Promise.resolve(createPetFixture()));
    const first = await cache.acquire('fox');
    const second = await cache.acquire('fox');
    const before = firstMaterial(second.scene, 'mat_body').color.getHexString();

    firstMaterial(first.scene, 'mat_body').color.set('#A55EEA');

    expect(firstMaterial(second.scene, 'mat_body').color.getHexString()).toBe(before);
  });

  it('disposes the cloned materials when an instance is released', async () => {
    const cache = createPetModelCache<string>(() => Promise.resolve(createPetFixture()));
    const instance = await cache.acquire('fox');
    const disposed = jest.fn();
    firstMaterial(instance.scene, 'mat_body').addEventListener('dispose', disposed);

    instance.release();

    expect(disposed).toHaveBeenCalledTimes(1);
  });

  it('keeps the geometry while another instance uses the asset', async () => {
    const source = createPetFixture();
    const geometryDisposed = jest.fn();
    geometryOf(source, 'Body').addEventListener('dispose', geometryDisposed);
    const cache = createPetModelCache<string>(() => Promise.resolve(source));
    const first = await cache.acquire('fox');
    const second = await cache.acquire('fox');

    first.release();
    await flush();
    expect(geometryDisposed).not.toHaveBeenCalled();

    second.release();
    await flush();
    expect(geometryDisposed).toHaveBeenCalledTimes(1);
    expect(cache.size()).toBe(0);
  });

  it('disposes the source textures with the last instance', async () => {
    const source = createPetFixture({ withBodyTexture: true });
    const texture = firstMaterial(source, 'mat_body').map;
    const textureDisposed = jest.fn();
    texture?.addEventListener('dispose', textureDisposed);
    const cache = createPetModelCache<string>(() => Promise.resolve(source));
    const instance = await cache.acquire('fox');

    instance.release();
    await flush();

    expect(textureDisposed).toHaveBeenCalledTimes(1);
  });

  it('ignores a second release of the same instance', async () => {
    const source = createPetFixture();
    const geometryDisposed = jest.fn();
    geometryOf(source, 'Body').addEventListener('dispose', geometryDisposed);
    const cache = createPetModelCache<string>(() => Promise.resolve(source));
    const first = await cache.acquire('fox');
    const second = await cache.acquire('fox');

    first.release();
    first.release();
    await flush();

    expect(geometryDisposed).not.toHaveBeenCalled();
    second.release();
  });

  it('rejects a failed load and forgets the entry', async () => {
    const load = jest
      .fn<Promise<Object3D>, [string]>()
      .mockRejectedValueOnce(new Error('corrupt'))
      .mockResolvedValue(createPetFixture());
    const cache = createPetModelCache<string>(load);

    await expect(cache.acquire('fox')).rejects.toThrow('corrupt');
    expect(cache.size()).toBe(0);
    await expect(cache.acquire('fox')).resolves.toBeDefined();
    expect(load).toHaveBeenCalledTimes(2);
  });
});
