import { fireEvent, render, screen } from '@testing-library/react-native';

import { PET_COLORS, createDefaultPetConfig, switchSpecies } from '../../domain/petConfig';
import type { PetConfig } from '../../domain/petConfig';
import { PetCustomizationPanel } from '../PetCustomizationPanel';

function renderPanel(config: PetConfig = createDefaultPetConfig('wolf')) {
  const onChange = jest.fn<void, [PetConfig]>();
  render(<PetCustomizationPanel config={config} onChange={onChange} />);
  return { onChange, config };
}

describe('PetCustomizationPanel', () => {
  it('renders the species selector, both color pickers and both size toggles', () => {
    renderPanel();
    expect(screen.getByRole('button', { name: 'Wolf species' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Fox species' })).toBeTruthy();
    PET_COLORS.forEach((color) => {
      expect(screen.getByRole('button', { name: `Body ${color.name} color` })).toBeTruthy();
      expect(screen.getByRole('button', { name: `Eye ${color.name} color` })).toBeTruthy();
    });
    expect(screen.getByRole('button', { name: 'Eye size: Large' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ear size: Large' })).toBeTruthy();
  });

  it('switches species keeping every customization', () => {
    const customized: PetConfig = {
      speciesId: 'wolf',
      bodyColor: PET_COLORS[5].hex,
      eyeColor: PET_COLORS[0].hex,
      eyeSize: 'large',
      earSize: 'large',
    };
    const { onChange } = renderPanel(customized);
    fireEvent.press(screen.getByRole('button', { name: 'Fox species' }));
    expect(onChange).toHaveBeenCalledWith(switchSpecies(customized, 'fox'));
    expect(onChange).toHaveBeenCalledWith({ ...customized, speciesId: 'fox' });
  });

  it('changes only the body color', () => {
    const { onChange, config } = renderPanel();
    fireEvent.press(screen.getByRole('button', { name: 'Body Coral color' }));
    expect(onChange).toHaveBeenCalledWith({ ...config, bodyColor: PET_COLORS[0].hex });
  });

  it('changes only the eye color', () => {
    const { onChange, config } = renderPanel();
    fireEvent.press(screen.getByRole('button', { name: 'Eye Purple color' }));
    expect(onChange).toHaveBeenCalledWith({ ...config, eyeColor: PET_COLORS[5].hex });
  });

  it('changes only the eye size', () => {
    const { onChange, config } = renderPanel();
    fireEvent.press(screen.getByRole('button', { name: 'Eye size: Large' }));
    expect(onChange).toHaveBeenCalledWith({ ...config, eyeSize: 'large' });
  });

  it('changes only the ear size', () => {
    const { onChange, config } = renderPanel();
    fireEvent.press(screen.getByRole('button', { name: 'Ear size: Large' }));
    expect(onChange).toHaveBeenCalledWith({ ...config, earSize: 'large' });
  });

  it('marks the current selections as selected for the fox', () => {
    renderPanel(createDefaultPetConfig('fox'));
    expect(screen.getByRole('button', { name: 'Fox species' }).props.accessibilityState.selected).toBe(
      true,
    );
    expect(
      screen.getByRole('button', { name: 'Body Orange color' }).props.accessibilityState.selected,
    ).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Eye Green color' }).props.accessibilityState.selected,
    ).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Eye size: Normal' }).props.accessibilityState.selected,
    ).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Ear size: Small' }).props.accessibilityState.selected,
    ).toBe(true);
  });
});
