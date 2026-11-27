import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

import { colors, sizes } from '@/theme';
import type { ColorRole, IconSize } from '@/theme';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

/** Closed set of app icons. Add a name here before using a new glyph. */
const ICON_GLYPHS = {
  home: 'home-outline',
  homeActive: 'home',
  training: 'barbell-outline',
  trainingActive: 'barbell',
  nutrition: 'nutrition-outline',
  nutritionActive: 'nutrition',
  progress: 'stats-chart-outline',
  progressActive: 'stats-chart',
  add: 'add',
  close: 'close',
  meal: 'restaurant-outline',
  workout: 'barbell-outline',
  water: 'water-outline',
  weight: 'scale-outline',
  activity: 'walk-outline',
  settings: 'settings-outline',
  pet: 'paw-outline',
  chevronRight: 'chevron-forward',
  back: 'chevron-back',
  alert: 'alert-circle-outline',
  empty: 'file-tray-outline',
  check: 'checkmark',
  success: 'checkmark-circle',
} as const satisfies Record<string, IoniconName>;

export type AppIconName = keyof typeof ICON_GLYPHS;

type AppIconProps = {
  name: AppIconName;
  size?: IconSize;
  color?: ColorRole;
  /** When omitted the icon is decorative and hidden from assistive technologies. */
  accessibilityLabel?: string;
  testID?: string;
};

export function AppIcon({
  name,
  size = 'md',
  color = 'textPrimary',
  accessibilityLabel,
  testID,
}: AppIconProps): React.JSX.Element {
  const isDecorative = accessibilityLabel === undefined;
  return (
    <Ionicons
      name={ICON_GLYPHS[name]}
      size={sizes.icon[size]}
      color={colors[color]}
      testID={testID}
      accessible={!isDecorative}
      accessibilityRole={isDecorative ? undefined : 'image'}
      accessibilityLabel={accessibilityLabel}
      importantForAccessibility={isDecorative ? 'no-hide-descendants' : 'yes'}
    />
  );
}
