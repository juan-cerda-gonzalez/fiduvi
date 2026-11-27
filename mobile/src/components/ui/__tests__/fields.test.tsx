import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { colors } from '@/theme';

import { NumberField } from '../NumberField';
import { TextField } from '../TextField';

describe('TextField', () => {
  it('renders its label and reports typed text', async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Descripción" value="" onChangeText={onChangeText} />);
    expect(screen.getByText('Descripción')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Descripción'), 'Ensalada');
    expect(onChangeText).toHaveBeenCalledWith('Ensalada');
  });

  it('shows the error message below the input, as hint and with the danger border', async () => {
    await render(
      <TextField label="Descripción" value="" onChangeText={jest.fn()} errorMessage="Ingresa una descripción" />,
    );
    expect(screen.getByText('Ingresa una descripción')).toBeTruthy();
    const input = screen.getByLabelText('Descripción');
    expect(input.props.accessibilityHint).toBe('Ingresa una descripción');
    expect(StyleSheet.flatten(input.props.style).borderColor).toBe(colors.danger);
  });

  it('uses the regular border without an error', async () => {
    await render(<TextField label="Descripción" value="" onChangeText={jest.fn()} />);
    expect(StyleSheet.flatten(screen.getByLabelText('Descripción').props.style).borderColor).toBe(
      colors.border,
    );
  });
});

describe('NumberField', () => {
  it('reports the parsed number, accepting a comma decimal separator', async () => {
    const onChangeText = jest.fn();
    const onValueChange = jest.fn();
    await render(
      <NumberField label="Peso" unit="kg" value="" onChangeText={onChangeText} onValueChange={onValueChange} />,
    );
    await fireEvent.changeText(screen.getByLabelText('Peso'), '72,4');
    expect(onChangeText).toHaveBeenCalledWith('72,4');
    expect(onValueChange).toHaveBeenCalledWith(72.4);
  });

  it('reports null for non-numeric text and keeps the raw text visible', async () => {
    const onValueChange = jest.fn();
    await render(
      <NumberField label="Peso" unit="kg" value="7a" onChangeText={jest.fn()} onValueChange={onValueChange} />,
    );
    await fireEvent.changeText(screen.getByLabelText('Peso'), '7a');
    expect(onValueChange).toHaveBeenCalledWith(null);
    expect(screen.getByLabelText('Peso').props.value).toBe('7a');
  });

  it('uses a decimal keyboard and shows the unit', async () => {
    await render(<NumberField label="Peso" unit="kg" value="" onChangeText={jest.fn()} />);
    expect(screen.getByLabelText('Peso').props.keyboardType).toBe('decimal-pad');
    expect(screen.getByText('kg')).toBeTruthy();
  });
});
