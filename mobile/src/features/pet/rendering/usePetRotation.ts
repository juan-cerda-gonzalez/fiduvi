import { useState } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import type { PanGesture } from 'react-native-gesture-handler';

import { PetRotation } from './petRotation';

type UsePetRotationResult = {
  rotation: PetRotation;
  gesture: PanGesture;
};

export function usePetRotation(): UsePetRotationResult {
  const [rotation] = useState<PetRotation>(() => new PetRotation());

  const gesture = Gesture.Pan()
    .runOnJS(true)
    .onBegin(() => rotation.begin())
    .onUpdate((event) => rotation.update(event.translationX, event.translationY));

  return { rotation, gesture };
}
