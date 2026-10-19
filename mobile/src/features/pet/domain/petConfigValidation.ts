import { DEFAULT_SPECIES_ID, createDefaultPetConfig } from './petConfig';
import type { PetConfig } from './petConfig';
import { isHexColor } from './petPalette';
import { PET_SPECIES, isSpeciesId } from './petSpecies';

export type PetConfigIssueReason =
  | 'invalid-input'
  | 'unknown-species'
  | 'invalid-color'
  | 'unsupported-value';

export type PetConfigIssue = {
  readonly field: keyof PetConfig;
  readonly reason: PetConfigIssueReason;
};

export type PetConfigValidationResult = {
  readonly config: PetConfig;
  readonly issues: readonly PetConfigIssue[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validates untrusted input and returns a complete, renderable configuration plus the issues found.
 * Invalid or unsupported values fall back to the species defaults; it never throws.
 */
export function validatePetConfig(input: unknown): PetConfigValidationResult {
  if (!isRecord(input)) {
    return {
      config: createDefaultPetConfig(DEFAULT_SPECIES_ID),
      issues: [{ field: 'speciesId', reason: 'invalid-input' }],
    };
  }

  const record: Record<string, unknown> = input;
  const issues: PetConfigIssue[] = [];

  const speciesId = isSpeciesId(record.speciesId) ? record.speciesId : DEFAULT_SPECIES_ID;
  if (!isSpeciesId(record.speciesId)) {
    issues.push({ field: 'speciesId', reason: 'unknown-species' });
  }

  const { defaults, supported } = PET_SPECIES[speciesId];

  function pickColor(field: 'bodyColor' | 'eyeColor'): string {
    const value = record[field];
    if (isHexColor(value)) {
      return value;
    }
    issues.push({ field, reason: 'invalid-color' });
    return defaults[field];
  }

  function pickOption<Field extends 'eyeSize' | 'earSize'>(
    field: Field,
  ): (typeof defaults)[Field] {
    const value = record[field];
    const supportedValues: readonly unknown[] = supported[field];
    if (supportedValues.includes(value)) {
      return value as (typeof defaults)[Field];
    }
    issues.push({ field, reason: 'unsupported-value' });
    return defaults[field];
  }

  const config: PetConfig = {
    speciesId,
    bodyColor: pickColor('bodyColor'),
    eyeColor: pickColor('eyeColor'),
    eyeSize: pickOption('eyeSize'),
    earSize: pickOption('earSize'),
  };

  return { config, issues };
}
