// `(...args: never[])` accepts any `load` signature, so `TextureLoader.prototype` is assignable.
type TextureLoaderPrototype = { load: (...args: never[]) => unknown };

type TextureLoadArguments = [
  url: string,
  onLoad?: (texture: unknown) => void,
  onProgress?: unknown,
  onError?: (error: unknown) => void,
];

export type TextureErrorRecorder = {
  /** Returns the texture errors recorded since the last call and clears the list. */
  readonly drain: () => string[];
};

const recorders = new WeakMap<TextureLoaderPrototype, TextureErrorRecorder>();

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * `GLTFLoader` swallows a failed embedded-texture load and returns the model without the texture.
 * This wraps `TextureLoader.prototype.load` once so the real error is recorded for the load report.
 */
export function instrumentTextureLoader(prototype: TextureLoaderPrototype): TextureErrorRecorder {
  const existing = recorders.get(prototype);
  if (existing !== undefined) {
    return existing;
  }

  const errors: string[] = [];
  const originalLoad = prototype.load as (this: unknown, ...args: TextureLoadArguments) => unknown;
  prototype.load = function load(this: unknown, ...[url, onLoad, onProgress, onError]: TextureLoadArguments) {
    return originalLoad.call(this, url, onLoad, onProgress, (error: unknown) => {
      errors.push(describeError(error));
      onError?.(error);
    });
  } as TextureLoaderPrototype['load'];

  const recorder: TextureErrorRecorder = { drain: () => errors.splice(0, errors.length) };
  recorders.set(prototype, recorder);
  return recorder;
}
