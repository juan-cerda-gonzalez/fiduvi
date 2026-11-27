import { Pressable, StyleSheet } from 'react-native';

import { radius, sizes } from '@/theme';
import type { ColorRole, IconSize } from '@/theme';

import { AppIcon } from './AppIcon';
import type { AppIconName } from './AppIcon';

type IconButtonProps = {
  icon: AppIconName;
  accessibilityLabel: string;
  onPress: () => void;
  accessibilityHint?: string;
  size?: IconSize;
  color?: ColorRole;
  testID?: string;
};

/** Icon-only control; the accessibility label is mandatory because the icon has no text. */
export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  accessibilityHint,
  size = 'md',
  color = 'textPrimary',
  testID,
}: IconButtonProps): React.JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [styles.button, pressed ? styles.pressed : null]}
    >
      <AppIcon name={icon} size={size} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: sizes.touchTarget,
    minHeight: sizes.touchTarget,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
});
