import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** The system "reduce motion" accessibility setting, kept up to date while mounted. */
export function useReduceMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    // A reported change is newer than the initial value, which may still be loading.
    let ignoresInitialValue = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (!ignoresInitialValue) {
          setReduceMotion(enabled);
        }
      })
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      ignoresInitialValue = true;
      setReduceMotion(enabled);
    });
    return () => {
      ignoresInitialValue = true;
      subscription.remove();
    };
  }, []);

  return reduceMotion;
}
