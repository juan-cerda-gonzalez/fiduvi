import { act, renderHook } from '@testing-library/react-native';

import { EXERCISE_ROTATION_MS } from '../exerciseSequence';
import { useExerciseRotation } from '../useExerciseRotation';

async function advanceTime(milliseconds: number): Promise<void> {
  await act(async () => {
    jest.advanceTimersByTime(milliseconds);
  });
}

const renderRotation = () =>
  renderHook(({ active }: { active: boolean }) => useExerciseRotation(active), { initialProps: { active: true } });

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('useExerciseRotation', () => {
  it('advances every rotation period while active', async () => {
    const { result } = await renderRotation();
    expect(result.current.step).toBe(0);
    await advanceTime(EXERCISE_ROTATION_MS);
    expect(result.current.step).toBe(1);
    await advanceTime(EXERCISE_ROTATION_MS);
    expect(result.current.step).toBe(2);
  });

  it('restarts the period when the exercise is advanced by hand', async () => {
    const { result } = await renderRotation();
    await advanceTime(EXERCISE_ROTATION_MS - 100);
    await act(async () => {
      result.current.advance();
    });
    expect(result.current.step).toBe(1);
    await advanceTime(EXERCISE_ROTATION_MS - 100);
    expect(result.current.step).toBe(1);
    await advanceTime(100);
    expect(result.current.step).toBe(2);
  });

  it('keeps the current step and stops advancing while inactive', async () => {
    const { result, rerender } = await renderRotation();
    await advanceTime(EXERCISE_ROTATION_MS);
    await rerender({ active: false });
    await advanceTime(EXERCISE_ROTATION_MS * 3);
    expect(result.current.step).toBe(1);
  });
});
