import { act, renderHook } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { useReduceMotion } from '../useReduceMotion';

type ChangeListener = (enabled: boolean) => void;

let resolveInitialValue: ChangeListener;
let notifyChange: ChangeListener;

beforeEach(() => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockReturnValue(
    new Promise<boolean>((resolve) => {
      resolveInitialValue = resolve;
    }),
  );
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation(((_event: string, listener: ChangeListener) => {
    notifyChange = listener;
    return { remove: jest.fn() };
  }) as unknown as typeof AccessibilityInfo.addEventListener);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('useReduceMotion', () => {
  it('reports the initial system setting', async () => {
    const { result } = await renderHook(() => useReduceMotion());
    await act(async () => {
      resolveInitialValue(true);
    });
    expect(result.current).toBe(true);
  });

  it('keeps a change reported while the initial value is still being read', async () => {
    const { result } = await renderHook(() => useReduceMotion());
    await act(async () => {
      notifyChange(true);
    });
    await act(async () => {
      resolveInitialValue(false);
    });
    expect(result.current).toBe(true);
  });
});
