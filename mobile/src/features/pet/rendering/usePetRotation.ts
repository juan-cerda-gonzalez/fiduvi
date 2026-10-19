import { useState } from 'react';
import { Gesture } from 'react-native-gesture-handler';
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

  const gesture = Gesture.Pan()
    .runOnJS(true)
    .onBegin(() => rotation.begin())
    .onUpdate((event) => rotation.update(event.translationX, event.translationY));

  return { rotation, gesture };
}
