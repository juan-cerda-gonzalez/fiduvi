import { createDefaultPetConfig } from '../petConfig';
import type { PetConfig } from '../petConfig';
import { validatePetConfig } from '../petConfigValidation';

const validFox: PetConfig = {
  speciesId: 'fox',
  bodyColor: '#A55EEA',
  eyeColor: '#FF6B6B',
  eyeSize: 'large',
  earSize: 'large',
};

describe('validatePetConfig', () => {
  it('returns a valid configuration unchanged with no issues', () => {
    const result = validatePetConfig(validFox);
    expect(result.config).toEqual(validFox);
    expect(result.issues).toEqual([]);
  });

  it('falls back to the default species when the species id is unknown', () => {
    const result = validatePetConfig({ ...validFox, speciesId: 'dragon' });
    expect(result.config.speciesId).toBe('wolf');
    expect(result.issues).toContainEqual({ field: 'speciesId', reason: 'unknown-species' });
  });

  it('uses the species defaults for the remaining fields when the species id is unknown', () => {
    const result = validatePetConfig({ speciesId: 'dragon' });
    expect(result.config).toEqual(createDefaultPetConfig('wolf'));
  });

  it.each(['red', '#FFF', '#GGGGGG', '', '#1234567', 42, null])(
    'falls back to the species default body color for %p',
    (invalidColor) => {
      const result = validatePetConfig({ ...validFox, bodyColor: invalidColor });
      expect(result.config.bodyColor).toBe(createDefaultPetConfig('fox').bodyColor);
      expect(result.issues).toContainEqual({ field: 'bodyColor', reason: 'invalid-color' });
    },
  );

  it('falls back to the species default eye color when it is invalid', () => {
    const result = validatePetConfig({ ...validFox, eyeColor: 'blue' });
    expect(result.config.eyeColor).toBe(createDefaultPetConfig('fox').eyeColor);
    expect(result.issues).toContainEqual({ field: 'eyeColor', reason: 'invalid-color' });
  });

  it('falls back to the species default when an option value is unsupported', () => {
    const result = validatePetConfig({ ...validFox, eyeSize: 'huge', earSize: 'normal' });
    expect(result.config.eyeSize).toBe(createDefaultPetConfig('fox').eyeSize);
    expect(result.config.earSize).toBe(createDefaultPetConfig('fox').earSize);
    expect(result.issues).toContainEqual({ field: 'eyeSize', reason: 'unsupported-value' });
    expect(result.issues).toContainEqual({ field: 'earSize', reason: 'unsupported-value' });
  });

  it('keeps the valid fields when only one field is invalid', () => {
    const result = validatePetConfig({ ...validFox, eyeSize: 'huge' });
    expect(result.config).toEqual({ ...validFox, eyeSize: 'normal' });
    expect(result.issues).toHaveLength(1);
  });

  it.each([null, undefined, 42, 'wolf', [], {}])(
    'returns a complete default configuration for malformed input %p without throwing',
    (input) => {
      expect(() => validatePetConfig(input)).not.toThrow();
      const result = validatePetConfig(input);
      expect(result.config).toEqual(createDefaultPetConfig('wolf'));
      expect(result.issues.length).toBeGreaterThan(0);
    },
  );

  it('reports missing fields as issues and fills them with species defaults', () => {
    const result = validatePetConfig({ speciesId: 'fox' });
    expect(result.config).toEqual(createDefaultPetConfig('fox'));
    expect(result.issues.map((issue) => issue.field).sort()).toEqual([
      'bodyColor',
      'earSize',
      'eyeColor',
      'eyeSize',
    ]);
  });

  it('does not mutate the input', () => {
    const input = { ...validFox, bodyColor: 'red' };
    const snapshot = { ...input };
    validatePetConfig(input);
    expect(input).toEqual(snapshot);
  });
});
