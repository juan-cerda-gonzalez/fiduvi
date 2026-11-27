import { SafeAreaProvider } from 'react-native-safe-area-context';

/** Safe-area metrics of an iPhone 12-class device (390x844, notch and home indicator). */
export const TEST_SAFE_AREA_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

export function TestSafeAreaProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <SafeAreaProvider initialMetrics={TEST_SAFE_AREA_METRICS}>{children}</SafeAreaProvider>;
}
