import { colors } from './colors';
import { contrastRatio } from './contrast';

export type ContrastUsage = 'normalText' | 'largeText' | 'ui';

export type ContrastPair = {
  readonly name: string;
  readonly foreground: string;
  readonly background: string;
  readonly usage: ContrastUsage;
};

/** WCAG 2.1 AA minimum ratios. */
export const MIN_CONTRAST_BY_USAGE: Readonly<Record<ContrastUsage, number>> = {
  normalText: 4.5,
  largeText: 3,
  ui: 3,
};

/** Every foreground/background combination the design system uses. Checked by a unit test. */
export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  { name: 'textPrimary on background', foreground: colors.textPrimary, background: colors.background, usage: 'normalText' },
  { name: 'textPrimary on surface', foreground: colors.textPrimary, background: colors.surface, usage: 'normalText' },
  { name: 'textPrimary on surfaceMuted', foreground: colors.textPrimary, background: colors.surfaceMuted, usage: 'normalText' },
  { name: 'textSecondary on background', foreground: colors.textSecondary, background: colors.background, usage: 'normalText' },
  { name: 'textSecondary on surface', foreground: colors.textSecondary, background: colors.surface, usage: 'normalText' },
  { name: 'textSecondary on surfaceMuted', foreground: colors.textSecondary, background: colors.surfaceMuted, usage: 'normalText' },
  { name: 'onPrimary on primary', foreground: colors.onPrimary, background: colors.primary, usage: 'normalText' },
  { name: 'primary on background', foreground: colors.primary, background: colors.background, usage: 'normalText' },
  { name: 'primary on surface', foreground: colors.primary, background: colors.surface, usage: 'normalText' },
  { name: 'onSecondary on secondary', foreground: colors.onSecondary, background: colors.secondary, usage: 'normalText' },
  { name: 'secondary on background', foreground: colors.secondary, background: colors.background, usage: 'normalText' },
  { name: 'onPrimary on danger', foreground: colors.onPrimary, background: colors.danger, usage: 'normalText' },
  { name: 'danger on surface', foreground: colors.danger, background: colors.surface, usage: 'normalText' },
  { name: 'danger on background', foreground: colors.danger, background: colors.background, usage: 'normalText' },
  { name: 'success on background', foreground: colors.success, background: colors.background, usage: 'normalText' },
  { name: 'warning on background', foreground: colors.warning, background: colors.background, usage: 'normalText' },
  { name: 'info on background', foreground: colors.info, background: colors.background, usage: 'normalText' },
  { name: 'textPrimary on accent (large)', foreground: colors.textPrimary, background: colors.accent, usage: 'largeText' },
  { name: 'onAccent icon on accent', foreground: colors.onAccent, background: colors.accent, usage: 'ui' },
  { name: 'border on surface', foreground: colors.border, background: colors.surface, usage: 'ui' },
  { name: 'border on background', foreground: colors.border, background: colors.background, usage: 'ui' },
  { name: 'secondary progress fill on surfaceMuted', foreground: colors.secondary, background: colors.surfaceMuted, usage: 'ui' },
];

export function meetsContrast(pair: ContrastPair): boolean {
  return contrastRatio(pair.foreground, pair.background) >= MIN_CONTRAST_BY_USAGE[pair.usage];
}
