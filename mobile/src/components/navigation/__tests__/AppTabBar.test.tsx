import { fireEvent, render, screen } from '@testing-library/react-native';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { StyleSheet } from 'react-native';

import { sizes } from '@/theme';

import { AppTabBar } from '../AppTabBar';

const ROUTES = [
  { key: 'index-key', name: 'index' },
  { key: 'training-key', name: 'training' },
  { key: 'nutrition-key', name: 'nutrition' },
  { key: 'progress-key', name: 'progress' },
];

const INSETS = { top: 47, bottom: 34, left: 0, right: 0 };

async function renderTabBar(activeIndex = 0, defaultPrevented = false) {
  const navigateToTab = jest.fn<void, [string]>();
  const emit = jest.fn(() => ({ defaultPrevented }));
  const onRegisterPress = jest.fn();
  const props = {
    state: { index: activeIndex, routes: ROUTES },
    descriptors: {},
    emitter: { emit },
    navigateToTab,
    insets: INSETS,
  } as unknown as BottomTabBarProps;
  await render(<AppTabBar {...props} onRegisterPress={onRegisterPress} />);
  return { navigateToTab, emit, onRegisterPress };
}

describe('AppTabBar', () => {
  it('renders the four tabs in order with their labels', async () => {
    await renderTabBar();
    expect(screen.getAllByRole('tab').map((tab) => tab.props.accessibilityLabel)).toEqual([
      'Hogar',
      'Entrenar',
      'Nutrición',
      'Progreso',
    ]);
    ['Hogar', 'Entrenar', 'Nutrición', 'Progreso'].forEach((label) => {
      expect(screen.getByText(label)).toBeTruthy();
    });
  });

  it('marks only the active tab as selected', async () => {
    await renderTabBar(2);
    const selected = screen
      .getAllByRole('tab')
      .map((tab) => tab.props.accessibilityState?.selected === true);
    expect(selected).toEqual([false, false, true, false]);
  });

  it('navigates to a tab that is not focused, after emitting tabPress', async () => {
    const { navigateToTab, emit } = await renderTabBar(0);
    await fireEvent.press(screen.getByRole('tab', { name: 'Entrenar' }));
    expect(emit).toHaveBeenCalledWith({ type: 'tabPress', target: 'training-key', canPreventDefault: true });
    expect(navigateToTab).toHaveBeenCalledWith('training-key');
  });

  it('does not navigate when pressing the focused tab', async () => {
    const { navigateToTab } = await renderTabBar(1);
    await fireEvent.press(screen.getByRole('tab', { name: 'Entrenar' }));
    expect(navigateToTab).not.toHaveBeenCalled();
  });

  it('does not navigate when a listener prevents the tabPress event', async () => {
    const { navigateToTab } = await renderTabBar(0, true);
    await fireEvent.press(screen.getByRole('tab', { name: 'Progreso' }));
    expect(navigateToTab).not.toHaveBeenCalled();
  });

  it('places the register button between Entrenar and Nutrición', async () => {
    await renderTabBar();
    const labels = screen
      .getAllByRole(/^(tab|button)$/)
      .map((element) => element.props.accessibilityLabel);
    expect(labels).toEqual(['Hogar', 'Entrenar', 'Registrar', 'Nutrición', 'Progreso']);
  });

  it('exposes the register button as a button with a hint, never as a tab', async () => {
    await renderTabBar();
    const register = screen.getByRole('button', { name: 'Registrar' });
    expect(register.props.accessibilityHint).toBe('Abre el menú de registro rápido');
    expect(screen.queryByRole('tab', { name: 'Registrar' })).toBeNull();
  });

  it('opens the quick log menu from the register button without navigating', async () => {
    const { navigateToTab, emit, onRegisterPress } = await renderTabBar(3);
    await fireEvent.press(screen.getByRole('button', { name: 'Registrar' }));
    expect(onRegisterPress).toHaveBeenCalledTimes(1);
    expect(navigateToTab).not.toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalled();
  });

  it('pads the bar with at least the bottom safe-area inset', async () => {
    await renderTabBar();
    const style = StyleSheet.flatten(screen.getByTestId('app-tab-bar').props.style);
    expect(style.paddingBottom).toBeGreaterThanOrEqual(INSETS.bottom);
  });

  it('keeps every tab item at least 44x44 pt', async () => {
    await renderTabBar();
    [...screen.getAllByRole('tab'), screen.getByRole('button', { name: 'Registrar' })].forEach((item) => {
      const style = StyleSheet.flatten(item.props.style);
      expect(Number(style.minHeight ?? style.height)).toBeGreaterThanOrEqual(sizes.touchTarget);
      expect(Number(style.minWidth ?? style.width)).toBeGreaterThanOrEqual(sizes.touchTarget);
    });
  });
});
