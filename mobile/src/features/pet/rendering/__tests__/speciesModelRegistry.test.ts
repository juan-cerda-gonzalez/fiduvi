import { DEFAULT_SPECIES_ID } from '../../domain/petConfig';
import { PET_SPECIES, SPECIES_IDS } from '../../domain/petSpecies';
import { SPECIES_MODELS, getSpeciesModel } from '../speciesModelRegistry';

describe('speciesModelRegistry', () => {
  it.each(SPECIES_IDS)('registers a model for the defined species %s', (speciesId) => {
    expect(typeof SPECIES_MODELS[speciesId]).toBe('function');
    expect(getSpeciesModel(speciesId)).toBe(SPECIES_MODELS[speciesId]);
  });

  it('registers no model for a species without a definition', () => {
    expect(Object.keys(SPECIES_MODELS).sort()).toEqual(Object.keys(PET_SPECIES).sort());
  });

  it('returns the default species model for an unregistered species id without throwing', () => {
    expect(() => getSpeciesModel('dragon')).not.toThrow();
    expect(getSpeciesModel('dragon')).toBe(SPECIES_MODELS[DEFAULT_SPECIES_ID]);
  });

  it('registers a different model for each species', () => {
    expect(SPECIES_MODELS.wolf).not.toBe(SPECIES_MODELS.fox);
  });
});
