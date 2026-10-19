import { DEFAULT_PET_CONFIG, PET_COLORS, isPetColor } from '../petConfig';

describe('petConfig', () => {
  it('exposes the approved palette of six colors in order', () => {
    expect(PET_COLORS.map((color) => color.hex)).toEqual([
      '#FF6B6B',
      '#FF9F43',
      '#FECA57',
      '#1DD1A1',
      '#54A0FF',
      '#A55EEA',
    ]);
  });

  it('gives every palette color a non-empty name and a unique hex value', () => {
    const hexValues = PET_COLORS.map((color) => color.hex);
    expect(new Set(hexValues).size).toBe(hexValues.length);
    PET_COLORS.forEach((color) => expect(color.name.length).toBeGreaterThan(0));
  });

  it('uses a palette color as the default body color', () => {
    expect(isPetColor(DEFAULT_PET_CONFIG.bodyColor)).toBe(true);
  });

  it('accepts every palette color', () => {
    PET_COLORS.forEach((color) => expect(isPetColor(color.hex)).toBe(true));
  });

  it('rejects values that are not in the palette', () => {
    expect(isPetColor('#000000')).toBe(false);
    expect(isPetColor('red')).toBe(false);
    expect(isPetColor('')).toBe(false);
  });
});
