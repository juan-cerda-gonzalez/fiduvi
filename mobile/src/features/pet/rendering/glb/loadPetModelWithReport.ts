import type { Object3D } from 'three';

import { RESERVED_ANIMATION_CLIP_NAMES } from '../../domain/petModelContract';
import type { FileReadAttempt, FileReadResult, FileReadStrategyName } from './readLocalFile';

export type LoadStepName = 'resolve-asset' | 'read-file' | 'parse' | 'validate';

export type LoadStep = {
  readonly name: LoadStepName;
  readonly status: 'ok' | 'failed';
  readonly durationMs: number;
  readonly detail?: string;
  readonly error?: string;
};

/** What happened while loading a model: used by the diagnostics screen and by error messages. */
export type PetModelLoadReport = {
  readonly steps: readonly LoadStep[];
  readonly readAttempts: readonly FileReadAttempt[];
  readonly readStrategy?: FileReadStrategyName;
  readonly localUri?: string;
  readonly bytes?: number;
  /** Real errors of embedded textures that failed to decode (`GLTFLoader` hides them). */
  readonly textureErrors?: readonly string[];
  /** Clips whose names are not reserved by the asset contract. They do not reject the model. */
  readonly animationWarnings?: readonly string[];
};

export type ResolvedAsset = {
  readonly uri: string;
  readonly localUri: string | null;
};

export type LoadDependencies = {
  readonly resolveAsset: (assetModule: number) => Promise<ResolvedAsset>;
  readonly readFile: (uri: string) => Promise<FileReadResult>;
  readonly parse: (buffer: ArrayBuffer) => Promise<Object3D>;
  /** A parse that does not finish in this time is reported as failed (embedded textures may hang). */
  readonly parseTimeoutMs: number;
  /** Returns and clears the texture errors recorded during the parse. */
  readonly drainTextureErrors?: () => string[];
  readonly now: () => number;
};

export type PetModelLoadResult = {
  readonly report: PetModelLoadReport;
  readonly root?: Object3D;
  readonly error?: PetModelLoadError;
};

export class PetModelLoadError extends Error {
  readonly step: LoadStepName;
  readonly report: PetModelLoadReport;

  constructor(step: LoadStepName, cause: string, report: PetModelLoadReport) {
    super(`${step} failed: ${cause}`);
    this.name = 'PetModelLoadError';
    this.step = step;
    this.report = report;
  }
}

function listUnreservedClips(root: Object3D): string[] {
  return root.animations
    .filter((clip) => !RESERVED_ANIMATION_CLIP_NAMES.includes(clip.name))
    .map((clip) => `Animation clip "${clip.name}" is not a reserved name of the asset contract`);
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function withTimeout<Value>(promise: Promise<Value>, timeoutMs: number, label: string): Promise<Value> {
  return new Promise<Value>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${timeoutMs} ms (embedded textures may not be decoding)`));
    }, timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

/**
 * Resolves, reads and parses a bundled GLB and reports each step with its real error. Never
 * throws: a failure is returned as `error` together with the report gathered so far.
 */
export async function loadPetModelWithReport(
  assetModule: number,
  dependencies: LoadDependencies,
): Promise<PetModelLoadResult> {
  const { now } = dependencies;
  const steps: LoadStep[] = [];
  let readAttempts: readonly FileReadAttempt[] = [];
  let readStrategy: FileReadStrategyName | undefined;
  let localUri: string | undefined;
  let bytes: number | undefined;
  let textureErrors: readonly string[] | undefined;
  let animationWarnings: readonly string[] | undefined;

  const buildReport = (): PetModelLoadReport => ({
    steps,
    readAttempts,
    readStrategy,
    localUri,
    bytes,
    textureErrors,
    animationWarnings,
  });
  const fail = (step: LoadStepName, cause: string): PetModelLoadResult => {
    const report = buildReport();
    return { report, error: new PetModelLoadError(step, cause, report) };
  };

  const runStep = async <Value>(
    name: LoadStepName,
    action: () => Promise<Value>,
    describe?: (value: Value) => string,
  ): Promise<{ value: Value } | { cause: string }> => {
    const startedAt = now();
    try {
      const value = await (async () => action())();
      steps.push({ name, status: 'ok', durationMs: now() - startedAt, detail: describe?.(value) });
      return { value };
    } catch (error) {
      const cause = describeError(error);
      steps.push({ name, status: 'failed', durationMs: now() - startedAt, error: cause });
      const attempts = (error as { attempts?: readonly FileReadAttempt[] }).attempts;
      if (name === 'read-file' && attempts !== undefined) {
        readAttempts = attempts;
      }
      return { cause };
    }
  };

  const resolved = await runStep(
    'resolve-asset',
    async () => {
      const asset = await dependencies.resolveAsset(assetModule);
      if (asset.localUri === null) {
        throw new Error('The asset has no local file');
      }
      return asset as ResolvedAsset & { localUri: string };
    },
    (asset) => asset.localUri,
  );
  if ('cause' in resolved) {
    return fail('resolve-asset', resolved.cause);
  }
  localUri = resolved.value.localUri;

  const read = await runStep(
    'read-file',
    () => dependencies.readFile(resolved.value.localUri),
    (result) => `${result.strategy}, ${result.buffer.byteLength} bytes`,
  );
  if ('cause' in read) {
    return fail('read-file', read.cause);
  }
  readAttempts = read.value.attempts;
  readStrategy = read.value.strategy;
  bytes = read.value.buffer.byteLength;

  const parsed = await runStep('parse', () =>
    withTimeout(dependencies.parse(read.value.buffer), dependencies.parseTimeoutMs, 'GLTFLoader.parse'),
  );
  textureErrors = dependencies.drainTextureErrors?.();
  if ('cause' in parsed) {
    return fail('parse', parsed.cause);
  }
  animationWarnings = listUnreservedClips(parsed.value);

  return { report: buildReport(), root: parsed.value };
}
