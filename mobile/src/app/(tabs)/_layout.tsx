import { Tabs } from 'expo-router';

import { AppTabBar } from '@/components/navigation/AppTabBar';
import { useQuickLog } from '@/features/quick-log/state/QuickLogProvider';

export default function TabsLayout(): React.JSX.Element {
  const { openQuickLogMenu } = useQuickLog();
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <AppTabBar {...props} onRegisterPress={openQuickLogMenu} />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="training" />
      <Tabs.Screen name="nutrition" />
      <Tabs.Screen name="progress" />
    </Tabs>
  );
}
