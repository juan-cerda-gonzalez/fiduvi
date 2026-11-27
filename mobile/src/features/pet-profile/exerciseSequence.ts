import { PET_EXERCISES } from '@/features/pet';
import type { PetExercise } from '@/features/pet';

/** While Hogar is focused, the pet moves on to the next exercise this often. */
export const EXERCISE_ROTATION_MS = 6000;

/** Exercise of a greeting step: wave, jumping jacks, high knees, lateral raises, then repeat. */
export function exerciseAtStep(step: number): PetExercise {
  const count = PET_EXERCISES.length;
  return PET_EXERCISES[((step % count) + count) % count];
}
