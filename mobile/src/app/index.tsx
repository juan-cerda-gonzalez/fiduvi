import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  DEFAULT_SPECIES_ID,
  PetCanvas,
  PetCustomizationPanel,
  createDefaultPetConfig,
} from '@/features/pet';
import type { PetConfig } from '@/features/pet';
import { DiagnosticsLink } from '@/features/pet/diagnostics/DiagnosticsLink';

export default function HomeScreen(): React.JSX.Element {
  const [config, setConfig] = useState<PetConfig>(() => createDefaultPetConfig(DEFAULT_SPECIES_ID));
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <View style={styles.canvas}>
        <PetCanvas config={config} />
      </View>
      <DiagnosticsLink />
      <View style={{ paddingBottom: insets.bottom }}>
        <PetCustomizationPanel config={config} onChange={setConfig} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  canvas: { flex: 1 },
});
