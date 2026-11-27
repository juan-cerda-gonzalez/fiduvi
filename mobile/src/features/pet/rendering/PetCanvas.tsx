import { Canvas } from '@react-three/fiber/native';
import { useEffect, useMemo, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { GestureDetector, useCompetingGestures, useTapGesture } from 'react-native-gesture-handler';

import type { PetConfig } from '../domain/petConfig';
import { validatePetConfig } from '../domain/petConfigValidation';
import { PetAnimation } from './animation/PetAnimation';
import type { PetExercise } from './animation/petMotion';
import { PetScene } from './PetScene';
import { usePetRotation } from './usePetRotation';
import { useReduceMotion } from '@/utils/useReduceMotion';

type PetCanvasProps = {
  config: PetConfig;
  /** Plays the exercise greetings and idle motion. Default false: the pet keeps its static display pose. */
  animated?: boolean;
  /** Exercise the pet greets with (default 'wave'). */
  exercise?: PetExercise;
  /** When animated, each change replays the exercise (it also plays on mount). */
  greetingKey?: number;
  /** Called on a tap on the pet; a drag still rotates it and does not call this. */
  onPetPress?: () => void;
};

function useIsAppActive(): boolean {
  const [isActive, setIsActive] = useState<boolean>(AppState.currentState === 'active');

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setIsActive(state === 'active');
    });
    return () => subscription.remove();
  }, []);

  return isActive;
}

export function PetCanvas({
  config,
  animated = false,
  exercise = 'wave',
  greetingKey,
  onPetPress,
}: PetCanvasProps): React.JSX.Element {
  const { rotation, gesture: panGesture } = usePetRotation();
  const isAppActive = useIsAppActive();
  const reduceMotion = useReduceMotion();
  const [animation] = useState(() => new PetAnimation());
  const { config: validConfig, issues } = useMemo(() => validatePetConfig(config), [config]);

  // Tap and pan compete: the first gesture to activate wins, so a drag never counts as a tap.
  const tapGesture = useTapGesture({ runOnJS: true, onActivate: () => onPetPress?.() });
  const gesture = useCompetingGestures(panGesture, tapGesture);

  useEffect(() => {
    if (__DEV__ && issues.length > 0) {
      console.warn('Invalid PetConfig was normalized:', JSON.stringify(issues));
    }
  }, [issues]);

  useEffect(() => {
    if (animated) {
      animation.requestGreeting(exercise);
    }
  }, [animated, exercise, greetingKey, animation]);

  return (
    <GestureDetector gesture={gesture}>
      <View style={styles.container}>
        <Canvas frameloop={isAppActive ? 'always' : 'never'}>
          <PetScene
            config={validConfig}
            rotation={rotation}
            animation={animated ? animation : undefined}
            reduceMotion={reduceMotion}
          />
        </Canvas>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
