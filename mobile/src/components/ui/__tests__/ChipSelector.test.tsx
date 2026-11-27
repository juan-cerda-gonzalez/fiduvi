import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { ChipSelector } from '../ChipSelector';

type Meal = 'breakfast' | 'lunch';

const OPTIONS = [
  { value: 'breakfast', label: 'Desayuno' },
  { value: 'lunch', label: 'Almuerzo' },
] as const;

describe('ChipSelector', () => {
  it('emits the value of the pressed option', async () => {
    const onSelect = jest.fn<void, [Meal]>();
    await render(<ChipSelector label="Tipo" options={OPTIONS} selectedValue={null} onSelect={onSelect} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Almuerzo' }));
    expect(onSelect).toHaveBeenCalledWith('lunch');
  });

  it('marks only the selected option and shows a non-color indicator', async () => {
    await render(<ChipSelector label="Tipo" options={OPTIONS} selectedValue="lunch" onSelect={jest.fn()} />);
    const selected = screen.getByRole('button', { name: 'Almuerzo' });
    const other = screen.getByRole('button', { name: 'Desayuno' });
    expect(selected.props.accessibilityState).toEqual(expect.objectContaining({ selected: true }));
    expect(other.props.accessibilityState).toEqual(expect.objectContaining({ selected: false }));
    expect(screen.getAllByTestId('chip-selected-check', { includeHiddenElements: true })).toHaveLength(1);
    expect(StyleSheet.flatten(selected.props.style).borderWidth).toBeGreaterThan(
      StyleSheet.flatten(other.props.style).borderWidth ?? 0,
    );
  });

  it('shows the group error message', async () => {
    await render(
      <ChipSelector
        label="Tipo"
        options={OPTIONS}
        selectedValue={null}
        onSelect={jest.fn()}
        errorMessage="Elige un tipo"
      />,
    );
    expect(screen.getByText('Elige un tipo')).toBeTruthy();
  });
});
