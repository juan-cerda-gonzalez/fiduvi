import { SecondaryScreen } from '@/components/navigation/SecondaryScreen';
import { strings } from '@/i18n/es';

export default function MeasurementsScreen(): React.JSX.Element {
  const screen = strings.secondary.measurements;
  return (
    <SecondaryScreen
      title={screen.title}
      emptyIcon="weight"
      emptyTitle={screen.emptyTitle}
      emptyDescription={screen.emptyDescription}
    />
  );
}
