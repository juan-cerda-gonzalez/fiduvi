import { MAX_TILT_RADIANS, PetRotation } from '../petRotation';

describe('PetRotation', () => {
  it('starts with no rotation', () => {
    const rotation = new PetRotation();
    expect(rotation.y).toBe(0);
    expect(rotation.x).toBe(0);
  });

  it('starts at the given initial yaw and continues dragging from it', () => {
    const rotation = new PetRotation(0.6);
    expect(rotation.y).toBe(0.6);
    rotation.begin();
    rotation.update(100, 0);
    expect(rotation.y).toBeCloseTo(1.6);
  });

  it('rotates around Y following the horizontal drag distance', () => {
    const rotation = new PetRotation();
    rotation.begin();
    rotation.update(100, 0);
    expect(rotation.y).toBeCloseTo(1);
    rotation.update(-100, 0);
    expect(rotation.y).toBeCloseTo(-1);
  });

  it('continues from the previous rotation when a new drag begins', () => {
    const rotation = new PetRotation();
    rotation.begin();
    rotation.update(100, 0);
    rotation.begin();
    rotation.update(50, 0);
    expect(rotation.y).toBeCloseTo(1.5);
  });

  it('clamps the X tilt to the maximum tilt in both directions', () => {
    const rotation = new PetRotation();
    rotation.begin();
    rotation.update(0, 10000);
    expect(rotation.x).toBe(MAX_TILT_RADIANS);
    rotation.update(0, -10000);
    expect(rotation.x).toBe(-MAX_TILT_RADIANS);
  });
});
