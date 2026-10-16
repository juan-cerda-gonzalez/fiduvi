import { useFrame } from '@react-three/fiber/native';
import { useRef } from 'react';
import type { Group } from 'three';

import type { PetConfig } from '../domain/petConfig';
import { PlaceholderPet } from './PlaceholderPet';
import type { PetRotation } from './petRotation';

type PetSceneProps = {
  config: PetConfig;
  rotation: PetRotation;
};

export function PetScene({ config, rotation }: PetSceneProps): React.JSX.Element {
  const groupRef = useRef<Group>(null);

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.rotation.y = rotation.y;
      groupRef.current.rotation.x = rotation.x;
    }
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[2, 3, 4]} intensity={1.2} />
      <group ref={groupRef}>
        <PlaceholderPet bodyColor={config.bodyColor} />
      </group>
    </>
  );
}
