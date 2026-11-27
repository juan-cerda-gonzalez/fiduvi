import { StyleSheet, Text, View } from 'react-native';

import { colors, typography } from '@/theme';

import { SegmentedControl } from './SegmentedControl';

type ToggleOption<Value extends string> = {
  value: Value;
  label: string;
};

type OptionToggleProps<Value extends string> = {
  label: string;
  options: readonly ToggleOption<Value>[];
  selected: Value;
  onSelect: (value: Value) => void;
};

export function OptionToggle<Value extends string>({
  label,
  options,
  selected,
  onSelect,
}: OptionToggleProps<Value>): React.JSX.Element {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <SegmentedControl
        options={options.map((option) => ({
          ...option,
          accessibilityLabel: `${label}: ${option.label}`,
        }))}
        selected={selected}
        onSelect={onSelect}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: 6 },
  label: { ...typography.label, color: colors.textPrimary },
});
