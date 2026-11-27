import { Pressable, StyleSheet } from 'react-native';

import { sizes, spacing } from '@/theme';

import { AppIcon } from '../ui/AppIcon';
import { AppText } from '../ui/AppText';
import type { TabItemConfig } from './tabConfig';

type TabBarItemProps = {
  config: TabItemConfig;
  isFocused: boolean;
  onPress: () => void;
};

export function TabBarItem({ config, isFocused, onPress }: TabBarItemProps): React.JSX.Element {
  const contentColor = isFocused ? 'primary' : 'textSecondary';
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={config.label}
      accessibilityState={{ selected: isFocused }}
      onPress={onPress}
      style={styles.item}
    >
      <AppIcon name={isFocused ? config.activeIcon : config.icon} color={contentColor} />
      <AppText variant="caption" color={contentColor} numberOfLines={1} style={isFocused ? styles.focusedLabel : null}>
        {config.label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    flex: 1,
    minHeight: sizes.touchTarget,
    minWidth: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  focusedLabel: { fontWeight: '700' },
});
