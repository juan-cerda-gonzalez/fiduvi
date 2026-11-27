import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, elevation, radius, spacing } from '@/theme';

import { AppText } from './AppText';
import { IconButton } from './IconButton';

type AppModalProps = {
  visible: boolean;
  title: string;
  closeAccessibilityLabel: string;
  onClose: () => void;
  /** Called after the closing animation; use it to navigate once the sheet is gone. */
  onDismiss?: () => void;
  children: React.ReactNode;
};

/** Bottom sheet modal. Closes from the close control, the backdrop and the Android back button. */
export function AppModal({
  visible,
  title,
  closeAccessibilityLabel,
  onClose,
  onDismiss,
  children,
}: AppModalProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      testID="app-modal"
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      onDismiss={onDismiss}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Pressable
          testID="app-modal-backdrop"
          accessibilityRole="button"
          accessibilityLabel={closeAccessibilityLabel}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          onPress={onClose}
          style={styles.backdrop}
        />
        <View
          accessibilityViewIsModal
          style={[styles.sheet, { paddingBottom: spacing.xl + insets.bottom }]}
        >
          <View style={styles.header}>
            <AppText variant="title" accessibilityRole="header">
              {title}
            </AppText>
            <IconButton icon="close" accessibilityLabel={closeAccessibilityLabel} onPress={onClose} />
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.backdrop, opacity: 0.4 },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.md,
    ...elevation.high,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
