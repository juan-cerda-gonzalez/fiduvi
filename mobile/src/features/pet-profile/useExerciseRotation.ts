import { useCallback, useEffect, useState } from 'react';

import { EXERCISE_ROTATION_MS } from './exerciseSequence';

type ExerciseRotation = {
  /** Current greeting step (see `exerciseAtStep`). */
  readonly step: number;
  /** Moves on to the next exercise now. */
  readonly advance: () => void;
};

/**
 * Greeting step that advances every `EXERCISE_ROTATION_MS` while active. The period counts from the
 * last change, so an exercise started by a tap is not cut short.
 */
export function useExerciseRotation(isActive: boolean): ExerciseRotation {
  const [step, setStep] = useState(0);
  const advance = useCallback(() => setStep((current) => current + 1), []);

  useEffect(() => {
    if (!isActive) {
      return undefined;
    }
    const timer = setTimeout(advance, EXERCISE_ROTATION_MS);
    return () => clearTimeout(timer);
  }, [isActive, step, advance]);

  return { step, advance };
}
