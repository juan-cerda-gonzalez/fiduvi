import { router } from 'expo-router';
import type { Href } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import type { QuickLogKind } from '../domain/quickLogEntry';
import { useQuickLog } from '../state/QuickLogProvider';
import { QuickLogMenu } from './QuickLogMenu';

export const QUICK_LOG_FORM_ROUTES: Readonly<Record<QuickLogKind, Href>> = {
  meal: '/log/meal',
  workout: '/log/workout',
  water: '/log/water',
  weight: '/log/weight',
  activity: '/log/activity',
};

/** Android and web do not report the end of the sheet closing animation: the form opens after it. */
const SHEET_CLOSE_FALLBACK_MS = 350;

/**
 * iOS reports it through `onDismiss`. Presenting the form while the sheet is still closing can drop
 * the navigation, so this timer is only a safety net well above the animation.
 */
const IOS_SHEET_CLOSE_SAFETY_MS = 1000;

/** Renders the quick log menu once for the whole app and opens the selected form after it closes. */
export function QuickLogMenuHost(): React.JSX.Element {
  const { isMenuOpen, closeQuickLogMenu, entries } = useQuickLog();
  const pendingKindRef = useRef<QuickLogKind | null>(null);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionEntryCount = entries.length;

  const clearFallbackTimer = (): void => {
    if (fallbackTimerRef.current !== null) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  };

  const openPendingForm = (): void => {
    clearFallbackTimer();
    const kind = pendingKindRef.current;
    pendingKindRef.current = null;
    if (kind !== null) {
      router.push(QUICK_LOG_FORM_ROUTES[kind]);
    }
  };

  const onSelect = (kind: QuickLogKind): void => {
    pendingKindRef.current = kind;
    closeQuickLogMenu();
    clearFallbackTimer();
    fallbackTimerRef.current = setTimeout(
      openPendingForm,
      Platform.OS === 'ios' ? IOS_SHEET_CLOSE_SAFETY_MS : SHEET_CLOSE_FALLBACK_MS,
    );
  };

  useEffect(
    () => () => {
      if (fallbackTimerRef.current !== null) {
        clearTimeout(fallbackTimerRef.current);
      }
    },
    [],
  );

  return (
    <QuickLogMenu
      visible={isMenuOpen}
      sessionEntryCount={sessionEntryCount}
      onSelect={onSelect}
      onClose={closeQuickLogMenu}
      onDismiss={openPendingForm}
    />
  );
}
