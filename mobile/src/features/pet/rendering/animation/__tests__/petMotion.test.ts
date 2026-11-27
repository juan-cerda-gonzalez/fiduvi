import {
  EXERCISE_DURATION_SECONDS,
  HIGH_KNEES_RIGHT_PEAK_SECONDS,
  JUMPING_JACK_OPEN_PEAK_SECONDS,
  MAX_IDLE_BOUNCE,
  MAX_TAIL_WAG_RADIANS,
  PET_EXERCISES,
  LATERAL_RAISE_TOP_SECONDS,
  MAX_ARM_RAISE_RADIANS,
  REST_MOTION,
  computePetMotion,
} from '../petMotion';
import type { PetExercise, PetMotion } from '../petMotion';

const degrees = (value: number): number => (value * Math.PI) / 180;
const sample = (from: number, to: number, step = 0.01): number[] =>
  Array.from({ length: Math.round((to - from) / step) + 1 }, (_, index) => from + index * step);

function motion(exercise: PetExercise, elapsed: number | null, reduceMotion = false, time = 0): PetMotion {
  return computePetMotion({ exercise, elapsed, time, reduceMotion });
}

function peaks(values: number[]): number {
  return values.filter((value, index) => index > 0 && index < values.length - 1 && value > values[index - 1] && value >= values[index + 1] && value > 1e-3).length;
}

describe('exercise greetings: common rules', () => {
  it('offers the four exercises in the greeting order', () => {
    expect(PET_EXERCISES).toEqual(['wave', 'jumpingJacks', 'highKnees', 'lateralRaises']);
    expect(EXERCISE_DURATION_SECONDS).toBe(3.2);
  });

  it.each(PET_EXERCISES)('%s starts in the display pose and ends in it', (exercise) => {
    expect(motion(exercise, 0, true)).toEqual(REST_MOTION);
    expect(motion(exercise, EXERCISE_DURATION_SECONDS, true)).toEqual(REST_MOTION);
  });

  it.each(PET_EXERCISES)('%s never raises an arm beyond 95° (hands stay beside the head)', (exercise) => {
    expect(MAX_ARM_RAISE_RADIANS).toBeCloseTo(degrees(95), 6);
    sample(0, EXERCISE_DURATION_SECONDS).forEach((elapsed) => {
      const value = motion(exercise, elapsed);
      expect(value.armRaise.left).toBeLessThanOrEqual(MAX_ARM_RAISE_RADIANS + 1e-9);
      expect(value.armRaise.right).toBeLessThanOrEqual(MAX_ARM_RAISE_RADIANS + 1e-9);
    });
  });

  it.each(PET_EXERCISES)('%s never moves the pet below its resting height', (exercise) => {
    sample(0, EXERCISE_DURATION_SECONDS).forEach((elapsed) => {
      expect(motion(exercise, elapsed, false, elapsed).hop).toBeGreaterThanOrEqual(0);
    });
  });

  it.each(PET_EXERCISES)('%s keeps its limb motion with reduced motion, without hops or tail', (exercise) => {
    const moving = sample(0.3, 2.8, 0.05).map((elapsed) => motion(exercise, elapsed, true, elapsed));
    moving.forEach((value) => {
      expect(value.hop).toBe(0);
      expect(value.tailWag).toBe(0);
    });
    const limbActivity = moving.some(
      (value) => value.armRaise.left + value.armRaise.right + value.legLift.left + value.legLift.right > 0.1,
    );
    expect(limbActivity).toBe(true);
  });
});

describe('wave', () => {
  it('raises the right arm sideways within 0.35 s, waves it between 70° and 95° and waves the hand at least 3 times', () => {
    expect(motion('wave', 0.35).armRaise.right).toBeGreaterThan(degrees(70));
    const arm = sample(0.4, 2.6).map((elapsed) => motion('wave', elapsed).armRaise.right);
    expect(Math.min(...arm)).toBeGreaterThanOrEqual(degrees(70) - 1e-9);
    expect(Math.max(...arm)).toBeCloseTo(degrees(95), 2);
    const waves = sample(0.4, 2.6).map((elapsed) => motion('wave', elapsed).handWave);
    const signChanges = waves.slice(1).filter((value, index) => value !== 0 && Math.sign(value) !== Math.sign(waves[index]));
    expect(signChanges.length).toBeGreaterThanOrEqual(6);
    expect(motion('wave', 1.0).armRaise.left).toBe(0);
  });

  it('makes two hops in the first 0.8 s, at most 0.12', () => {
    const hops = sample(0, 0.8).map((elapsed) => motion('wave', elapsed).hop);
    expect(peaks(hops)).toBe(2);
    expect(Math.max(...hops)).toBeLessThanOrEqual(0.12 + 1e-9);
  });
});

describe('jumping jacks', () => {
  it('opens both arms (95°) and both legs (25°) together at the open peak', () => {
    const open = motion('jumpingJacks', JUMPING_JACK_OPEN_PEAK_SECONDS);
    expect(open.armRaise.left).toBeCloseTo(degrees(95), 2);
    expect(open.armRaise.right).toBeCloseTo(degrees(95), 2);
    expect(open.legSpread.left).toBeCloseTo(degrees(25), 2);
    expect(open.legSpread.right).toBeCloseTo(degrees(25), 2);
  });

  it('does 3 repetitions with a hop on each open and close, at most 0.08', () => {
    const arms = sample(0, EXERCISE_DURATION_SECONDS).map((elapsed) => motion('jumpingJacks', elapsed).armRaise.left);
    expect(peaks(arms)).toBe(3);
    const hops = sample(0, EXERCISE_DURATION_SECONDS).map((elapsed) => motion('jumpingJacks', elapsed).hop);
    expect(peaks(hops)).toBeGreaterThanOrEqual(5);
    expect(Math.max(...hops)).toBeLessThanOrEqual(0.08 + 1e-9);
  });
});

describe('high knees', () => {
  it('lifts the right knee (thigh 80°, knee 90°) with the left arm forward at the right peak', () => {
    const right = motion('highKnees', HIGH_KNEES_RIGHT_PEAK_SECONDS);
    expect(right.legLift.right).toBeCloseTo(degrees(80), 2);
    expect(right.kneeBend.right).toBeCloseTo(degrees(90), 2);
    expect(right.legLift.left).toBe(0);
    expect(right.armSwing.left).toBeCloseTo(degrees(40), 2);
    expect(right.armSwing.right).toBe(0);
  });

  it('alternates 6 knee lifts, 3 per leg, with small hops (≤ 0.03)', () => {
    const elapsed = sample(0, EXERCISE_DURATION_SECONDS);
    expect(peaks(elapsed.map((value) => motion('highKnees', value).legLift.right))).toBe(3);
    expect(peaks(elapsed.map((value) => motion('highKnees', value).legLift.left))).toBe(3);
    elapsed.forEach((value) => {
      const current = motion('highKnees', value);
      expect(current.legLift.left > 1e-6 && current.legLift.right > 1e-6).toBe(false);
      expect(current.hop).toBeLessThanOrEqual(0.03 + 1e-9);
    });
  });
});

describe('lateral raises', () => {
  it('raises both arms sideways to 95° at the top of a repetition, legs still', () => {
    const top = motion('lateralRaises', LATERAL_RAISE_TOP_SECONDS);
    expect(top.armRaise.left).toBeCloseTo(degrees(95), 2);
    expect(top.armRaise.right).toBeCloseTo(degrees(95), 2);
    expect(top.legLift).toEqual({ left: 0, right: 0 });
    expect(top.legSpread).toEqual({ left: 0, right: 0 });
  });

  it('does 3 repetitions', () => {
    expect(peaks(sample(0, EXERCISE_DURATION_SECONDS).map((elapsed) => motion('lateralRaises', elapsed).armRaise.right))).toBe(3);
  });
});

describe('idle', () => {
  it('bounces and wags the tail within limits, with limbs at rest', () => {
    const idle = sample(0, 3, 0.05).map((time) => computePetMotion({ exercise: 'wave', elapsed: null, time, reduceMotion: false }));
    idle.forEach((value) => {
      expect(value.hop).toBeGreaterThanOrEqual(0);
      expect(value.hop).toBeLessThanOrEqual(MAX_IDLE_BOUNCE + 1e-9);
      expect(Math.abs(value.tailWag)).toBeLessThanOrEqual(MAX_TAIL_WAG_RADIANS + 1e-9);
      expect({ ...value, hop: 0, tailWag: 0 }).toEqual(REST_MOTION);
    });
    expect(new Set(idle.map((value) => value.hop.toFixed(4))).size).toBeGreaterThan(5);
    expect(new Set(idle.map((value) => value.tailWag.toFixed(4))).size).toBeGreaterThan(5);
  });

  it('treats a finished exercise as idle and is fully still with reduced motion', () => {
    expect(computePetMotion({ exercise: 'highKnees', elapsed: 10, time: 1.3, reduceMotion: false }).legLift).toEqual({ left: 0, right: 0 });
    expect(computePetMotion({ exercise: 'wave', elapsed: null, time: 0.7, reduceMotion: true })).toEqual(REST_MOTION);
  });
});
