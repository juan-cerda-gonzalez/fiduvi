import { StyleSheet, Text } from 'react-native';
import type { TextProps } from 'react-native';

import { MAX_FONT_SIZE_MULTIPLIER, colors, typography } from '@/theme';
import type { ColorRole, TypographyVariant } from '@/theme';

type AppTextProps = TextProps & {
  variant?: TypographyVariant;
  color?: ColorRole;
  align?: 'left' | 'center' | 'right';
};

/** Text with the design-system typography. Scales with the system font size. */
export function AppText({
  variant = 'body',
  color = 'textPrimary',
  align,
  style,
  maxFontSizeMultiplier = MAX_FONT_SIZE_MULTIPLIER,
  ...textProps
}: AppTextProps): React.JSX.Element {
  return (
    <Text
      {...textProps}
      allowFontScaling
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[typography[variant], { color: colors[color] }, align ? styles[align] : null, style]}
    />
  );
}

const styles = StyleSheet.create({
  left: { textAlign: 'left' },
  center: { textAlign: 'center' },
  right: { textAlign: 'right' },
});
