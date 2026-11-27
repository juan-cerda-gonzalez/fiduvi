import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SecondaryHeader } from '@/components/navigation/SecondaryHeader';
import { leaveScreen } from '@/components/navigation/leaveScreen';
import { AppText, Button, Screen } from '@/components/ui';
import { DEFAULT_SPECIES_ID, PetCanvas, PetCustomizationPanel, createDefaultPetConfig } from '@/features/pet';
import type { PetConfig } from '@/features/pet';
import { strings } from '@/i18n/es';
import { spacing } from '@/theme';

import { usePetProfile } from './PetProfileProvider';

/**
 * Pet configuration: live 3D preview and customization panel over a local draft. The saved pet
 * only changes on "Guardar mascota"; leaving with back discards the draft.
 */
export function PetSetupScreen(): React.JSX.Element {
  const { petConfig, savePetConfig } = usePetProfile();
  const [draft, setDraft] = useState<PetConfig>(() => petConfig ?? createDefaultPetConfig(DEFAULT_SPECIES_ID));

  const save = (): void => {
    savePetConfig(draft);
    leaveScreen();
  };

  return (
    <Screen scroll={false}>
      <SecondaryHeader title={strings.petSetup.title} />
      <View style={styles.preview}>
        <PetCanvas config={draft} />
      </View>
      <PetCustomizationPanel config={draft} onChange={setDraft} />
      <View style={styles.footer}>
        <AppText variant="caption" color="textSecondary" align="center">
          {strings.petSetup.sessionNotice}
        </AppText>
        <Button label={strings.petSetup.save} onPress={save} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: { flex: 1 },
  footer: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
});
