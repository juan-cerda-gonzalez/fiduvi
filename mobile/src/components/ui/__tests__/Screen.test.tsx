import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Screen } from '../Screen';

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

async function renderScreen(edges?: readonly ('top' | 'bottom' | 'left' | 'right')[]) {
  await render(
    <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
      <Screen edges={edges} testID="screen">
        <Text>Contenido</Text>
      </Screen>
    </SafeAreaProvider>,
  );
  return StyleSheet.flatten(screen.getByTestId('screen').props.style);
}

describe('Screen', () => {
  it('applies the top and bottom safe-area insets by default', async () => {
    const style = await renderScreen();
    expect(style.paddingTop).toBe(47);
    expect(style.paddingBottom).toBe(34);
    expect(screen.getByText('Contenido')).toBeTruthy();
  });

  it('skips the bottom inset when the edge is not requested (screen above a tab bar)', async () => {
    const style = await renderScreen(['top', 'left', 'right']);
    expect(style.paddingTop).toBe(47);
    expect(style.paddingBottom ?? 0).toBe(0);
  });
});
