import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcon, AppModal, AppText } from '@/components/ui';
import type { AppIconName } from '@/components/ui';
import { strings } from '@/i18n/es';
import { colors, radius, sizes, spacing } from '@/theme';

import { QUICK_LOG_KINDS } from '../domain/quickLogEntry';
import type { QuickLogKind } from '../domain/quickLogEntry';

const ACTION_ICONS: Readonly<Record<QuickLogKind, AppIconName>> = {
  meal: 'meal',
  workout: 'workout',
  water: 'water',
  weight: 'weight',
  activity: 'activity',
};

type QuickLogMenuProps = {
  visible: boolean;
  sessionEntryCount: number;
  onSelect: (kind: QuickLogKind) => void;
  onClose: () => void;
  onDismiss?: () => void;
};

/** Bottom sheet with the five quick log actions. */
export function QuickLogMenu({
  visible,
  sessionEntryCount,
  onSelect,
  onClose,
  onDismiss,
}: QuickLogMenuProps): React.JSX.Element {
  return (
    <AppModal
      visible={visible}
      title={strings.quickLogMenu.title}
      closeAccessibilityLabel={strings.common.close}
      onClose={onClose}
      onDismiss={onDismiss}
    >
      <AppText variant="caption" color="textSecondary">
        {strings.quickLogMenu.sessionCount(sessionEntryCount)}
      </AppText>
      <View style={styles.actions}>
        {QUICK_LOG_KINDS.map((kind) => {
          const label = strings.quickLogMenu.actions[kind];
          return (
            <Pressable
              key={kind}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityHint={strings.quickLogMenu.actionHint(label)}
              onPress={() => onSelect(kind)}
              style={({ pressed }) => [styles.action, pressed ? styles.pressed : null]}
            >
              <View style={styles.iconCircle}>
                <AppIcon name={ACTION_ICONS[kind]} color="primary" />
              </View>
              <AppText variant="body" style={styles.label}>
                {label}
              </AppText>
              <AppIcon name="chevronRight" size="sm" color="textSecondary" />
            </Pressable>
          );
        })}
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.sm },
  action: {
    minHeight: sizes.touchTarget + spacing.sm,
    minWidth: sizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  pressed: { opacity: 0.7 },
  iconCircle: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { flex: 1 },
});
