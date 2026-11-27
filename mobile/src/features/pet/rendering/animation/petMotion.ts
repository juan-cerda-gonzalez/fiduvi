/**
 * Code-driven pet motion: pure functions of time, evaluated in the render loop. The pet greets by
 * doing an exercise; values are joint angles in radians and offsets in model units, applied on top
 * of the display pose. Positive values mean outward, up or forward; `applyPetMotion` maps them to
 * the rig axes of each side.
 */
export const PET_EXERCISES = ['wave', 'jumpingJacks', 'highKnees', 'lateralRaises'] as const;
export type PetExercise = (typeof PET_EXERCISES)[number];

export type Sided = { readonly left: number; readonly right: number };

export type PetMotion = {
  /** Vertical offset of the whole pet (hops and idle bounce), never negative. */
  readonly hop: number;
  /** Arm raised sideways (outward and up). */
  readonly armRaise: Sided;
  /** Arm swung forward. */
  readonly armSwing: Sided;
  /** Right hand wave. */
  readonly handWave: number;
  /** Leg opened sideways. */
  readonly legSpread: Sided;
  /** Thigh lifted forward. */
  readonly legLift: Sided;
  /** Knee bent (shin back). */
  readonly kneeBend: Sided;
  /** Sideways tail wag. */
  readonly tailWag: number;
};

export type PetMotionInput = {
  readonly exercise: PetExercise;
  /** Seconds since the exercise started, or `null` when none was requested. */
  readonly elapsed: number | null;
  /** Render-loop clock in seconds, drives the idle motion. */
  readonly time: number;
  /** System "reduce motion" setting: no hops, bounce or tail wag (limbs still move). */
  readonly reduceMotion: boolean;
};

const degrees = (value: number): number => (value * Math.PI) / 180;
const NO_SIDES: Sided = { left: 0, right: 0 };

export const REST_MOTION: PetMotion = {
  hop: 0,
  armRaise: NO_SIDES,
  armSwing: NO_SIDES,
  handWave: 0,
  legSpread: NO_SIDES,
  legLift: NO_SIDES,
  kneeBend: NO_SIDES,
  tailWag: 0,
};

export const EXERCISE_DURATION_SECONDS = 3.2;

/**
 * Highest sideways arm raise. The professional fox has short arms and a head wider than its
 * shoulders: above this angle the hands go behind the head and disappear from the front (user
 * report 2026-11-24). Every arm raise stays at or below it.
 */
export const MAX_ARM_RAISE_RADIANS = degrees(95);
const EASE_IN_SECONDS = 0.25;
const EASE_OUT_SECONDS = 0.35;

// Wave: right arm out to the side waving between 70° and 95°, hand waving, two hops.
const WAVE_RAISE_END_SECONDS = 0.35;
const WAVE_END_SECONDS = EXERCISE_DURATION_SECONDS - 0.6;
const WAVE_ARM_AMPLITUDE = degrees(12.5);
const WAVE_ARM_RAISE = MAX_ARM_RAISE_RADIANS - WAVE_ARM_AMPLITUDE;
const WAVE_HAND_AMPLITUDE = degrees(25);
const WAVE_FREQUENCY_HZ = 2;
const WAVE_HOP_HEIGHT = 0.12;
const WAVE_HOP_WINDOW_SECONDS = 0.8;

// Jumping jacks: 3 repetitions.
const JUMPING_JACK_REP_SECONDS = 0.9;
const JUMPING_JACK_REPS = 3;
const JUMPING_JACK_ARM_RAISE = MAX_ARM_RAISE_RADIANS;
const JUMPING_JACK_LEG_SPREAD = degrees(25);
const JUMPING_JACK_HOP_HEIGHT = 0.08;
export const JUMPING_JACK_OPEN_PEAK_SECONDS = 1.5 * JUMPING_JACK_REP_SECONDS;

// High knees: one knee per half cycle.
const HIGH_KNEES_CYCLE_SECONDS = 1.0;
/** Three cycles: 6 alternating lifts, 3 per leg. A 4th partial lift would start in the ease-out. */
const HIGH_KNEES_CYCLES = 3;
const HIGH_KNEES_THIGH_LIFT = degrees(80);
const HIGH_KNEES_KNEE_BEND = degrees(90);
const HIGH_KNEES_ARM_SWING = degrees(40);
const HIGH_KNEES_HOP_HEIGHT = 0.03;
export const HIGH_KNEES_RIGHT_PEAK_SECONDS = 1.25 * HIGH_KNEES_CYCLE_SECONDS;

// Lateral raises: 3 repetitions, both arms to the side.
const LATERAL_RAISE_REP_SECONDS = 1.0;
const LATERAL_RAISE_REPS = 3;
export const LATERAL_RAISE_TOP_SECONDS = 1.5 * LATERAL_RAISE_REP_SECONDS;

export const MAX_IDLE_BOUNCE = 0.02;
const IDLE_BOUNCE_FREQUENCY_HZ = 1.5;
export const MAX_TAIL_WAG_RADIANS = 0.35;
const TAIL_WAG_FREQUENCY_HZ = 1.6;

function smoothstep(progress: number): number {
  const clamped = Math.min(1, Math.max(0, progress));
  return clamped * clamped * (3 - 2 * clamped);
}

/** Avoids `-0`, so a resting motion compares equal to zero. */
const clean = (value: number): number => value + 0;
const both = (value: number): Sided => ({ left: clean(value), right: clean(value) });

/** 0 at the start and the end of the exercise, 1 in between. */
function envelope(elapsed: number): number {
  return smoothstep(elapsed / EASE_IN_SECONDS) * (1 - smoothstep((elapsed - (EXERCISE_DURATION_SECONDS - EASE_OUT_SECONDS)) / EASE_OUT_SECONDS));
}

/** 0 → 1 → 0 once per repetition, for `count` repetitions, then 0. */
function repetition(elapsed: number, repSeconds: number, count: number): number {
  return elapsed < repSeconds * count ? (1 - Math.cos((2 * Math.PI * elapsed) / repSeconds)) / 2 : 0;
}

function idleBounce(time: number): number {
  return (MAX_IDLE_BOUNCE * (1 - Math.cos(2 * Math.PI * IDLE_BOUNCE_FREQUENCY_HZ * time))) / 2;
}

function waveMotion(elapsed: number): PetMotion {
  let raise: number;
  if (elapsed < WAVE_RAISE_END_SECONDS) {
    raise = WAVE_ARM_RAISE * smoothstep(elapsed / WAVE_RAISE_END_SECONDS);
  } else if (elapsed < WAVE_END_SECONDS) {
    raise = WAVE_ARM_RAISE;
  } else {
    raise = WAVE_ARM_RAISE * (1 - smoothstep((elapsed - WAVE_END_SECONDS) / (EXERCISE_DURATION_SECONDS - WAVE_END_SECONDS)));
  }
  const strength = raise / WAVE_ARM_RAISE;
  const isWaving = elapsed >= WAVE_RAISE_END_SECONDS && elapsed < WAVE_END_SECONDS;
  const phase = isWaving ? Math.sin(2 * Math.PI * WAVE_FREQUENCY_HZ * (elapsed - WAVE_RAISE_END_SECONDS)) : 0;
  const hop =
    elapsed < WAVE_HOP_WINDOW_SECONDS
      ? WAVE_HOP_HEIGHT * Math.abs(Math.sin((2 * Math.PI * elapsed) / WAVE_HOP_WINDOW_SECONDS))
      : 0;
  return {
    ...REST_MOTION,
    hop,
    armRaise: { left: 0, right: clean(raise + WAVE_ARM_AMPLITUDE * phase * strength) },
    handWave: clean(WAVE_HAND_AMPLITUDE * phase * strength),
  };
}

function jumpingJacksMotion(elapsed: number): PetMotion {
  const ease = envelope(elapsed);
  const open = repetition(elapsed, JUMPING_JACK_REP_SECONDS, JUMPING_JACK_REPS) * ease;
  const isJumping = elapsed < JUMPING_JACK_REP_SECONDS * JUMPING_JACK_REPS;
  const hop = isJumping ? JUMPING_JACK_HOP_HEIGHT * Math.abs(Math.sin((2 * Math.PI * elapsed) / JUMPING_JACK_REP_SECONDS)) * ease : 0;
  return {
    ...REST_MOTION,
    hop,
    armRaise: both(JUMPING_JACK_ARM_RAISE * open),
    legSpread: both(JUMPING_JACK_LEG_SPREAD * open),
  };
}

function highKneesMotion(elapsed: number): PetMotion {
  const ease = envelope(elapsed);
  const isStriding = elapsed < HIGH_KNEES_CYCLES * HIGH_KNEES_CYCLE_SECONDS;
  const stride = isStriding ? Math.sin((2 * Math.PI * elapsed) / HIGH_KNEES_CYCLE_SECONDS) : 0;
  const right = Math.max(0, stride) * ease;
  const left = Math.max(0, -stride) * ease;
  return {
    ...REST_MOTION,
    hop: HIGH_KNEES_HOP_HEIGHT * Math.abs(stride) * ease,
    legLift: { left: clean(HIGH_KNEES_THIGH_LIFT * left), right: clean(HIGH_KNEES_THIGH_LIFT * right) },
    kneeBend: { left: clean(HIGH_KNEES_KNEE_BEND * left), right: clean(HIGH_KNEES_KNEE_BEND * right) },
    // The arm opposite to the lifted knee swings forward.
    armSwing: { left: clean(HIGH_KNEES_ARM_SWING * right), right: clean(HIGH_KNEES_ARM_SWING * left) },
  };
}

function lateralRaisesMotion(elapsed: number): PetMotion {
  const raise = repetition(elapsed, LATERAL_RAISE_REP_SECONDS, LATERAL_RAISE_REPS) * envelope(elapsed);
  return { ...REST_MOTION, armRaise: both(MAX_ARM_RAISE_RADIANS * raise) };
}

const EXERCISE_MOTIONS: Readonly<Record<PetExercise, (elapsed: number) => PetMotion>> = {
  wave: waveMotion,
  jumpingJacks: jumpingJacksMotion,
  highKnees: highKneesMotion,
  lateralRaises: lateralRaisesMotion,
};

export function computePetMotion({ exercise, elapsed, time, reduceMotion }: PetMotionInput): PetMotion {
  const tailWag = reduceMotion ? 0 : clean(MAX_TAIL_WAG_RADIANS * Math.sin(2 * Math.PI * TAIL_WAG_FREQUENCY_HZ * time));
  const isExercising = elapsed !== null && elapsed >= 0 && elapsed < EXERCISE_DURATION_SECONDS;
  if (!isExercising) {
    return reduceMotion ? REST_MOTION : { ...REST_MOTION, hop: idleBounce(time), tailWag };
  }
  const motion = EXERCISE_MOTIONS[exercise](elapsed);
  return { ...motion, hop: reduceMotion ? 0 : clean(motion.hop), tailWag };
}
