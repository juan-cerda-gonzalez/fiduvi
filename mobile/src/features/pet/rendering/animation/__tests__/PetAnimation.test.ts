import { PetAnimation } from '../PetAnimation';

describe('PetAnimation', () => {
  it('has no exercise running before a greeting is requested', () => {
    const animation = new PetAnimation();
    expect(animation.elapsed(5)).toBeNull();
    expect(animation.exercise).toBe('wave');
  });

  it('starts the requested exercise on the next frame', () => {
    const animation = new PetAnimation();
    animation.requestGreeting('highKnees');
    expect(animation.elapsed(42)).toBe(0);
    expect(animation.elapsed(42.5)).toBeCloseTo(0.5, 5);
    expect(animation.exercise).toBe('highKnees');
  });

  it('restarts with a new exercise on a new request', () => {
    const animation = new PetAnimation();
    animation.requestGreeting('wave');
    animation.elapsed(10);
    animation.requestGreeting('jumpingJacks');
    expect(animation.elapsed(20)).toBe(0);
    expect(animation.elapsed(20.25)).toBeCloseTo(0.25, 5);
    expect(animation.exercise).toBe('jumpingJacks');
  });
});
