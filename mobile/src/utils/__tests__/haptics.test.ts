import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { playLightHaptic } from '../haptics';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
}));

const originalOS = Platform.OS;

function setPlatform(os: typeof Platform.OS): void {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

afterEach(() => {
  setPlatform(originalOS);
  jest.mocked(Haptics.impactAsync).mockClear();
});

describe('playLightHaptic', () => {
  it('plays a light impact on iOS', async () => {
    setPlatform('ios');
    await playLightHaptic();
    expect(Haptics.impactAsync).toHaveBeenCalledWith('light');
  });

  it('does nothing on web', async () => {
    setPlatform('web');
    await playLightHaptic();
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
  });

  it('never rejects when the native module fails', async () => {
    setPlatform('android');
    jest.mocked(Haptics.impactAsync).mockRejectedValueOnce(new Error('unavailable'));
    await expect(playLightHaptic()).resolves.toBeUndefined();
  });
});
