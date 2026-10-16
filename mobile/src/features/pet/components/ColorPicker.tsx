import { Pressable, StyleSheet, View } from 'react-native';

import type { PetColor } from '../domain/petConfig';

const SWATCH_SIZE = 44;

type ColorPickerProps = {
  colors: readonly PetColor[];
  selectedColor: string;
  onSelect: (hex: string) => void;
};

export function ColorPicker({
  colors,
  selectedColor,
  onSelect,
}: ColorPickerProps): React.JSX.Element {
  return (
    <View style={styles.row}>
      {colors.map((color) => {
        const isSelected = color.hex === selectedColor;
        return (
          <Pressable
            key={color.hex}
            accessibilityRole="button"
            accessibilityLabel={`${color.name} color`}
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelect(color.hex)}
            style={[
              styles.swatch,
              { backgroundColor: color.hex },
              isSelected ? styles.swatchSelected : null,
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  swatch: {
    width: SWATCH_SIZE,
    height: SWATCH_SIZE,
    borderRadius: SWATCH_SIZE / 2,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  swatchSelected: { borderColor: '#1F2937' },
});
