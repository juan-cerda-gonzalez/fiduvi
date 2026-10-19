import type { EarSize, EyeSize, SpeciesProportions } from '../domain/petSpecies';

export type Vec3 = readonly [number, number, number];

export const EYE_SIZE_SCALE: Readonly<Record<EyeSize, number>> = { normal: 1, large: 1.4 };
export const EAR_SIZE_SCALE: Readonly<Record<EarSize, number>> = { small: 1, large: 1.35 };

const EAR_TILT_RADIANS = 0.25;

export type PartTransform = {
  readonly position: Vec3;
  readonly scale: Vec3;
};

export type RotatedPartTransform = PartTransform & {
  readonly rotation: Vec3;
};

export type EyeTransform = {
  readonly position: Vec3;
  readonly radius: number;
};

export type PetLayout = {
  readonly body: PartTransform;
  readonly head: PartTransform;
  readonly muzzle: RotatedPartTransform;
  readonly nose: PartTransform;
  readonly eyes: { readonly left: EyeTransform; readonly right: EyeTransform };
  readonly ears: { readonly left: RotatedPartTransform; readonly right: RotatedPartTransform };
  readonly legs: readonly PartTransform[];
  readonly chest: PartTransform;
  readonly tail: {
    readonly pivot: Vec3;
    readonly rotationX: number;
    readonly position: Vec3;
    readonly scale: Vec3;
    readonly tip: PartTransform;
  };
};

export type LayoutOptions = {
  readonly eyeSize: EyeSize;
  readonly earSize: EarSize;
};

/**
 * Pure layout of the pet parts, in scene units. The pet stands on y = 0 and faces +z.
 * Parts use unit geometries (sphere, cone, cylinder), so every dimension is a mesh scale:
 * size options change scale, never geometry.
 */
export function computePetLayout(
  proportions: SpeciesProportions,
  options: LayoutOptions,
): PetLayout {
  const p = proportions;
  const eyeScale = EYE_SIZE_SCALE[options.eyeSize];
  const earScale = EAR_SIZE_SCALE[options.earSize];

  const bodyHalfHeight = p.bodyRadius * 0.85;
  const bodyY = p.legLength + bodyHalfHeight * 0.6;
  const headY = bodyY + p.bodyRadius * 0.6;
  const headZ = p.bodyLength * 0.95;

  const muzzleY = headY - p.headRadius * 0.25;
  const muzzleZ = headZ + p.headRadius * 0.55 + p.muzzleLength * 0.35;

  const eyeRadius = p.eyeRadius * eyeScale;
  const eyeX = p.headRadius * 0.48;
  const eyeY = headY + p.headRadius * 0.2;
  const eyeZ = headZ + p.headRadius * 0.85;

  const earHeight = p.earHeight * earScale;
  const earRadius = p.earRadius * earScale;
  const earX = p.headRadius * 0.55;
  const earY = headY + p.headRadius * 0.75 + earHeight * 0.35;
  const earZ = headZ - p.headRadius * 0.15;
  const earScaleVector: Vec3 = [earRadius, earHeight, earRadius * 0.6];

  return {
    body: { position: [0, bodyY, 0], scale: [p.bodyRadius, bodyHalfHeight, p.bodyLength] },
    head: { position: [0, headY, headZ], scale: [p.headRadius, p.headRadius, p.headRadius] },
    muzzle: {
      position: [0, muzzleY, muzzleZ],
      rotation: [Math.PI / 2, 0, 0],
      scale: [p.muzzleRadius, p.muzzleLength, p.muzzleRadius],
    },
    nose: {
      position: [0, muzzleY, muzzleZ + p.muzzleLength / 2],
      scale: [p.muzzleRadius * 0.3, p.muzzleRadius * 0.3, p.muzzleRadius * 0.3],
    },
    eyes: {
      left: { position: [-eyeX, eyeY, eyeZ], radius: eyeRadius },
      right: { position: [eyeX, eyeY, eyeZ], radius: eyeRadius },
    },
    ears: {
      left: {
        position: [-earX, earY, earZ],
        rotation: [0, 0, EAR_TILT_RADIANS],
        scale: earScaleVector,
      },
      right: {
        position: [earX, earY, earZ],
        rotation: [0, 0, -EAR_TILT_RADIANS],
        scale: earScaleVector,
      },
    },
    legs: [-1, 1].flatMap((side) =>
      [1, -1].map(
        (end): PartTransform => ({
          position: [side * p.bodyRadius * 0.55, p.legLength / 2, end * p.bodyLength * 0.6],
          scale: [p.legRadius, p.legLength, p.legRadius],
        }),
      ),
    ),
    chest: {
      position: [0, bodyY - p.bodyRadius * 0.15, p.bodyLength * 0.78],
      scale: [p.bodyRadius * 0.55, p.bodyRadius * 0.5, p.bodyLength * 0.3],
    },
    tail: {
      pivot: [0, bodyY + p.bodyRadius * 0.25, -p.bodyLength * 0.9],
      rotationX: -p.tailDrop,
      position: [0, 0, -p.tailLength * 0.8],
      scale: [p.tailRadius, p.tailRadius, p.tailLength],
      tip: {
        position: [0, 0, -p.tailLength * 1.55],
        scale: [p.tailRadius * 0.7, p.tailRadius * 0.7, p.tailLength * 0.4],
      },
    },
  };
}
