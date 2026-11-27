import { brandColors, colors } from '../colors';
import { sizes } from '../sizes';
import { spacing } from '../spacing';
import { typography } from '../typography';
import { theme } from '../index';

describe('design tokens', () => {
  it('derives the brand palette from the FIDUVI fox reference', () => {
    expect(brandColors.orange500).toBe('#F36B2B');
    expect(brandColors.teal500).toBe('#19A595');
    expect(brandColors.cream100).toBe('#F7E7D9');
    expect(brandColors.brown900).toBe('#4A2E24');
  });

  it('defines every semantic color role', () => {
    const roles = [
      'primary',
      'onPrimary',
      'secondary',
      'background',
      'surface',
      'textPrimary',
      'textSecondary',
      'border',
      'success',
      'warning',
      'danger',
      'info',
    ];
    roles.forEach((role) => expect(colors).toHaveProperty(role));
    Object.values(colors).forEach((value) => expect(value).toMatch(/^#[0-9A-F]{6}$/));
  });

  it('uses a 4 pt spacing scale', () => {
    expect(spacing).toEqual({ xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 });
    Object.values(spacing).forEach((value) => {
      expect(value).toBeGreaterThan(0);
      expect(value % 4).toBe(0);
    });
  });

  it('defines the typography scale with line heights larger than font sizes', () => {
    expect(Object.keys(typography)).toEqual(['display', 'title', 'subtitle', 'body', 'label', 'caption']);
    Object.values(typography).forEach((style) => {
      expect(style.lineHeight).toBeGreaterThan(style.fontSize);
    });
  });

  it('sets the minimum touch target to 44 pt', () => {
    expect(sizes.touchTarget).toBe(44);
  });

  it('exposes a frozen theme object', () => {
    expect(Object.isFrozen(theme)).toBe(true);
    expect(theme.colors).toBe(colors);
  });
});
