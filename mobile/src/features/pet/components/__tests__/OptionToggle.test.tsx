import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { OptionToggle } from '../OptionToggle';

const MIN_TOUCH_TARGET = 44;

type Size = 'normal' | 'large';

const OPTIONS = [
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Large' },
] as const;

async function renderToggle(selected: Size = 'normal') {
  const onSelect = jest.fn<void, [Size]>();
  await render(<OptionToggle label="Eye size" options={OPTIONS} selected={selected} onSelect={onSelect} />);
  return { onSelect };
}

describe('OptionToggle', () => {
  it('renders one accessible button per option, labeled with the group and the option', async () => {
    await renderToggle();
    expect(screen.getByRole('button', { name: 'Eye size: Normal' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Eye size: Large' })).toBeTruthy();
    expect(screen.getAllByRole('button')).toHaveLength(OPTIONS.length);
  });

  it('shows the group label', async () => {
    await renderToggle();
    expect(screen.getByText('Eye size')).toBeTruthy();
  });

  it('emits the value of the pressed option', async () => {
    const { onSelect } = await renderToggle('normal');
    await fireEvent.press(screen.getByRole('button', { name: 'Eye size: Large' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('large');
  });

  it('marks only the selected option as selected', async () => {
    await renderToggle('large');
    expect(
      screen.getByRole('button', { name: 'Eye size: Large' }).props.accessibilityState?.selected,
    ).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Eye size: Normal' }).props.accessibilityState?.selected ??
        false,
    ).toBe(false);
  });

  it('keeps every touch target at least 44x44 points', async () => {
    await renderToggle();
    screen.getAllByRole('button').forEach((button) => {
      const style = StyleSheet.flatten(button.props.style);
      expect(style.minWidth).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
      expect(style.minHeight).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
    });
  });
});
