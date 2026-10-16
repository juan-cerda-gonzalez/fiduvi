const RADIANS_PER_PIXEL = 0.01;

export const MAX_TILT_RADIANS = 0.5;

/**
 * Mutable rotation state read by the render loop. It is intentionally not React state:
 * gestures update it many times per second without triggering re-renders.
 */
export class PetRotation {
  y = 0;
  x = 0;
  private startY = 0;
  private startX = 0;

  begin(): void {
    this.startY = this.y;
    this.startX = this.x;
  }

  update(translationX: number, translationY: number): void {
    this.y = this.startY + translationX * RADIANS_PER_PIXEL;
    const tilt = this.startX + translationY * RADIANS_PER_PIXEL;
    this.x = Math.max(-MAX_TILT_RADIANS, Math.min(MAX_TILT_RADIANS, tilt));
  }
}
