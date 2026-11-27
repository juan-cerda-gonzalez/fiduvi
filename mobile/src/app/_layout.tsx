import { Stack } from 'expo-router';
import type { ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorState, Screen } from '@/components/ui';
import { PetProfileProvider } from '@/features/pet-profile';
import { QuickLogMenuHost, QuickLogProvider, SavedBanner } from '@/features/quick-log';
import { strings } from '@/i18n/es';

const QUICK_LOG_FORM_SCREENS = [
  'log/meal',
  'log/workout',
  'log/water',
  'log/weight',
  'log/activity',
] as const;

export default function RootLayout(): React.JSX.Element {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <PetProfileProvider>
          <QuickLogProvider>
            <StatusBar style="dark" />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              {QUICK_LOG_FORM_SCREENS.map((name) => (
                <Stack.Screen key={name} name={name} options={{ presentation: 'modal' }} />
              ))}
            </Stack>
            <QuickLogMenuHost />
            <SavedBanner />
          </QuickLogProvider>
        </PetProfileProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Route-level fallback: never shows the raw error to the user. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps): React.JSX.Element {
  return (
    <Screen scroll={false} contentStyle={styles.center}>
      <ErrorState
        title={strings.errors.title}
        message={strings.errors.message}
        retryLabel={strings.common.retry}
        onRetry={() => {
          void retry();
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { justifyContent: 'center' },
});
