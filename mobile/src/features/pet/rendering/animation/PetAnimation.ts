import type { PetExercise } from './petMotion';

/**
 * Mutable exercise-greeting state read by the render loop. Like `PetRotation`, it is intentionally
 * not React state: the loop reads it every frame without triggering re-renders.
 */
export class PetAnimation {
  exercise: PetExercise = 'wave';
  private startedAt: number | null = null;
  private isRequested = false;

  /** Starts the exercise on the next frame (React has no render-loop clock). */
  requestGreeting(exercise: PetExercise): void {
    this.exercise = exercise;
    this.isRequested = true;
  }

  /** Seconds since the current exercise started, or `null` before the first one. */
  elapsed(now: number): number | null {
    if (this.isRequested) {
      this.startedAt = now;
      this.isRequested = false;
    }
    return this.startedAt === null ? null : now - this.startedAt;
  }
}
