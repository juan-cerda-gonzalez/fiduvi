import { brandColors, colors } from './colors';
import { elevation, sizes } from './sizes';
import { radius, spacing } from './spacing';
import { MAX_FONT_SIZE_MULTIPLIER, typography } from './typography';

export { brandColors, colors } from './colors';
export type { ColorRole } from './colors';
export { contrastRatio, relativeLuminance } from './contrast';
export { elevation, sizes } from './sizes';
export type { IconSize } from './sizes';
export { radius, spacing } from './spacing';
export type { SpacingToken } from './spacing';
export { MAX_FONT_SIZE_MULTIPLIER, typography } from './typography';
export type { TypographyVariant } from './typography';

export const theme = Object.freeze({
  brandColors,
  colors,
  typography,
  spacing,
  radius,
  sizes,
  elevation,
  maxFontSizeMultiplier: MAX_FONT_SIZE_MULTIPLIER,
});

export type Theme = typeof theme;

/**
 * Returns the app theme. Light only in UX-002; components read the theme through this hook
 * so a dark theme can be added later without changing call sites.
 */
export function useTheme(): Theme {
  return theme;
}
