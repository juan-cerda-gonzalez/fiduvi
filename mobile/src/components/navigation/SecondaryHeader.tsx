import { StyleSheet, View } from 'react-native';

import { strings } from '@/i18n/es';
import { colors, sizes, spacing } from '@/theme';

import { AppText } from '../ui/AppText';
import { IconButton } from '../ui/IconButton';
import { leaveScreen } from './leaveScreen';

type SecondaryHeaderProps = {
  title: string;
};

/** Header of screens pushed above the tabs: back control and the screen title. */
export function SecondaryHeader({ title }: SecondaryHeaderProps): React.JSX.Element {
  return (
    <View style={styles.header}>
      <IconButton icon="back" accessibilityLabel={strings.common.back} onPress={leaveScreen} />
      <AppText variant="subtitle" accessibilityRole="header" numberOfLines={2} style={styles.title}>
        {title}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    minHeight: sizes.touchTarget,
    borderBottomWidth: sizes.borderWidth,
    borderBottomColor: colors.divider,
  },
  title: { flex: 1 },
});
