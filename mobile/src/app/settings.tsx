import { SecondaryScreen } from '@/components/navigation/SecondaryScreen';
import { strings } from '@/i18n/es';

export default function SettingsScreen(): React.JSX.Element {
  const screen = strings.secondary.settings;
  return (
    <SecondaryScreen
      title={screen.title}
      emptyIcon="settings"
      emptyTitle={screen.emptyTitle}
      emptyDescription={screen.emptyDescription}
    />
  );
}
