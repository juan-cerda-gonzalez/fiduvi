import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';

import { AppText } from './AppText';

type LoadingStateProps = {
  label: string;
};

export function LoadingState({ label }: LoadingStateProps): React.JSX.Element {
  return (
    <View
      accessible
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      style={styles.container}
    >
      <ActivityIndicator color={colors.primary} size="large" />
      <AppText variant="body" color="textSecondary">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xl },
});
