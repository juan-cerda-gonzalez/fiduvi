import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Short light vibration. Skipped on web; never rejects if the device cannot vibrate. */
export async function playLightHaptic(): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Haptics are a nice-to-have: an unavailable engine must not break the screen.
  }
}
