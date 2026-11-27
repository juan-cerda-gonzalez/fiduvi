import type { BottomTabBarProps } from 'expo-router/tabs';
import { StyleSheet, View } from 'react-native';

import { colors, elevation, sizes, spacing } from '@/theme';

import { RegisterButton } from './RegisterButton';
import { TabBarItem } from './TabBarItem';
import { REGISTER_BUTTON_POSITION, TAB_CONFIG, isTabRouteName } from './tabConfig';

type AppTabBarProps = BottomTabBarProps & {
  onRegisterPress: () => void;
};

/** Bottom tab bar with the four sections and the central register button. */
export function AppTabBar({
  state,
  emitter,
  navigateToTab,
  insets,
  onRegisterPress,
}: AppTabBarProps): React.JSX.Element {
  const items = state.routes.flatMap((route, index) => {
    if (!isTabRouteName(route.name)) {
      return [];
    }
    const isFocused = index === state.index;
    const onPress = (): void => {
      const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!isFocused && !event.defaultPrevented) {
        navigateToTab(route.key);
      }
    };
    return [<TabBarItem key={route.key} config={TAB_CONFIG[route.name]} isFocused={isFocused} onPress={onPress} />];
  });

  return (
    <View
      testID="app-tab-bar"
      accessibilityRole="tablist"
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}
    >
      {items.slice(0, REGISTER_BUTTON_POSITION)}
      <RegisterButton onPress={onRegisterPress} />
      {items.slice(REGISTER_BUTTON_POSITION)}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: colors.surface,
    borderTopWidth: sizes.borderWidth,
    borderTopColor: colors.divider,
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.xs,
    ...elevation.low,
  },
});
