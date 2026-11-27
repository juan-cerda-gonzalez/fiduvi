import { StyleSheet, View } from 'react-native';

import type { AppIconName } from '../ui/AppIcon';
import { EmptyState } from '../ui/EmptyState';
import { Screen } from '../ui/Screen';
import { SecondaryHeader } from './SecondaryHeader';

type SecondaryScreenProps = {
  title: string;
  emptyIcon: AppIconName;
  emptyTitle: string;
  emptyDescription: string;
};

/** Secondary screen pushed above the tabs: header with a back control and an empty state. */
export function SecondaryScreen({
  title,
  emptyIcon,
  emptyTitle,
  emptyDescription,
}: SecondaryScreenProps): React.JSX.Element {
  return (
    <Screen scroll={false}>
      <SecondaryHeader title={title} />
      <View style={styles.body}>
        <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, justifyContent: 'center' },
});
