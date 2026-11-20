import {
  DEFAULT_SPECIES_ID,
  PET_COLORS,
  createDefaultPetConfig,
  isPetColor,
  switchSpecies,
} from '../petConfig';
import type { PetConfig } from '../petConfig';
import { PET_SPECIES, SPECIES_IDS } from '../petSpecies';

describe('petConfig', () => {
  it('exposes the approved palette in order, with the FIDUVI reference colors last', () => {
    expect(PET_COLORS.map((color) => color.hex)).toEqual([
      '#FF6B6B',
      '#FF9F43',
      '#FECA57',
      '#1DD1A1',
      '#54A0FF',
      '#A55EEA',
      '#F36B2B',
      '#19A595',
    ]);
  });

  it('gives every palette color a non-empty name and a unique hex value', () => {
    const hexValues = PET_COLORS.map((color) => color.hex);
    expect(new Set(hexValues).size).toBe(hexValues.length);
    PET_COLORS.forEach((color) => expect(color.name.length).toBeGreaterThan(0));
  });

  it('accepts every palette color', () => {
    PET_COLORS.forEach((color) => expect(isPetColor(color.hex)).toBe(true));
  });

  it('rejects values that are not in the palette', () => {
    expect(isPetColor('#000000')).toBe(false);
    expect(isPetColor('red')).toBe(false);
    expect(isPetColor('')).toBe(false);
  });

  it('uses wolf as the default species', () => {
    expect(DEFAULT_SPECIES_ID).toBe('wolf');
  });

  describe('createDefaultPetConfig', () => {
    it.each(SPECIES_IDS)('contains the %s species id and its definition defaults', (speciesId) => {
      const defaults = PET_SPECIES[speciesId].defaults;
      expect(createDefaultPetConfig(speciesId)).toEqual({ speciesId, ...defaults });
    });

    it.each(SPECIES_IDS)('uses palette colors for body and eyes of %s', (speciesId) => {
      const config = createDefaultPetConfig(speciesId);
      expect(isPetColor(config.bodyColor)).toBe(true);
      expect(isPetColor(config.eyeColor)).toBe(true);
    });
  });

  describe('switchSpecies', () => {
    const customizedWolf: PetConfig = {
      speciesId: 'wolf',
      bodyColor: '#A55EEA',
      eyeColor: '#FF6B6B',
      eyeSize: 'large',
      earSize: 'large',
    };

    it('changes only the species id and keeps every customization', () => {
      expect(switchSpecies(customizedWolf, 'fox')).toEqual({ ...customizedWolf, speciesId: 'fox' });
    });

    it('keeps the body color even when it equals the default of the current species', () => {
      const untouchedWolf = createDefaultPetConfig('wolf');
      expect(switchSpecies(untouchedWolf, 'fox').bodyColor).toBe(untouchedWolf.bodyColor);
    });

    it('returns an equal configuration when switching to the same species', () => {
      expect(switchSpecies(customizedWolf, 'wolf')).toEqual(customizedWolf);
    });

    it('does not mutate the input configuration', () => {
      const snapshot = { ...customizedWolf };
      switchSpecies(customizedWolf, 'fox');
      expect(customizedWolf).toEqual(snapshot);
    });
  });
});
