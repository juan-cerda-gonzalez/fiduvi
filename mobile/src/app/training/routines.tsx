import { SecondaryScreen } from '@/components/navigation/SecondaryScreen';
import { strings } from '@/i18n/es';

export default function RoutinesScreen(): React.JSX.Element {
  const screen = strings.secondary.routines;
  return (
    <SecondaryScreen
      title={screen.title}
      emptyIcon="workout"
      emptyTitle={screen.emptyTitle}
      emptyDescription={screen.emptyDescription}
    />
  );
}
