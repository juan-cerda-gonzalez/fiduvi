import { StyleSheet, TextInput, View } from 'react-native';
import type { ComponentRef, Ref } from 'react';
import type { KeyboardTypeOptions } from 'react-native';

import { MAX_FONT_SIZE_MULTIPLIER, colors, radius, sizes, spacing, typography } from '@/theme';

import { AppText } from './AppText';

export type TextFieldInputRef = ComponentRef<typeof TextInput>;

export type TextFieldProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  errorMessage?: string;
  hint?: string;
  placeholder?: string;
  multiline?: boolean;
  maxLength?: number;
  keyboardType?: KeyboardTypeOptions;
  /** Text shown after the input, e.g. a unit. */
  suffix?: string;
  inputRef?: Ref<TextFieldInputRef>;
  testID?: string;
};

/** Labeled input. The error is shown as text below the input and announced as the hint. */
export function TextField({
  label,
  value,
  onChangeText,
  errorMessage,
  hint,
  placeholder,
  multiline = false,
  maxLength,
  keyboardType,
  suffix,
  inputRef,
  testID,
}: TextFieldProps): React.JSX.Element {
  const hasError = errorMessage !== undefined && errorMessage.length > 0;
  return (
    <View style={styles.container}>
      <AppText variant="label">{label}</AppText>
      <View style={styles.row}>
        <TextInput
          ref={inputRef}
          accessibilityLabel={label}
          accessibilityHint={hasError ? errorMessage : hint}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          multiline={multiline}
          maxLength={maxLength}
          keyboardType={keyboardType}
          allowFontScaling
          maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
          testID={testID}
          style={[
            styles.input,
            multiline ? styles.multiline : null,
            { borderColor: hasError ? colors.danger : colors.border },
          ]}
        />
        {suffix ? (
          <AppText variant="body" color="textSecondary">
            {suffix}
          </AppText>
        ) : null}
      </View>
      {hasError ? (
        <AppText variant="caption" color="danger">
          {errorMessage}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: {
    ...typography.body,
    flex: 1,
    minHeight: sizes.touchTarget,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: sizes.borderWidth,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    color: colors.textPrimary,
  },
  multiline: { minHeight: sizes.touchTarget * 2, textAlignVertical: 'top' },
});
