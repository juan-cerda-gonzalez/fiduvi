import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { NavigationLink } from '@/components/navigation/NavigationLink';
import { AppText, Button, EmptyState, Screen, SpeechBubble } from '@/components/ui';
import { PetCanvas } from '@/features/pet';
import { DiagnosticsLink } from '@/features/pet/diagnostics/DiagnosticsLink';
import { usePetProfile } from '@/features/pet-profile';
import { exerciseAtStep } from '@/features/pet-profile/exerciseSequence';
import { useExerciseRotation } from '@/features/pet-profile/useExerciseRotation';
import { strings } from '@/i18n/es';
import { spacing } from '@/theme';
import { playLightHaptic } from '@/utils/haptics';

export default function HomeScreen(): React.JSX.Element {
  const { petConfig } = usePetProfile();
  // Only one 3D canvas at a time: the Hogar canvas unmounts while another tab or screen is shown.
  const isFocused = useIsFocused();
  const showsPet = petConfig !== null && isFocused;
  // Each step is one exercise greeting: wave, jumping jacks, high knees, lateral raises, repeat.
  const { step, advance } = useExerciseRotation(showsPet);
  const exercise = exerciseAtStep(step);
  const hasGreetedRef = useRef(false);

  // One vibration on the first greeting of this Hogar screen, not on every tab return.
  useEffect(() => {
    if (showsPet && !hasGreetedRef.current) {
      hasGreetedRef.current = true;
      void playLightHaptic();
    }
  }, [showsPet]);

  // The bubble is not a live region (it changes every 6 s); a tap announces the new phrase once.
  const nextExercise = (): void => {
    advance();
    void playLightHaptic();
    AccessibilityInfo.announceForAccessibility(strings.home.exercisePhrases[exerciseAtStep(step + 1)]);
  };

  return (
    <Screen edges={['top', 'left', 'right']} scroll={false}>
      <View style={styles.header}>
        <AppText variant="title" accessibilityRole="header">
          {strings.tabs.home}
        </AppText>
        <NavigationLink href="/settings" label={strings.home.settingsLink} icon="settings" />
      </View>
      {petConfig === null ? (
        <View style={styles.center}>
          <EmptyState
            icon="pet"
            title={strings.home.noPetTitle}
            description={strings.home.noPetDescription}
            actionLabel={strings.home.configurePet}
            onAction={() => router.push('/pet-setup')}
          />
        </View>
      ) : (
        <>
          <View testID="home-pet-area" style={styles.petArea} accessibilityHint={strings.home.petHint}>
            {isFocused ? (
              <>
                <PetCanvas
                  config={petConfig}
                  animated
                  exercise={exercise}
                  greetingKey={step}
                  onPetPress={nextExercise}
                />
                {/* Just above the pet's head so the phrase is seen while looking at the pet; taps pass
                    through. Rendered with the canvas, so it never points at an empty area behind a modal. */}
                <View testID="home-greeting-overlay" style={styles.greetingOverlay} pointerEvents="none">
                  <SpeechBubble message={strings.home.exercisePhrases[exercise]} animateOnChange />
                </View>
              </>
            ) : null}
          </View>
          <View style={styles.footer}>
            <Button
              label={strings.home.goTrain}
              icon="workout"
              accessibilityHint={strings.home.goTrainHint}
              onPress={() => router.push('/log/workout')}
            />
            <NavigationLink href="/pet-setup" label={strings.home.editPet} icon="pet" />
          </View>
        </>
      )}
      <DiagnosticsLink />
    </Screen>
  );
}

/** Distance from the bottom of the pet area to the bubble tail: the tail ends just above the pet's ears. */
const GREETING_BOTTOM_OFFSET = '67%';

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  center: { flex: 1, justifyContent: 'center' },
  petArea: { flex: 1 },
  greetingOverlay: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    // The pet is centred in the canvas; its ears sit at about 35 % of the canvas height, and the hops need a small margin.
    bottom: GREETING_BOTTOM_OFFSET,
    alignItems: 'center',
  },
  footer: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
});
