import { brandColors } from '../colors';
import { contrastRatio, relativeLuminance } from '../contrast';
import { CONTRAST_PAIRS, MIN_CONTRAST_BY_USAGE, meetsContrast } from '../contrastPairs';

describe('contrast', () => {
  it('computes the WCAG relative luminance of black and white', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#FFFFFF')).toBe(1);
  });

  it('computes 21:1 for black on white, in either order', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 5);
  });

  it('computes about 3.0:1 for the brand orange on white', () => {
    expect(contrastRatio(brandColors.orange500, '#FFFFFF')).toBeCloseTo(3.0, 1);
  });

  it('rejects a value that is not a 6-digit hex color', () => {
    expect(() => relativeLuminance('red')).toThrow('Invalid hex color');
  });
});

describe('declared contrast pairs', () => {
  it('declares at least one pair for each usage', () => {
    const usages = new Set(CONTRAST_PAIRS.map((pair) => pair.usage));
    expect(usages).toEqual(new Set(['normalText', 'largeText', 'ui']));
  });

  it('uses the WCAG 2.1 AA thresholds', () => {
    expect(MIN_CONTRAST_BY_USAGE).toEqual({ normalText: 4.5, largeText: 3, ui: 3 });
  });

  it.each(CONTRAST_PAIRS.map((pair) => [pair.name, pair] as const))(
    '%s meets its minimum contrast',
    (_name, pair) => {
      expect(contrastRatio(pair.foreground, pair.background)).toBeGreaterThanOrEqual(
        MIN_CONTRAST_BY_USAGE[pair.usage],
      );
    },
  );

  it('fails the brand orange as normal text on white', () => {
    expect(
      meetsContrast({
        name: 'brand orange on white',
        foreground: brandColors.orange500,
        background: '#FFFFFF',
        usage: 'normalText',
      }),
    ).toBe(false);
  });
});
