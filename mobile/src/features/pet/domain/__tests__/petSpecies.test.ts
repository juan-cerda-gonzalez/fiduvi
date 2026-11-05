import { isPetColor } from '../petConfig';
import {
  PET_SPECIES,
  SPECIES_IDS,
  getSpeciesDefinition,
  hasProceduralProportions,
  isSpeciesId,
} from '../petSpecies';
import type { PetSpeciesDefinition } from '../petSpecies';

describe('petSpecies', () => {
  it('defines exactly the wolf and fox species', () => {
    expect([...SPECIES_IDS].sort()).toEqual(['fox', 'wolf']);
  });

  it.each(SPECIES_IDS)('keys the %s definition by its own id', (speciesId) => {
    expect(PET_SPECIES[speciesId].id).toBe(speciesId);
    expect(PET_SPECIES[speciesId].label.length).toBeGreaterThan(0);
  });

  describe('getSpeciesDefinition', () => {
    it.each(SPECIES_IDS)('returns the definition for %s', (speciesId) => {
      expect(getSpeciesDefinition(speciesId)).toBe(PET_SPECIES[speciesId]);
    });
  });

  describe('isSpeciesId', () => {
    it('accepts known species ids', () => {
      SPECIES_IDS.forEach((speciesId) => expect(isSpeciesId(speciesId)).toBe(true));
    });

    it('rejects unknown values', () => {
      expect(isSpeciesId('cat')).toBe(false);
      expect(isSpeciesId(undefined)).toBe(false);
      expect(isSpeciesId(42)).toBe(false);
    });
  });

  describe.each(SPECIES_IDS)('%s definition', (speciesId) => {
    const definition = PET_SPECIES[speciesId];

    it('has default option values contained in the supported values', () => {
      expect(definition.supported.eyeSize).toContain(definition.defaults.eyeSize);
      expect(definition.supported.earSize).toContain(definition.defaults.earSize);
    });

    it('supports both sizes for eyes and ears', () => {
      expect(definition.supported.eyeSize).toEqual(['normal', 'large']);
      expect(definition.supported.earSize).toEqual(['small', 'large']);
    });

    it('uses palette colors as default body and eye colors', () => {
      expect(isPetColor(definition.defaults.bodyColor)).toBe(true);
      expect(isPetColor(definition.defaults.eyeColor)).toBe(true);
    });

    it('has only positive proportions', () => {
      Object.values(definition.proportions).forEach((value) => expect(value).toBeGreaterThan(0));
    });
  });

  it('differs between wolf and fox in muzzle, ear and tail proportions', () => {
    const wolf = PET_SPECIES.wolf.proportions;
    const fox = PET_SPECIES.fox.proportions;
    expect(fox.muzzleLength).not.toBe(wolf.muzzleLength);
    expect(fox.muzzleRadius).not.toBe(wolf.muzzleRadius);
    expect(fox.earHeight).not.toBe(wolf.earHeight);
    expect(fox.tailLength).not.toBe(wolf.tailLength);
    expect(fox.tailRadius).not.toBe(wolf.tailRadius);
  });

  it('gives the fox a narrower muzzle and taller ears than the wolf', () => {
    expect(PET_SPECIES.fox.proportions.muzzleRadius).toBeLessThan(
      PET_SPECIES.wolf.proportions.muzzleRadius,
    );
    expect(PET_SPECIES.fox.proportions.earHeight).toBeGreaterThan(
      PET_SPECIES.wolf.proportions.earHeight,
    );
  });

  it('uses the FIDUVI reference colors as fox defaults', () => {
    expect(PET_SPECIES.fox.defaults.bodyColor).toBe('#F36B2B');
    expect(PET_SPECIES.fox.defaults.eyeColor).toBe('#19A595');
  });

  it('keeps the wolf defaults of PET-002', () => {
    expect(PET_SPECIES.wolf.defaults).toEqual({
      bodyColor: '#54A0FF',
      eyeColor: '#FECA57',
      eyeSize: 'normal',
      earSize: 'small',
    });
  });

  it('defines the fixed light tail tip accent for the fox', () => {
    expect(PET_SPECIES.fox.accentColors?.tailTip).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });

  describe('GLB-only definitions', () => {
    const glbOnlyDefinition: PetSpeciesDefinition = {
      id: 'wolf',
      label: 'Wolf',
      defaults: PET_SPECIES.wolf.defaults,
      supported: PET_SPECIES.wolf.supported,
    };

    it('is valid without proportions or accent colors', () => {
      expect(glbOnlyDefinition.defaults.eyeSize).toBe('normal');
      expect(hasProceduralProportions(glbOnlyDefinition)).toBe(false);
    });

    it('reports proportions for the procedural wolf and fox', () => {
      SPECIES_IDS.forEach((speciesId) =>
        expect(hasProceduralProportions(PET_SPECIES[speciesId])).toBe(true),
      );
    });
  });
});
