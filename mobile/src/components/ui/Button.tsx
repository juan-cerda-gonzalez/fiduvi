import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, sizes, spacing } from '@/theme';
import type { ColorRole } from '@/theme';

import { AppIcon } from './AppIcon';
import type { AppIconName } from './AppIcon';
import { AppText } from './AppText';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: AppIconName;
  accessibilityHint?: string;
  testID?: string;
};

type VariantColors = { background: string; border: string; content: ColorRole };

const VARIANT_COLORS: Record<ButtonVariant, VariantColors> = {
  primary: { background: colors.primary, border: colors.primary, content: 'onPrimary' },
  secondary: { background: colors.surface, border: colors.primary, content: 'primary' },
  ghost: { background: 'transparent', border: 'transparent', content: 'primary' },
  destructive: { background: colors.danger, border: colors.danger, content: 'onPrimary' },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  accessibilityHint,
  testID,
}: ButtonProps): React.JSX.Element {
  const variantColors = VARIANT_COLORS[variant];
  const isInactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isInactive, busy: loading }}
      disabled={isInactive}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: variantColors.background, borderColor: variantColors.border },
        disabled ? styles.disabled : null,
        pressed && !isInactive ? styles.pressed : null,
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator testID="button-activity-indicator" color={colors[variantColors.content]} />
        ) : icon ? (
          <AppIcon name={icon} color={variantColors.content} size="sm" />
        ) : null}
        <AppText variant="label" color={variantColors.content}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: sizes.touchTarget,
    minWidth: sizes.touchTarget,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: sizes.borderWidthSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.85 },
});
