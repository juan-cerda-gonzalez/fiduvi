import { Canvas } from '@react-three/fiber/native';
import { useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import type { PetConfig } from '../domain/petConfig';
import { PetScene } from './PetScene';
import { usePetRotation } from './usePetRotation';

type PetCanvasProps = {
  config: PetConfig;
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

export function PetCanvas({ config }: PetCanvasProps): React.JSX.Element {
  const { rotation, gesture } = usePetRotation();
  const isAppActive = useIsAppActive();

  return (
    <GestureDetector gesture={gesture}>
      <View style={styles.container}>
        <Canvas frameloop={isAppActive ? 'always' : 'never'}>
          <PetScene config={config} rotation={rotation} />
        </Canvas>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
