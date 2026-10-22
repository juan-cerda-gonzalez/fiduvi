import { instrumentTextureLoader } from '../textureErrorRecorder';

type LoadFunction = (
  url: string,
  onLoad?: (texture: unknown) => void,
  onProgress?: unknown,
  onError?: (error: unknown) => void,
) => unknown;

describe('instrumentTextureLoader', () => {
  it('records the real error of a failed texture load and still calls the original onError', () => {
    const prototype: { load: LoadFunction } = {
      load: (_url, _onLoad, _onProgress, onError) => {
        onError?.(new Error('Image.getSize failed: bad file'));
        return undefined;
      },
    };
    const recorder = instrumentTextureLoader(prototype);
    const onError = jest.fn();

    prototype.load('data:image/png;base64,AAAA', undefined, undefined, onError);

    expect(recorder.drain()).toEqual(['Image.getSize failed: bad file']);
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('records nothing when the texture loads', () => {
    const prototype: { load: LoadFunction } = {
      load: (_url, onLoad) => {
        onLoad?.({});
        return undefined;
      },
    };
    const recorder = instrumentTextureLoader(prototype);
    const onLoad = jest.fn();

    prototype.load('data:image/png;base64,AAAA', onLoad);

    expect(recorder.drain()).toEqual([]);
    expect(onLoad).toHaveBeenCalledTimes(1);
  });

  it('records a failure even when the caller passes no onError, and drain clears the list', () => {
    const prototype: { load: LoadFunction } = {
      load: (_url, _onLoad, _onProgress, onError) => {
        onError?.('plain string failure');
        return undefined;
      },
    };
    const recorder = instrumentTextureLoader(prototype);

    prototype.load('data:image/png;base64,AAAA');

    expect(recorder.drain()).toEqual(['plain string failure']);
    expect(recorder.drain()).toEqual([]);
  });

  it('does not wrap the same prototype twice', () => {
    const prototype: { load: LoadFunction } = { load: () => undefined };

    const first = instrumentTextureLoader(prototype);
    const second = instrumentTextureLoader(prototype);

    expect(second).toBe(first);
  });
});
