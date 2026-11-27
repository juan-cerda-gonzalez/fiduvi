import { SecondaryScreen } from '@/components/navigation/SecondaryScreen';
import { strings } from '@/i18n/es';

export default function MealHistoryScreen(): React.JSX.Element {
  const screen = strings.secondary.mealHistory;
  return (
    <SecondaryScreen
      title={screen.title}
      emptyIcon="meal"
      emptyTitle={screen.emptyTitle}
      emptyDescription={screen.emptyDescription}
    />
  );
}
