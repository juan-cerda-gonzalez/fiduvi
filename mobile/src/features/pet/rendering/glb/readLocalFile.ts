export type FileReadStrategyName = 'expo-file-system' | 'fetch' | 'three-file-loader';

export type FileReader = (uri: string) => Promise<ArrayBuffer>;

export type FileReadAttempt = {
  readonly strategy: FileReadStrategyName;
  readonly ok: boolean;
  readonly durationMs: number;
  readonly bytes?: number;
  readonly error?: string;
};

export type FileReadResult = {
  readonly buffer: ArrayBuffer;
  readonly strategy: FileReadStrategyName;
  readonly attempts: readonly FileReadAttempt[];
};

/**
 * `fetch(localUri)` is not assumed to work in Expo Go, so several strategies are tried in order.
 * The order is updated from device evidence (see `mobile/README.md`).
 */
export const FILE_READ_STRATEGY_ORDER: readonly FileReadStrategyName[] = [
  'expo-file-system',
  'fetch',
  'three-file-loader',
];

export class FileReadError extends Error {
  readonly attempts: readonly FileReadAttempt[];

  constructor(attempts: readonly FileReadAttempt[]) {
    super(
      `All file read strategies failed: ${attempts
        .map((attempt) => `${attempt.strategy}: ${attempt.error ?? 'unknown error'}`)
        .join('; ')}`,
    );
    this.name = 'FileReadError';
    this.attempts = attempts;
  }
}

const GLB_MAGIC = 0x46546c67; // "glTF" read as little-endian
const GLB_HEADER_BYTES = 12;

/**
 * Checks the GLB header and returns exactly the declared length. Some readers return a larger
 * backing buffer than the file, so the buffer is trimmed to the length in the header.
 */
export function assertGlbBuffer(buffer: ArrayBuffer): ArrayBuffer {
  if (buffer.byteLength < GLB_HEADER_BYTES) {
    throw new Error(`File is too short to be a GLB (${buffer.byteLength} bytes)`);
  }
  const view = new DataView(buffer);
  if (view.getUint32(0, true) !== GLB_MAGIC) {
    throw new Error('File does not start with the glTF magic number');
  }
  const declaredLength = view.getUint32(8, true);
  if (declaredLength > buffer.byteLength) {
    throw new Error(
      `GLB is truncated: header declares ${declaredLength} bytes, read ${buffer.byteLength}`,
    );
  }
  return declaredLength < buffer.byteLength ? buffer.slice(0, declaredLength) : buffer;
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Runs every strategy, even after one succeeds, so a device run shows which ones work. Used by the
 * diagnostics screen to decide the production order. Never throws.
 */
export async function probeFileReaders(
  uri: string,
  readers: Readonly<Record<FileReadStrategyName, FileReader>>,
  order: readonly FileReadStrategyName[] = FILE_READ_STRATEGY_ORDER,
  now: () => number = Date.now,
): Promise<FileReadAttempt[]> {
  const attempts: FileReadAttempt[] = [];
  for (const strategy of order) {
    const startedAt = now();
    try {
      const buffer = assertGlbBuffer(await (async () => readers[strategy](uri))());
      attempts.push({ strategy, ok: true, durationMs: now() - startedAt, bytes: buffer.byteLength });
    } catch (error) {
      attempts.push({ strategy, ok: false, durationMs: now() - startedAt, error: describeError(error) });
    }
  }
  return attempts;
}

/** Reads a local file with the first strategy that returns a valid GLB. Every attempt is recorded. */
export async function readLocalFile(
  uri: string,
  readers: Readonly<Record<FileReadStrategyName, FileReader>>,
  order: readonly FileReadStrategyName[] = FILE_READ_STRATEGY_ORDER,
  now: () => number = Date.now,
): Promise<FileReadResult> {
  const attempts: FileReadAttempt[] = [];

  for (const strategy of order) {
    const startedAt = now();
    try {
      const raw = await (async () => readers[strategy](uri))();
      const buffer = assertGlbBuffer(raw);
      attempts.push({ strategy, ok: true, durationMs: now() - startedAt, bytes: buffer.byteLength });
      return { buffer, strategy, attempts };
    } catch (error) {
      attempts.push({
        strategy,
        ok: false,
        durationMs: now() - startedAt,
        error: describeError(error),
      });
    }
  }
  throw new FileReadError(attempts);
}
