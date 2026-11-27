import { render, screen } from '@testing-library/react-native';

import { MetricIndicator } from '../MetricIndicator';
import { ProgressBar } from '../ProgressBar';

describe('ProgressBar', () => {
  it.each([
    [-0.5, 0],
    [0.42, 42],
    [1.7, 100],
  ])('clamps progress %p to %p%%', async (progress, expectedPercent) => {
    await render(<ProgressBar progress={progress} accessibilityLabel="Agua" />);
    const bar = screen.getByRole('progressbar', { name: 'Agua' });
    expect(bar.props.accessibilityValue).toEqual({ min: 0, max: 100, now: expectedPercent });
    expect(screen.getByTestId('progress-bar-fill').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ width: `${expectedPercent}%` })]),
    );
  });
});

describe('MetricIndicator', () => {
  it('renders the label, the value with unit and a progress bar when a target is given', async () => {
    await render(<MetricIndicator label="Agua" value={1200} unit="ml" target={2000} />);
    expect(screen.getByText('Agua')).toBeTruthy();
    expect(screen.getByText('1200 ml')).toBeTruthy();
    expect(screen.getByRole('progressbar')).toBeTruthy();
  });

  it('reads label, value, unit and target as one accessibility sentence', async () => {
    await render(<MetricIndicator label="Agua" value={1200} unit="ml" target={2000} />);
    expect(screen.getByLabelText('Agua: 1200 ml de 2000 ml')).toBeTruthy();
  });

  it('omits the progress bar without a target or with a target of 0', async () => {
    await render(<MetricIndicator label="Pasos" value={300} unit="pasos" target={0} />);
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.getByLabelText('Pasos: 300 pasos')).toBeTruthy();
  });
});
