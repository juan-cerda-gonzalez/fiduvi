import { PET_COLORS } from './petPalette';

export const SPECIES_IDS = ['wolf', 'fox'] as const;
export type SpeciesId = (typeof SPECIES_IDS)[number];

export const EYE_SIZES = ['normal', 'large'] as const;
export type EyeSize = (typeof EYE_SIZES)[number];

export const EAR_SIZES = ['small', 'large'] as const;
export type EarSize = (typeof EAR_SIZES)[number];

/** Plain numbers in scene units. Rendering turns them into geometries; domain never imports `three`. */
export type SpeciesProportions = {
  readonly bodyRadius: number;
  readonly bodyLength: number;
  readonly headRadius: number;
  readonly muzzleLength: number;
  readonly muzzleRadius: number;
  readonly earHeight: number;
  readonly earRadius: number;
  readonly tailLength: number;
  readonly tailRadius: number;
  /** Radians the tail hangs below horizontal. */
  readonly tailDrop: number;
  readonly legLength: number;
  readonly legRadius: number;
  readonly eyeRadius: number;
};

export type SpeciesDefaults = {
  readonly bodyColor: string;
  readonly eyeColor: string;
  readonly eyeSize: EyeSize;
  readonly earSize: EarSize;
};

export type SpeciesSupportedOptions = {
  readonly eyeSize: readonly EyeSize[];
  readonly earSize: readonly EarSize[];
};

/** Fixed secondary colors. They do not depend on the customization options. */
export type SpeciesAccentColors = {
  readonly tailTip?: string;
  readonly chest?: string;
};

/**
 * `proportions` and `accentColors` only describe the procedural (primitive) implementation.
 * A species backed only by a GLB model omits them: its shape and secondary colors are authored.
 */
export type PetSpeciesDefinition = {
  readonly id: SpeciesId;
  readonly label: string;
  readonly defaults: SpeciesDefaults;
  readonly supported: SpeciesSupportedOptions;
  readonly proportions?: SpeciesProportions;
  readonly accentColors?: SpeciesAccentColors;
};

export type ProceduralSpeciesDefinition = PetSpeciesDefinition & {
  readonly proportions: SpeciesProportions;
  readonly accentColors: SpeciesAccentColors;
};

export function hasProceduralProportions(
  definition: PetSpeciesDefinition,
): definition is ProceduralSpeciesDefinition {
  return definition.proportions !== undefined && definition.accentColors !== undefined;
}

const [, , YELLOW, , BLUE, , FIDUVI_ORANGE, FIDUVI_TEAL] = PET_COLORS.map((color) => color.hex);

export const PET_SPECIES: Readonly<Record<SpeciesId, ProceduralSpeciesDefinition>> = {
  wolf: {
    id: 'wolf',
    label: 'Wolf',
    defaults: { bodyColor: BLUE, eyeColor: YELLOW, eyeSize: 'normal', earSize: 'small' },
    supported: { eyeSize: EYE_SIZES, earSize: EAR_SIZES },
    proportions: {
      bodyRadius: 0.5,
      bodyLength: 1.0,
      headRadius: 0.38,
      muzzleLength: 0.55,
      muzzleRadius: 0.2,
      earHeight: 0.32,
      earRadius: 0.12,
      tailLength: 0.6,
      tailRadius: 0.14,
      tailDrop: 0.6,
      legLength: 0.5,
      legRadius: 0.1,
      eyeRadius: 0.05,
    },
    accentColors: {},
  },
  fox: {
    id: 'fox',
    label: 'Fox',
    defaults: { bodyColor: FIDUVI_ORANGE, eyeColor: FIDUVI_TEAL, eyeSize: 'normal', earSize: 'small' },
    supported: { eyeSize: EYE_SIZES, earSize: EAR_SIZES },
    proportions: {
      bodyRadius: 0.4,
      bodyLength: 0.85,
      headRadius: 0.33,
      muzzleLength: 0.5,
      muzzleRadius: 0.11,
      earHeight: 0.5,
      earRadius: 0.15,
      tailLength: 0.95,
      tailRadius: 0.2,
      tailDrop: 0.1,
      legLength: 0.42,
      legRadius: 0.07,
      eyeRadius: 0.05,
    },
    accentColors: { tailTip: '#F8FAFC', chest: '#F8FAFC' },
  },
};

export function isSpeciesId(value: unknown): value is SpeciesId {
  return typeof value === 'string' && (SPECIES_IDS as readonly string[]).includes(value);
}

export function getSpeciesDefinition(speciesId: SpeciesId): PetSpeciesDefinition {
  return PET_SPECIES[speciesId];
}
