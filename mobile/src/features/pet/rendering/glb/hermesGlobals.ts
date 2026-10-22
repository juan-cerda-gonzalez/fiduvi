type NavigatorLike = { userAgent?: string };

type ProgressEventInit = { lengthComputable?: boolean; loaded?: number; total?: number };

/** Minimal `ProgressEvent` for `FileLoader`, which dispatches it while reading a response stream. */
class ProgressEventShim {
  readonly type: string;
  readonly lengthComputable: boolean;
  readonly loaded: number;
  readonly total: number;

  constructor(type: string, init: ProgressEventInit = {}) {
    this.type = type;
    this.lengthComputable = init.lengthComputable ?? false;
    this.loaded = init.loaded ?? 0;
    this.total = init.total ?? 0;
  }
}

type RuntimeGlobals = { navigator?: NavigatorLike; ProgressEvent?: unknown };

/**
 * Adds the browser globals that `GLTFLoader` and `FileLoader` read and that Hermes (Expo Go) lacks:
 * `navigator.userAgent` (`GLTFLoader` calls `.match` on it) and `ProgressEvent`. It only fills in
 * what is missing.
 */
export function ensureThreeRuntimeGlobals(runtime: RuntimeGlobals): void {
  if (runtime.navigator === undefined) {
    runtime.navigator = {};
  }
  if (typeof runtime.navigator.userAgent !== 'string') {
    runtime.navigator.userAgent = 'ReactNative';
  }
  if (runtime.ProgressEvent === undefined) {
    runtime.ProgressEvent = ProgressEventShim;
  }
}
