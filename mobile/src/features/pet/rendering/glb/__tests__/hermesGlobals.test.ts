import { ensureThreeRuntimeGlobals } from '../hermesGlobals';

type RuntimeLike = { navigator?: { userAgent?: string }; ProgressEvent?: unknown };

describe('ensureThreeRuntimeGlobals', () => {
  it('adds navigator.userAgent and ProgressEvent when they are missing', () => {
    const runtime: RuntimeLike = { navigator: {} };

    ensureThreeRuntimeGlobals(runtime);

    expect(typeof runtime.navigator?.userAgent).toBe('string');
    const ProgressEventClass = runtime.ProgressEvent as new (
      type: string,
      init: { lengthComputable: boolean; loaded: number; total: number },
    ) => { type: string; loaded: number; total: number; lengthComputable: boolean };
    const event = new ProgressEventClass('progress', { lengthComputable: true, loaded: 1, total: 2 });
    expect(event).toMatchObject({ type: 'progress', loaded: 1, total: 2, lengthComputable: true });
  });

  it('creates navigator when the runtime has none', () => {
    const runtime: RuntimeLike = {};

    ensureThreeRuntimeGlobals(runtime);

    expect(typeof runtime.navigator?.userAgent).toBe('string');
  });

  it('keeps existing values', () => {
    class ExistingProgressEvent {}
    const runtime: RuntimeLike = {
      navigator: { userAgent: 'existing-agent' },
      ProgressEvent: ExistingProgressEvent,
    };

    ensureThreeRuntimeGlobals(runtime);

    expect(runtime.navigator?.userAgent).toBe('existing-agent');
    expect(runtime.ProgressEvent).toBe(ExistingProgressEvent);
  });

  it('lets the GLTFLoader userAgent parsing run without throwing', () => {
    const runtime: RuntimeLike = { navigator: {} };

    ensureThreeRuntimeGlobals(runtime);

    const userAgent = runtime.navigator?.userAgent ?? '';
    expect(() => userAgent.match(/Firefox\/([0-9]+)\./)).not.toThrow();
  });
});
