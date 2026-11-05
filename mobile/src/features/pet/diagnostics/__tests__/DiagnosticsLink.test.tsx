import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { DiagnosticsLink } from '../DiagnosticsLink';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

describe('DiagnosticsLink', () => {
  beforeEach(() => {
    jest.mocked(router.push).mockClear();
  });

  it('renders nothing when diagnostics are disabled (production)', async () => {
    await render(<DiagnosticsLink enabled={false} />);
    expect(screen.queryByLabelText('Open GLB diagnostics')).toBeNull();
  });

  it('opens the diagnostics route when enabled', async () => {
    await render(<DiagnosticsLink enabled />);

    await fireEvent.press(screen.getByLabelText('Open GLB diagnostics'));

    expect(router.push).toHaveBeenCalledWith('/pet-diagnostics');
  });

  it('follows __DEV__ by default', async () => {
    await render(<DiagnosticsLink />);
    expect(screen.queryByLabelText('Open GLB diagnostics') !== null).toBe(__DEV__);
  });

  it('has a touch target of at least 44 points', async () => {
    await render(<DiagnosticsLink enabled />);
    const style = screen.getByLabelText('Open GLB diagnostics').props.style as { minHeight?: number };
    const flattened = Array.isArray(style) ? Object.assign({}, ...style) : style;
    expect(flattened.minHeight).toBeGreaterThanOrEqual(44);
  });
});
