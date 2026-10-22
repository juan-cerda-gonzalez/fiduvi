import {
  FILE_READ_STRATEGY_ORDER,
  FileReadError,
  assertGlbBuffer,
  probeFileReaders,
  readLocalFile,
} from '../readLocalFile';
import type { FileReader, FileReadStrategyName } from '../readLocalFile';

function createGlbBuffer(totalLength = 20, extraBytes = 0): ArrayBuffer {
  const buffer = new ArrayBuffer(totalLength + extraBytes);
  const view = new DataView(buffer);
  view.setUint32(0, 0x46546c67, true); // "glTF"
  view.setUint32(4, 2, true);
  view.setUint32(8, totalLength, true);
  return buffer;
}

type Readers = Record<FileReadStrategyName, FileReader>;

function createReaders(overrides: Partial<Readers> = {}): Readers {
  return {
    'expo-file-system': () => Promise.resolve(createGlbBuffer()),
    fetch: () => Promise.resolve(createGlbBuffer()),
    'three-file-loader': () => Promise.resolve(createGlbBuffer()),
    ...overrides,
  };
}

describe('readLocalFile', () => {
  it('tries expo-file-system first, then fetch, then the three FileLoader', () => {
    expect(FILE_READ_STRATEGY_ORDER).toEqual(['expo-file-system', 'fetch', 'three-file-loader']);
  });

  it('returns the first successful strategy and records the attempt', async () => {
    const result = await readLocalFile('file:///model.glb', createReaders());

    expect(result.strategy).toBe('expo-file-system');
    expect(result.attempts).toEqual([
      expect.objectContaining({ strategy: 'expo-file-system', ok: true, bytes: 20 }),
    ]);
  });

  it('does not call later strategies after a success', async () => {
    const fetchReader = jest.fn(() => Promise.resolve(createGlbBuffer()));
    await readLocalFile('file:///model.glb', createReaders({ fetch: fetchReader }));
    expect(fetchReader).not.toHaveBeenCalled();
  });

  it('falls through to the next strategy and keeps the failed attempt with its message', async () => {
    const readers = createReaders({
      'expo-file-system': () => Promise.reject(new Error('native module missing')),
    });

    const result = await readLocalFile('file:///model.glb', readers);

    expect(result.strategy).toBe('fetch');
    expect(result.attempts).toEqual([
      expect.objectContaining({
        strategy: 'expo-file-system',
        ok: false,
        error: expect.stringContaining('native module missing'),
      }),
      expect.objectContaining({ strategy: 'fetch', ok: true }),
    ]);
  });

  it('treats a result that is not a GLB as a failed attempt', async () => {
    const readers = createReaders({
      'expo-file-system': () => Promise.resolve(new ArrayBuffer(32)),
    });

    const result = await readLocalFile('file:///model.glb', readers);

    expect(result.strategy).toBe('fetch');
    expect(result.attempts[0]).toEqual(
      expect.objectContaining({ ok: false, error: expect.stringContaining('glTF') }),
    );
  });

  it('fails with every attempt listed when all strategies fail', async () => {
    const failing: FileReader = () => Promise.reject(new Error('boom'));
    const readers = createReaders({
      'expo-file-system': failing,
      fetch: () => Promise.reject(new Error('fetch rejected')),
      'three-file-loader': failing,
    });

    const error = await readLocalFile('file:///model.glb', readers).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(FileReadError);
    const readError = error as FileReadError;
    expect(readError.attempts.map((attempt) => attempt.strategy)).toEqual([
      'expo-file-system',
      'fetch',
      'three-file-loader',
    ]);
    expect(readError.message).toContain('fetch rejected');
    expect(readError.message).toContain('expo-file-system');
  });

  it('records the duration of each attempt', async () => {
    const times = [100, 130];
    const now = jest.fn(() => times.shift() ?? 0);

    const result = await readLocalFile('file:///model.glb', createReaders(), FILE_READ_STRATEGY_ORDER, now);

    expect(result.attempts[0].durationMs).toBe(30);
  });

  it('does not throw synchronously when a reader throws instead of rejecting', async () => {
    const readers = createReaders({
      'expo-file-system': () => {
        throw new Error('sync failure');
      },
    });

    const result = await readLocalFile('file:///model.glb', readers);

    expect(result.strategy).toBe('fetch');
    expect(result.attempts[0].error).toContain('sync failure');
  });
});

describe('probeFileReaders', () => {
  it('runs every strategy even after one succeeds, so the device shows which ones work', async () => {
    const fetchReader = jest.fn(() => Promise.reject(new Error('fetch is not supported')));
    const attempts = await probeFileReaders('file:///model.glb', createReaders({ fetch: fetchReader }));

    expect(fetchReader).toHaveBeenCalledTimes(1);
    expect(attempts.map((attempt) => [attempt.strategy, attempt.ok])).toEqual([
      ['expo-file-system', true],
      ['fetch', false],
      ['three-file-loader', true],
    ]);
    expect(attempts[1].error).toContain('fetch is not supported');
  });

  it('never throws', async () => {
    const failing: FileReader = () => {
      throw new Error('sync');
    };
    await expect(
      probeFileReaders('file:///x', {
        'expo-file-system': failing,
        fetch: failing,
        'three-file-loader': failing,
      }),
    ).resolves.toHaveLength(3);
  });
});

describe('assertGlbBuffer', () => {
  it('accepts a GLB and returns exactly the declared length', () => {
    const trimmed = assertGlbBuffer(createGlbBuffer(20, 12));
    expect(trimmed.byteLength).toBe(20);
  });

  it('rejects a buffer without the glTF magic', () => {
    expect(() => assertGlbBuffer(new ArrayBuffer(32))).toThrow('glTF');
  });

  it('rejects a buffer shorter than the header', () => {
    expect(() => assertGlbBuffer(new ArrayBuffer(4))).toThrow('too short');
  });

  it('rejects a truncated file', () => {
    const buffer = createGlbBuffer(40);
    expect(() => assertGlbBuffer(buffer.slice(0, 24))).toThrow('truncated');
  });
});
