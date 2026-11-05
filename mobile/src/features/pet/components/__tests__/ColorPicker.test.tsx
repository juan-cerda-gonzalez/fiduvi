import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { PET_COLORS } from '../../domain/petConfig';
import { ColorPicker } from '../ColorPicker';

const MIN_TOUCH_TARGET = 44;

async function renderPicker(selectedColor: string = PET_COLORS[0].hex) {
  const onSelect = jest.fn<void, [string]>();
  await render(<ColorPicker colors={PET_COLORS} selectedColor={selectedColor} onSelect={onSelect} />);
  return { onSelect };
}

describe('ColorPicker', () => {
  it('renders one accessible button per palette color', async () => {
    await renderPicker();
    PET_COLORS.forEach((color) => {
      expect(screen.getByRole('button', { name: `${color.name} color` })).toBeTruthy();
    });
    expect(screen.getAllByRole('button')).toHaveLength(PET_COLORS.length);
  });

  it('emits the hex value of the pressed color', async () => {
    const { onSelect } = await renderPicker();
    await fireEvent.press(screen.getByRole('button', { name: `${PET_COLORS[3].name} color` }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(PET_COLORS[3].hex);
  });

  it('marks only the selected color as selected', async () => {
    await renderPicker(PET_COLORS[2].hex);
    PET_COLORS.forEach((color, index) => {
      const button = screen.getByRole('button', { name: `${color.name} color` });
      expect(button.props.accessibilityState?.selected ?? false).toBe(index === 2);
    });
  });

  it('prefixes the accessibility labels with the optional label', async () => {
    await render(
      <ColorPicker
        label="Eye"
        colors={PET_COLORS}
        selectedColor={PET_COLORS[0].hex}
        onSelect={jest.fn()}
      />,
    );
    PET_COLORS.forEach((color) => {
      expect(screen.getByRole('button', { name: `Eye ${color.name} color` })).toBeTruthy();
    });
  });

  it('keeps body and eye pickers distinguishable when both are displayed', async () => {
    await render(
      <>
        <ColorPicker
          label="Body"
          colors={PET_COLORS}
          selectedColor={PET_COLORS[0].hex}
          onSelect={jest.fn()}
        />
        <ColorPicker
          label="Eye"
          colors={PET_COLORS}
          selectedColor={PET_COLORS[1].hex}
          onSelect={jest.fn()}
        />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Body Coral color' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Eye Coral color' })).toBeTruthy();
  });

  it('wraps the swatches onto more rows when they do not fit the screen', async () => {
    await renderPicker();
    expect(StyleSheet.flatten(screen.root?.props.style).flexWrap).toBe('wrap');
  });

  it('keeps every touch target at least 44x44 points', async () => {
    await renderPicker();
    screen.getAllByRole('button').forEach((button) => {
      const style = StyleSheet.flatten(button.props.style);
      expect(style.width).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
      expect(style.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
    });
  });
});
