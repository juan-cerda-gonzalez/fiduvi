import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';
import { Quaternion } from 'three';

import { createPetModelCache } from '../petModelCache';
import type { PetModelCache } from '../petModelCache';
import { DISPLAY_POSE_ARM_ROTATION, createPetFixture } from '../testing/petModelFixture';
import { usePetGltf } from '../usePetGltf';
import type { PetGltfState } from '../usePetGltf';

type Deferred<Value> = {
  promise: Promise<Value>;
  resolve: (value: Value) => void;
  reject: (error: Error) => void;
};

function defer<Value>(): Deferred<Value> {
  let resolve!: (value: Value) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<Value>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function Probe({
  asset,
  cache,
  onState,
  isFinal = false,
  applyDisplayPose,
}: {
  asset: number;
  cache: PetModelCache<number>;
  onState: (state: PetGltfState) => void;
  isFinal?: boolean;
  applyDisplayPose?: boolean;
}): null {
  onState(usePetGltf({ asset, isFinal }, cache, { applyDisplayPose }));
  return null;
}

function upperArmRotationOf(state: PetGltfState): Quaternion {
  if (state.status !== 'ready') {
    throw new Error(`Expected a ready state, got ${state.status}`);
  }
  const bone = state.scene.getObjectByName('Bone_UpperArm_L');
  if (bone === undefined) {
    throw new Error('Bone_UpperArm_L not found');
  }
  return bone.quaternion;
}

describe('usePetGltf', () => {
  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  async function mount(
    cache: PetModelCache<number>,
    asset: number,
    isFinal = false,
  ): Promise<{ renderer: ReactTestRenderer; states: PetGltfState[] }> {
    const states: PetGltfState[] = [];
    let renderer!: ReactTestRenderer;
    await act(async () => {
      renderer = create(
        <Probe asset={asset} cache={cache} isFinal={isFinal} onState={(s) => states.push(s)} />,
      );
    });
    return { renderer, states };
  }

  it('reports loading and then ready with a validated scene', async () => {
    const cache = createPetModelCache<number>(() => Promise.resolve(createPetFixture()));
    const { states } = await mount(cache, 1);

    expect(states[0].status).toBe('loading');
    expect(states[states.length - 1].status).toBe('ready');
  });

  it('applies the display pose to the ready instance and reports no pose issue', async () => {
    const cache = createPetModelCache<number>(() => Promise.resolve(createPetFixture({ withDisplayPose: true })));
    const { states } = await mount(cache, 1);

    const last = states[states.length - 1];
    expect(upperArmRotationOf(last).angleTo(DISPLAY_POSE_ARM_ROTATION)).toBeLessThan(1e-3);
    expect(last.status === 'ready' && last.poseIssues).toEqual([]);
    expect(last.status === 'ready' && last.poseApplied).toBe(true);
  });

  it('reports that the display pose was not applied when the model has no clip', async () => {
    const cache = createPetModelCache<number>(() => Promise.resolve(createPetFixture()));
    const { states } = await mount(cache, 1);

    const last = states[states.length - 1];
    expect(last.status).toBe('ready');
    expect(last.status === 'ready' && last.poseApplied).toBe(false);
  });

  it('keeps the bind pose when the display pose is turned off', async () => {
    const cache = createPetModelCache<number>(() => Promise.resolve(createPetFixture({ withDisplayPose: true })));
    const states: PetGltfState[] = [];
    await act(async () => {
      create(<Probe asset={1} cache={cache} applyDisplayPose={false} onState={(s) => states.push(s)} />);
    });

    const last = states[states.length - 1];
    expect(upperArmRotationOf(last).angleTo(new Quaternion())).toBeLessThan(1e-3);
    expect(last.status === 'ready' && last.poseApplied).toBe(false);
  });

  it('reports an error for a corrupt asset without throwing', async () => {
    const cache = createPetModelCache<number>(() => Promise.reject(new Error('corrupt')));
    const { states } = await mount(cache, 1);

    const last = states[states.length - 1];
    expect(last.status).toBe('error');
  });

  it('reports an error and releases the instance when validation fails', async () => {
    const cache = createPetModelCache<number>(() =>
      Promise.resolve(createPetFixture({ omit: ['mat_body'] })),
    );
    const { states } = await mount(cache, 1);

    const last = states[states.length - 1];
    expect(last.status).toBe('error');
    expect(cache.size()).toBe(0);
  });

  it('requires an armature for a final model', async () => {
    const cache = createPetModelCache<number>(() => Promise.resolve(createPetFixture()));
    const { states } = await mount(cache, 1, true);
    expect(states[states.length - 1].status).toBe('error');
  });

  it('discards the result of a load that finishes after the asset changed', async () => {
    const first = defer<ReturnType<typeof createPetFixture>>();
    const second = defer<ReturnType<typeof createPetFixture>>();
    const cache = createPetModelCache<number>((asset) =>
      asset === 1 ? first.promise : second.promise,
    );
    const states: PetGltfState[] = [];
    let renderer!: ReactTestRenderer;
    await act(async () => {
      renderer = create(<Probe asset={1} cache={cache} onState={(s) => states.push(s)} />);
    });
    await act(async () => {
      renderer.update(<Probe asset={2} cache={cache} onState={(s) => states.push(s)} />);
    });

    const secondScene = createPetFixture();
    await act(async () => {
      second.resolve(secondScene);
    });
    await act(async () => {
      first.resolve(createPetFixture());
    });

    const ready = states.filter((state) => state.status === 'ready');
    expect(ready).toHaveLength(1);
    expect(cache.size()).toBe(1);
  });

  it('releases the instance and ignores a pending load after unmount', async () => {
    const pending = defer<ReturnType<typeof createPetFixture>>();
    const cache = createPetModelCache<number>(() => pending.promise);
    const { renderer, states } = await mount(cache, 1);

    await act(async () => {
      renderer.unmount();
    });
    await act(async () => {
      pending.resolve(createPetFixture());
    });

    expect(states.every((state) => state.status === 'loading')).toBe(true);
    expect(cache.size()).toBe(0);
  });

  it('releases the instance on unmount', async () => {
    const cache = createPetModelCache<number>(() => Promise.resolve(createPetFixture()));
    const { renderer } = await mount(cache, 1);
    expect(cache.size()).toBe(1);

    await act(async () => {
      renderer.unmount();
    });

    expect(cache.size()).toBe(0);
  });
});
