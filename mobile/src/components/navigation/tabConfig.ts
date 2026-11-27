import { strings } from '@/i18n/es';

import type { AppIconName } from '../ui/AppIcon';

export type TabRouteName = 'index' | 'training' | 'nutrition' | 'progress';

export type TabItemConfig = {
  readonly label: string;
  readonly icon: AppIconName;
  readonly activeIcon: AppIconName;
};

/** Labels and icons of the four tabs, keyed by the `(tabs)` route file name. */
export const TAB_CONFIG: Readonly<Record<TabRouteName, TabItemConfig>> = {
  index: { label: strings.tabs.home, icon: 'home', activeIcon: 'homeActive' },
  training: { label: strings.tabs.training, icon: 'training', activeIcon: 'trainingActive' },
  nutrition: { label: strings.tabs.nutrition, icon: 'nutrition', activeIcon: 'nutritionActive' },
  progress: { label: strings.tabs.progress, icon: 'progress', activeIcon: 'progressActive' },
};

/** The register button is inserted after this many tabs (between Entrenar and Nutrición). */
export const REGISTER_BUTTON_POSITION = 2;

export function isTabRouteName(name: string): name is TabRouteName {
  return Object.prototype.hasOwnProperty.call(TAB_CONFIG, name);
}
