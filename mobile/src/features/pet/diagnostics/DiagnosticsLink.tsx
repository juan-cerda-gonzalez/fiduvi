import { router } from 'expo-router';
import type { Href } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

const DIAGNOSTICS_ROUTE = '/pet-diagnostics' as Href;

type DiagnosticsLinkProps = {
  /** Defaults to `__DEV__`, so the link never appears in a production build. */
  enabled?: boolean;
};

/** TEMPORARY: opens the GLB diagnostics screen. Remove with the screen once the device validation is recorded. */
export function DiagnosticsLink({ enabled = __DEV__ }: DiagnosticsLinkProps): React.JSX.Element | null {
  if (!enabled) {
    return null;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open GLB diagnostics"
      onPress={() => router.push(DIAGNOSTICS_ROUTE)}
      style={styles.link}
    >
      <Text style={styles.label}>GLB diagnostics (temporary)</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  label: { fontSize: 13, textDecorationLine: 'underline', color: '#54A0FF' },
});
