import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { colors } from '@/theme';

import { Button } from '../Button';
import type { ButtonVariant } from '../Button';

const VARIANTS: readonly ButtonVariant[] = ['primary', 'secondary', 'ghost', 'destructive'];

describe('Button', () => {
  it.each(VARIANTS)('renders the %s variant as an accessible button with its label', async (variant) => {
    await render(<Button label="Guardar" variant={variant} onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeTruthy();
  });

  it('uses the primary token color for the primary variant', async () => {
    await render(<Button label="Guardar" onPress={jest.fn()} />);
    const style = StyleSheet.flatten(screen.getByRole('button').props.style);
    expect(style.backgroundColor).toBe(colors.primary);
  });

  it('uses the danger token color for the destructive variant', async () => {
    await render(<Button label="Descartar" variant="destructive" onPress={jest.fn()} />);
    const style = StyleSheet.flatten(screen.getByRole('button').props.style);
    expect(style.backgroundColor).toBe(colors.danger);
  });

  it('calls onPress once when pressed', async () => {
    const onPress = jest.fn();
    await render(<Button label="Guardar" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows a busy indicator and ignores presses while loading', async () => {
    const onPress = jest.fn();
    await render(<Button label="Guardar" loading onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Guardar' });
    expect(button.props.accessibilityState).toEqual(expect.objectContaining({ busy: true }));
    expect(screen.getByTestId('button-activity-indicator')).toBeTruthy();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('reports the disabled state and ignores presses when disabled', async () => {
    const onPress = jest.fn();
    await render(<Button label="Guardar" disabled onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Guardar' });
    expect(button.props.accessibilityState).toEqual(expect.objectContaining({ disabled: true }));
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });
});
