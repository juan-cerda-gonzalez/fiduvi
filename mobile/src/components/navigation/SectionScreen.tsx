import { router } from 'expo-router';
import type { Href } from 'expo-router';

import { AppText } from '../ui/AppText';
import type { AppIconName } from '../ui/AppIcon';
import { EmptyState } from '../ui/EmptyState';
import { Screen } from '../ui/Screen';
import { NavigationLink } from './NavigationLink';

type SectionScreenProps = {
  sectionKey: string;
  title: string;
  emptyIcon: AppIconName;
  emptyTitle: string;
  emptyDescription: string;
  emptyActionLabel: string;
  emptyActionHref: Href;
  secondaryLabel: string;
  secondaryHref: Href;
};

/** Tab screen of a section that is not built yet: title, empty state with a log action, secondary link. */
export function SectionScreen({
  sectionKey,
  title,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  emptyActionLabel,
  emptyActionHref,
  secondaryLabel,
  secondaryHref,
}: SectionScreenProps): React.JSX.Element {
  return (
    <Screen edges={['top', 'left', 'right']} testID={`section-screen-${sectionKey}`}>
      <AppText variant="title" accessibilityRole="header">
        {title}
      </AppText>
      <EmptyState
        icon={emptyIcon}
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={emptyActionLabel}
        onAction={() => router.push(emptyActionHref)}
      />
      <NavigationLink href={secondaryHref} label={secondaryLabel} />
    </Screen>
  );
}
