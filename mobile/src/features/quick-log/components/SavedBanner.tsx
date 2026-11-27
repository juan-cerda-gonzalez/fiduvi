import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, AppText } from '@/components/ui';
import { strings } from '@/i18n/es';
import { colors, elevation, radius, spacing } from '@/theme';

import { useQuickLog } from '../state/QuickLogProvider';

export const SAVED_BANNER_DURATION_MS = 4000;

/** Confirmation shown for 4 seconds after an entry is saved, also announced to screen readers. */
export function SavedBanner(): React.JSX.Element | null {
  const { savedSignal } = useQuickLog();
  const [expiredSignal, setExpiredSignal] = useState(0);
  const insets = useSafeAreaInsets();
  const isVisible = savedSignal !== 0 && savedSignal !== expiredSignal;

  useEffect(() => {
    if (savedSignal === 0) {
      return undefined;
    }
    AccessibilityInfo.announceForAccessibility(strings.forms.saved);
    const timer = setTimeout(() => setExpiredSignal(savedSignal), SAVED_BANNER_DURATION_MS);
    return () => clearTimeout(timer);
  }, [savedSignal]);

  if (!isVisible) {
    return null;
  }
  return (
    <View pointerEvents="none" style={[styles.container, { top: insets.top + spacing.sm }]}>
      {/* Announced once by announceForAccessibility above: no alert role or live region here. */}
      <View testID="saved-banner" style={styles.banner}>
        <AppIcon name="success" color="onPrimary" />
        <AppText variant="label" color="onPrimary">
          {strings.forms.saved}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', left: spacing.lg, right: spacing.lg, alignItems: 'center' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.secondary,
    ...elevation.high,
  },
});
