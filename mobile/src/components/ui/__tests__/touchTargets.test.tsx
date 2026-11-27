import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import type { Insets } from 'react-native';

import { sizes } from '@/theme';

import { Button } from '../Button';
import { ChipSelector } from '../ChipSelector';
import { IconButton } from '../IconButton';

function effectiveSize(style: { minWidth?: unknown; minHeight?: unknown; width?: unknown; height?: unknown }, hitSlop?: Insets | number) {
  const slop = typeof hitSlop === 'number' ? { top: hitSlop, bottom: hitSlop, left: hitSlop, right: hitSlop } : hitSlop ?? {};
  const width = Number(style.minWidth ?? style.width ?? 0) + (slop.left ?? 0) + (slop.right ?? 0);
  const height = Number(style.minHeight ?? style.height ?? 0) + (slop.top ?? 0) + (slop.bottom ?? 0);
  return { width, height };
}

describe('touch targets', () => {
  it('keeps Button, IconButton and chip options at least 44x44 pt', async () => {
    await render(
      <>
        <Button label="Guardar" onPress={jest.fn()} />
        <IconButton icon="close" accessibilityLabel="Cerrar" onPress={jest.fn()} />
        <ChipSelector
          label="Tipo"
          options={[{ value: 'a', label: 'A' }]}
          selectedValue={null}
          onSelect={jest.fn()}
        />
      </>,
    );
    screen.getAllByRole('button').forEach((button) => {
      const { width, height } = effectiveSize(StyleSheet.flatten(button.props.style), button.props.hitSlop);
      expect(width).toBeGreaterThanOrEqual(sizes.touchTarget);
      expect(height).toBeGreaterThanOrEqual(sizes.touchTarget);
    });
  });
});
