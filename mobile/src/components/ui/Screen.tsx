import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing } from '@/theme';

export type ScreenEdge = 'top' | 'bottom' | 'left' | 'right';

const ALL_EDGES: readonly ScreenEdge[] = ['top', 'bottom', 'left', 'right'];

type ScreenProps = {
  children: React.ReactNode;
  /** Safe-area edges to pad. Omit `bottom` on screens above the tab bar, `top` below a header. */
  edges?: readonly ScreenEdge[];
  /** Scroll the content (default). Disable for screens that manage their own layout (3D canvas). */
  scroll?: boolean;
  /** Keep focused inputs above the keyboard. */
  keyboardAvoiding?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Screen({
  children,
  edges = ALL_EDGES,
  scroll = true,
  keyboardAvoiding = false,
  contentStyle,
  testID,
}: ScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const insetStyle: ViewStyle = {
    paddingTop: edges.includes('top') ? insets.top : 0,
    paddingBottom: edges.includes('bottom') ? insets.bottom : 0,
    paddingLeft: edges.includes('left') ? insets.left : 0,
    paddingRight: edges.includes('right') ? insets.right : 0,
  };

  const content = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.scrollContent, contentStyle]}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.fill, contentStyle]}>{children}</View>
  );

  return (
    <View testID={testID} style={[styles.screen, insetStyle]}>
      {keyboardAvoiding ? (
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: spacing.lg, gap: spacing.lg },
});
