import { AnimationClip, Group } from 'three';

import { PetModelLoadError, loadPetModelWithReport } from '../loadPetModelWithReport';
import type { LoadDependencies } from '../loadPetModelWithReport';
import type { FileReadResult } from '../readLocalFile';

const glbBuffer = new ArrayBuffer(20);

function createDependencies(overrides: Partial<LoadDependencies> = {}): LoadDependencies {
  const readResult: FileReadResult = {
    buffer: glbBuffer,
    strategy: 'fetch',
    attempts: [{ strategy: 'fetch', ok: true, durationMs: 4, bytes: 20 }],
  };
  return {
    resolveAsset: () => Promise.resolve({ uri: 'http://host/model.glb', localUri: 'file:///cache/model.glb' }),
    readFile: () => Promise.resolve(readResult),
    parse: () => Promise.resolve(new Group()),
    parseTimeoutMs: 1000,
    now: () => 0,
    ...overrides,
  };
}

describe('loadPetModelWithReport', () => {
  it('reports every step as ok and returns the model', async () => {
    const result = await loadPetModelWithReport(1, createDependencies());

    expect(result.root).toBeInstanceOf(Group);
    expect(result.report.steps.map((step) => [step.name, step.status])).toEqual([
      ['resolve-asset', 'ok'],
      ['read-file', 'ok'],
      ['parse', 'ok'],
    ]);
    expect(result.report.readStrategy).toBe('fetch');
    expect(result.report.localUri).toBe('file:///cache/model.glb');
    expect(result.report.bytes).toBe(20);
  });

  it('puts the texture errors collected during the parse in the report', async () => {
    const result = await loadPetModelWithReport(
      1,
      createDependencies({ drainTextureErrors: () => ['Image.getSize failed: bad file'] }),
    );

    expect(result.root).toBeInstanceOf(Group);
    expect(result.report.textureErrors).toEqual(['Image.getSize failed: bad file']);
  });

  it('reports no texture errors when none were collected', async () => {
    const result = await loadPetModelWithReport(1, createDependencies({ drainTextureErrors: () => [] }));

    expect(result.report.textureErrors).toEqual([]);
  });

  it('lists animation clips whose names are not reserved as warnings', async () => {
    const root = new Group();
    root.animations = [new AnimationClip('Pose_Display', 0, []), new AnimationClip('Dance', 1, [])];
    const result = await loadPetModelWithReport(1, createDependencies({ parse: () => Promise.resolve(root) }));

    expect(result.root).toBe(root);
    expect(result.report.animationWarnings).toEqual([
      'Animation clip "Dance" is not a reserved name of the asset contract',
    ]);
  });

  it('reports no animation warnings for a model without clips', async () => {
    const result = await loadPetModelWithReport(1, createDependencies());

    expect(result.report.animationWarnings).toEqual([]);
  });

  it('records the duration of each step', async () => {
    const times = [0, 10, 10, 25, 25, 70];
    const result = await loadPetModelWithReport(
      1,
      createDependencies({ now: () => times.shift() ?? 0 }),
    );

    expect(result.report.steps.map((step) => step.durationMs)).toEqual([10, 15, 45]);
  });

  it('fails at resolve-asset with the real error message', async () => {
    const result = await loadPetModelWithReport(
      1,
      createDependencies({ resolveAsset: () => Promise.reject(new Error('asset not found')) }),
    );

    expect(result.root).toBeUndefined();
    expect(result.error).toBeInstanceOf(PetModelLoadError);
    expect(result.error?.message).toContain('resolve-asset');
    expect(result.error?.message).toContain('asset not found');
    expect(result.report.steps).toEqual([
      expect.objectContaining({ name: 'resolve-asset', status: 'failed', error: 'asset not found' }),
    ]);
  });

  it('fails when the asset has no local file', async () => {
    const result = await loadPetModelWithReport(
      1,
      createDependencies({ resolveAsset: () => Promise.resolve({ uri: 'http://x', localUri: null }) }),
    );
    expect(result.error?.message).toContain('local file');
  });

  it('fails at read-file and keeps the failed read attempts', async () => {
    const attempts = [
      { strategy: 'expo-file-system' as const, ok: false, durationMs: 2, error: 'nope' },
      { strategy: 'fetch' as const, ok: false, durationMs: 3, error: 'also nope' },
    ];
    const result = await loadPetModelWithReport(
      1,
      createDependencies({
        readFile: () => Promise.reject(Object.assign(new Error('all strategies failed'), { attempts })),
      }),
    );

    expect(result.error?.message).toContain('read-file');
    expect(result.report.readAttempts).toEqual(attempts);
    expect(result.report.steps[result.report.steps.length - 1]).toEqual(
      expect.objectContaining({ name: 'read-file', status: 'failed' }),
    );
  });

  it('fails at parse with the real parser error', async () => {
    const result = await loadPetModelWithReport(
      1,
      createDependencies({ parse: () => Promise.reject(new Error('Cannot create URL for blob')) }),
    );

    expect(result.error?.message).toContain('parse');
    expect(result.error?.message).toContain('Cannot create URL for blob');
  });

  it('fails with a timeout message when the parse never finishes', async () => {
    jest.useFakeTimers();
    const pending = loadPetModelWithReport(
      1,
      createDependencies({ parse: () => new Promise<never>(() => undefined), parseTimeoutMs: 500 }),
    );

    await jest.advanceTimersByTimeAsync(600);
    const result = await pending;
    jest.useRealTimers();

    expect(result.error?.message).toContain('timed out');
    expect(result.error?.message).toContain('texture');
    expect(result.report.steps[result.report.steps.length - 1]).toEqual(
      expect.objectContaining({ name: 'parse', status: 'failed' }),
    );
  });

  it('never throws', async () => {
    await expect(
      loadPetModelWithReport(1, createDependencies({ readFile: () => { throw new Error('sync'); } })),
    ).resolves.toBeDefined();
  });
});
