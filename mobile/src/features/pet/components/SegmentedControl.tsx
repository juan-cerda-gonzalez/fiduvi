import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, sizes, typography } from '@/theme';

const MIN_TOUCH_TARGET = sizes.touchTarget;

export type SegmentedOption<Value extends string> = {
  value: Value;
  label: string;
  accessibilityLabel: string;
};

type SegmentedControlProps<Value extends string> = {
  options: readonly SegmentedOption<Value>[];
  selected: Value;
  onSelect: (value: Value) => void;
};

/** Row of mutually exclusive buttons. Shared by the species selector and the option toggles. */
export function SegmentedControl<Value extends string>({
  options,
  selected,
  onSelect,
}: SegmentedControlProps<Value>): React.JSX.Element {
  return (
    <View style={styles.row}>
      {options.map((option) => {
        const isSelected = option.value === selected;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityLabel={option.accessibilityLabel}
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelect(option.value)}
            style={[styles.segment, isSelected ? styles.segmentSelected : null]}
          >
            <Text style={[styles.text, isSelected ? styles.textSelected : null]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  segment: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: colors.textPrimary,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentSelected: { backgroundColor: colors.textPrimary },
  text: { ...typography.label, color: colors.textPrimary },
  textSelected: { color: colors.surface },
});
