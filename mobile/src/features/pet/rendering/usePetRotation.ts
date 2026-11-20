import { useState } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import type { PanGesture } from 'react-native-gesture-handler';

import { PetRotation } from './petRotation';

/** Three-quarter view, so muzzle, ears and tail are visible before the first drag. */
const INITIAL_YAW_RADIANS = 0.6;

type UsePetRotationResult = {
  rotation: PetRotation;
  gesture: PanGesture;
};

export function usePetRotation(): UsePetRotationResult {
  const [rotation] = useState<PetRotation>(() => new PetRotation(INITIAL_YAW_RADIANS));

  // `PetRotation` is a plain object read in `useFrame`, so the callbacks must run on the JS thread.
  const gesture = usePanGesture({
    runOnJS: true,
    onBegin: () => rotation.begin(),
    onUpdate: (event) => rotation.update(event.translationX, event.translationY),
  });

  return { rotation, gesture };
}
