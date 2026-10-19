import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ColorPicker, DEFAULT_PET_CONFIG, PET_COLORS, PetCanvas } from '@/features/pet';
import type { PetConfig } from '@/features/pet';

export default function HomeScreen(): React.JSX.Element {
  const [config, setConfig] = useState<PetConfig>(DEFAULT_PET_CONFIG);

  return (
    <View style={styles.container}>
      <PetCanvas config={config} />
      <View style={styles.picker}>
        <ColorPicker
          colors={PET_COLORS}
          selectedColor={config.bodyColor}
          onSelect={(bodyColor) => setConfig({ ...config, bodyColor })}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  picker: { position: 'absolute', left: 0, right: 0, bottom: 48 },
});
