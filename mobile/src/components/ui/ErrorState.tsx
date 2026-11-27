import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { AppIcon } from './AppIcon';
import { AppText } from './AppText';
import { Button } from './Button';

type ErrorStateProps = {
  title: string;
  /** Localized user-facing message. Never pass an Error message or stack trace. */
  message: string;
  retryLabel: string;
  onRetry: () => void;
};

export function ErrorState({ title, message, retryLabel, onRetry }: ErrorStateProps): React.JSX.Element {
  return (
    <View accessibilityRole="alert" style={styles.container}>
      <AppIcon name="alert" size="lg" color="danger" />
      <AppText variant="subtitle" align="center" accessibilityRole="header">
        {title}
      </AppText>
      <AppText variant="body" color="textSecondary" align="center">
        {message}
      </AppText>
      <Button label={retryLabel} variant="secondary" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl, paddingHorizontal: spacing.lg },
});
