import { Pressable, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { colors, elevation, radius, sizes, spacing } from '@/theme';

type CardProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** When set, the whole card is one accessible button. */
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
};

export function Card({
  children,
  style,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: CardProps): React.JSX.Element {
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        onPress={onPress}
        testID={testID}
        style={({ pressed }) => [styles.card, styles.pressable, pressed ? styles.pressed : null, style]}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View testID={testID} style={[styles.card, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: sizes.borderWidth,
    borderColor: colors.divider,
    ...elevation.low,
  },
  pressable: { minHeight: sizes.touchTarget },
  pressed: { opacity: 0.85 },
});
