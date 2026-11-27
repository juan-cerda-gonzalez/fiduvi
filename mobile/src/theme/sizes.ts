import type { ViewStyle } from 'react-native';

import { colors } from './colors';

export const sizes = {
  /** Minimum touch target (iOS HIG 44x44 pt). */
  touchTarget: 44,
  icon: { sm: 16, md: 24, lg: 32 },
  registerButton: 56,
  borderWidth: 1,
  borderWidthSelected: 2,
  progressBarHeight: 8,
} as const;

export type IconSize = keyof typeof sizes.icon;

/** Elevation levels: iOS shadow and Android elevation together. */
export const elevation = {
  none: {},
  low: {
    shadowColor: colors.backdrop,
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  high: {
    shadowColor: colors.backdrop,
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
} as const satisfies Record<string, ViewStyle>;
