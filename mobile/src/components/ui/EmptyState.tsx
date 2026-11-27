import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { AppIcon } from './AppIcon';
import type { AppIconName } from './AppIcon';
import { AppText } from './AppText';
import { Button } from './Button';

type EmptyStateProps = {
  icon: AppIconName;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ icon, title, description, actionLabel, onAction }: EmptyStateProps): React.JSX.Element {
  return (
    <View style={styles.container}>
      <AppIcon name={icon} size="lg" color="textSecondary" />
      <AppText variant="subtitle" align="center" accessibilityRole="header">
        {title}
      </AppText>
      <AppText variant="body" color="textSecondary" align="center">
        {description}
      </AppText>
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl, paddingHorizontal: spacing.lg },
});
