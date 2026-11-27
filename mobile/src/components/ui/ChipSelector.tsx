import type { ComponentRef, Ref } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, sizes, spacing } from '@/theme';

import { AppIcon } from './AppIcon';
import { AppText } from './AppText';

export type ChipOption<Value extends string> = {
  readonly value: Value;
  readonly label: string;
};

type ChipSelectorProps<Value extends string> = {
  label: string;
  options: readonly ChipOption<Value>[];
  selectedValue: Value | null;
  onSelect: (value: Value) => void;
  errorMessage?: string;
  /** Ref of the option group, used to move accessibility focus to it. */
  containerRef?: Ref<ComponentRef<typeof View>>;
};

/** Single-choice chips. Selection is shown by a check icon and a thicker border, not color alone. */
export function ChipSelector<Value extends string>({
  label,
  options,
  selectedValue,
  onSelect,
  errorMessage,
  containerRef,
}: ChipSelectorProps<Value>): React.JSX.Element {
  return (
    <View style={styles.container}>
      <AppText variant="label">{label}</AppText>
      <View ref={containerRef} style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((option) => {
          const isSelected = option.value === selectedValue;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              accessibilityHint={errorMessage}
              accessibilityState={{ selected: isSelected }}
              onPress={() => onSelect(option.value)}
              style={[styles.chip, isSelected ? styles.chipSelected : null]}
            >
              {isSelected ? <AppIcon name="check" size="sm" color="primary" testID="chip-selected-check" /> : null}
              <AppText variant="label" color={isSelected ? 'primary' : 'textPrimary'}>
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      {errorMessage ? (
        <AppText variant="caption" color="danger">
          {errorMessage}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: sizes.touchTarget,
    minWidth: sizes.touchTarget,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: sizes.borderWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    borderWidth: sizes.borderWidthSelected,
    borderColor: colors.primary,
    backgroundColor: colors.surfaceMuted,
  },
});
