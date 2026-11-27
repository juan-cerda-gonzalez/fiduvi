import { Pressable, StyleSheet, View } from 'react-native';

import { strings } from '@/i18n/es';
import { colors, elevation, radius, sizes, spacing } from '@/theme';

import { AppIcon } from '../ui/AppIcon';
import { AppText } from '../ui/AppText';

type RegisterButtonProps = {
  onPress: () => void;
};

/** Central "+ Registrar" action of the tab bar. It opens the quick log menu and is never a tab. */
export function RegisterButton({ onPress }: RegisterButtonProps): React.JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={strings.register.buttonLabel}
      accessibilityHint={strings.register.buttonHint}
      onPress={onPress}
      style={styles.item}
    >
      {({ pressed }) => (
        <>
          <View style={[styles.circle, pressed ? styles.pressed : null]}>
            <AppIcon name="add" size="lg" color="onAccent" />
          </View>
          <AppText variant="caption" color="textPrimary" numberOfLines={1}>
            {strings.register.buttonLabel}
          </AppText>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    flex: 1,
    minHeight: sizes.touchTarget,
    minWidth: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.xs,
  },
  circle: {
    width: sizes.registerButton,
    height: sizes.registerButton,
    marginTop: -sizes.registerButton / 2,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    borderWidth: sizes.borderWidthSelected,
    borderColor: colors.onAccent,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.high,
  },
  pressed: { opacity: 0.85 },
});
