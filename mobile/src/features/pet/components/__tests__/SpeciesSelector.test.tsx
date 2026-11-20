import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { PET_SPECIES, SPECIES_IDS } from '../../domain/petSpecies';
import type { SpeciesId } from '../../domain/petSpecies';
import { SpeciesSelector } from '../SpeciesSelector';

const MIN_TOUCH_TARGET = 44;

async function renderSelector(selectedSpeciesId: SpeciesId = 'wolf') {
  const onSelect = jest.fn<void, [SpeciesId]>();
  await render(<SpeciesSelector selectedSpeciesId={selectedSpeciesId} onSelect={onSelect} />);
  return { onSelect };
}

describe('SpeciesSelector', () => {
  it('renders one accessible button per defined species', async () => {
    await renderSelector();
    SPECIES_IDS.forEach((speciesId) => {
      expect(
        screen.getByRole('button', { name: `${PET_SPECIES[speciesId].label} species` }),
      ).toBeTruthy();
    });
    expect(screen.getAllByRole('button')).toHaveLength(SPECIES_IDS.length);
  });

  it('emits the id of the pressed species', async () => {
    const { onSelect } = await renderSelector('wolf');
    await fireEvent.press(screen.getByRole('button', { name: 'Fox species' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('fox');
  });

  it.each(SPECIES_IDS)('marks only %s as selected when it is the selected species', async (selected) => {
    await renderSelector(selected);
    SPECIES_IDS.forEach((speciesId) => {
      const button = screen.getByRole('button', {
        name: `${PET_SPECIES[speciesId].label} species`,
      });
      expect(button.props.accessibilityState?.selected ?? false).toBe(speciesId === selected);
    });
  });

  it('keeps every touch target at least 44x44 points', async () => {
    await renderSelector();
    screen.getAllByRole('button').forEach((button) => {
      const style = StyleSheet.flatten(button.props.style);
      expect(style.minWidth).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
      expect(style.minHeight).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
    });
  });
});
