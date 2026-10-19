import { useFrame } from '@react-three/fiber/native';
import { useRef } from 'react';
import type { Group } from 'three';

import type { PetConfig } from '../domain/petConfig';
import { PetModel } from './PetModel';
import type { PetRotation } from './petRotation';

/** Fits the largest species inside the default camera frustum, in portrait and landscape. */
const PET_DISPLAY_SCALE = 1.4;
const PET_DISPLAY_OFFSET_Y = -1.1;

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
        <group position={[0, PET_DISPLAY_OFFSET_Y, 0]} scale={PET_DISPLAY_SCALE}>
          <PetModel config={config} />
        </group>
      </group>
    </>
  );
}
