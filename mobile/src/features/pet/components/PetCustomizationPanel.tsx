import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { colors, typography } from '@/theme';

import { PET_COLORS, switchSpecies } from '../domain/petConfig';
import type { PetConfig } from '../domain/petConfig';
import type { EarSize, EyeSize } from '../domain/petSpecies';
import { ColorPicker } from './ColorPicker';
import { OptionToggle } from './OptionToggle';
import { SpeciesSelector } from './SpeciesSelector';

const MAX_PANEL_HEIGHT_RATIO = 0.45;

export const EYE_SIZE_OPTIONS: readonly { value: EyeSize; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Large' },
];

export const EAR_SIZE_OPTIONS: readonly { value: EarSize; label: string }[] = [
  { value: 'small', label: 'Small' },
  { value: 'large', label: 'Large' },
];

type PetCustomizationPanelProps = {
  config: PetConfig;
  onChange: (config: PetConfig) => void;
};

/** Every control applies its change immediately through `onChange`; it never owns the config. */
export function PetCustomizationPanel({
  config,
  onChange,
}: PetCustomizationPanelProps): React.JSX.Element {
  const { height } = useWindowDimensions();

  return (
    <ScrollView
      style={[styles.panel, { maxHeight: height * MAX_PANEL_HEIGHT_RATIO }]}
      contentContainerStyle={styles.content}
    >
      <SpeciesSelector
        selectedSpeciesId={config.speciesId}
        onSelect={(speciesId) => onChange(switchSpecies(config, speciesId))}
      />
      <View style={styles.group}>
        <Text style={styles.groupLabel}>Body color</Text>
        <ColorPicker
          label="Body"
          colors={PET_COLORS}
          selectedColor={config.bodyColor}
          onSelect={(bodyColor) => onChange({ ...config, bodyColor })}
        />
      </View>
      <View style={styles.group}>
        <Text style={styles.groupLabel}>Eye color</Text>
        <ColorPicker
          label="Eye"
          colors={PET_COLORS}
          selectedColor={config.eyeColor}
          onSelect={(eyeColor) => onChange({ ...config, eyeColor })}
        />
      </View>
      <OptionToggle
        label="Eye size"
        options={EYE_SIZE_OPTIONS}
        selected={config.eyeSize}
        onSelect={(eyeSize) => onChange({ ...config, eyeSize })}
      />
      <OptionToggle
        label="Ear size"
        options={EAR_SIZE_OPTIONS}
        selected={config.earSize}
        onSelect={(earSize) => onChange({ ...config, earSize })}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  content: { padding: 16, gap: 14 },
  group: { alignItems: 'center', gap: 6 },
  groupLabel: { ...typography.label, color: colors.textPrimary },
});
