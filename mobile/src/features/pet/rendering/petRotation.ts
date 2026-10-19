const RADIANS_PER_PIXEL = 0.01;

export const MAX_TILT_RADIANS = 0.5;

/**
 * Mutable rotation state read by the render loop. It is intentionally not React state:
 * gestures update it many times per second without triggering re-renders.
 */
export class PetRotation {
  y: number;
  x = 0;
  private startY: number;
  private startX = 0;

  constructor(initialY = 0) {
    this.y = initialY;
    this.startY = initialY;
  }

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
