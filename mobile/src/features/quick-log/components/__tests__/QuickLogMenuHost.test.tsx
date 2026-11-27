import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { QuickLogProvider } from '../../state/QuickLogProvider';
import { QuickLogMenuHost } from '../QuickLogMenuHost';

const mockPush = jest.fn();
const mockMenu: { onDismiss?: () => void } = {};

jest.mock('expo-router', () => ({ router: { push: (href: string) => mockPush(href) } }));

// The native sheet reports its dismissal asynchronously; the mock lets the test decide when.
jest.mock('../QuickLogMenu', () => {
  const { Pressable: MockPressable } = jest.requireActual<typeof import('react-native')>('react-native');
  type MockMenuProps = { onSelect: (kind: string) => void; onDismiss?: () => void };
  return {
    QuickLogMenu: ({ onSelect, onDismiss }: MockMenuProps) => {
      mockMenu.onDismiss = onDismiss;
      return (
        <>
          <MockPressable testID="select-water" onPress={() => onSelect('water')} />
          <MockPressable testID="select-meal" onPress={() => onSelect('meal')} />
        </>
      );
    },
  };
});

const originalOS = Platform.OS;

function setPlatform(os: typeof Platform.OS): void {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

async function renderHost(os: typeof Platform.OS): Promise<void> {
  setPlatform(os);
  await render(
    <QuickLogProvider>
      <QuickLogMenuHost />
    </QuickLogProvider>,
  );
}

async function advanceTime(milliseconds: number): Promise<void> {
  await act(async () => {
    jest.advanceTimersByTime(milliseconds);
  });
}

beforeEach(() => {
  jest.useFakeTimers();
  mockPush.mockClear();
});

afterEach(() => {
  jest.useRealTimers();
  setPlatform(originalOS);
});

describe('QuickLogMenuHost', () => {
  it('waits on iOS for the sheet to report its dismissal and opens the form once', async () => {
    await renderHost('ios');
    await fireEvent.press(screen.getByTestId('select-water'));
    await advanceTime(500);
    expect(mockPush).not.toHaveBeenCalled();
    await act(async () => {
      mockMenu.onDismiss?.();
    });
    await advanceTime(5000);
    expect(mockPush.mock.calls).toEqual([['/log/water']]);
  });

  it('still opens the form on iOS when the dismissal is never reported', async () => {
    await renderHost('ios');
    await fireEvent.press(screen.getByTestId('select-water'));
    await advanceTime(1000);
    expect(mockPush.mock.calls).toEqual([['/log/water']]);
  });

  it('opens the form on Android after the closing animation', async () => {
    await renderHost('android');
    await fireEvent.press(screen.getByTestId('select-water'));
    await advanceTime(350);
    expect(mockPush.mock.calls).toEqual([['/log/water']]);
  });

  it('restarts the delay when a second action is pressed before the sheet closes', async () => {
    await renderHost('android');
    await fireEvent.press(screen.getByTestId('select-water'));
    await advanceTime(300);
    await fireEvent.press(screen.getByTestId('select-meal'));
    await advanceTime(100);
    expect(mockPush).not.toHaveBeenCalled();
    await advanceTime(250);
    expect(mockPush.mock.calls).toEqual([['/log/meal']]);
  });
});
