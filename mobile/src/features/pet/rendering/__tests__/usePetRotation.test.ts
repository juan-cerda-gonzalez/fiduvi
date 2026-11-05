import { renderHook } from '@testing-library/react-native';

import { PetRotation } from '../petRotation';
import { usePetRotation } from '../usePetRotation';

type PanUpdateEvent = { translationX: number; translationY: number };
type CapturedPanConfig = {
  runOnJS?: boolean;
  onBegin?: () => void;
  onUpdate?: (event: PanUpdateEvent) => void;
};

const mockPanGesture = { kind: 'pan-gesture' };
const mockUsePanGesture = jest.fn((_config: CapturedPanConfig) => mockPanGesture);

jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: (config: CapturedPanConfig) => mockUsePanGesture(config),
}));

function lastPanConfig(): CapturedPanConfig {
  const calls = mockUsePanGesture.mock.calls;
  return calls[calls.length - 1][0];
}

describe('usePetRotation (Gesture Handler 3 hook API)', () => {
  beforeEach(() => {
    mockUsePanGesture.mockClear();
  });

  it('returns the rotation state and the pan gesture built by usePanGesture', async () => {
    const { result } = await renderHook(() => usePetRotation());

    expect(result.current.rotation).toBeInstanceOf(PetRotation);
    expect(result.current.gesture).toBe(mockPanGesture);
  });

  it('runs the gesture callbacks on the JavaScript thread', async () => {
    await renderHook(() => usePetRotation());

    expect(lastPanConfig().runOnJS).toBe(true);
  });

  it('begins a rotation on touch begin and rotates by the translation on update', async () => {
    const { result } = await renderHook(() => usePetRotation());
    const beginSpy = jest.spyOn(result.current.rotation, 'begin');
    const updateSpy = jest.spyOn(result.current.rotation, 'update');

    const config = lastPanConfig();
    config.onBegin?.();
    config.onUpdate?.({ translationX: 40, translationY: -10 });

    expect(beginSpy).toHaveBeenCalledTimes(1);
    expect(updateSpy).toHaveBeenCalledWith(40, -10);
  });
});
