import { useFrame } from '@react-three/fiber/native';
import { useRef } from 'react';
import type { Group } from 'three';

import type { PetConfig } from '../domain/petConfig';
import { applyPetMotion } from './animation/applyPetMotion';
import type { PetAnimation } from './animation/PetAnimation';
import { computePetMotion } from './animation/petMotion';
import { PetModel } from './PetModel';
import type { PetRotation } from './petRotation';

/** Fits the largest species inside the default camera frustum, in portrait and landscape. */
const PET_DISPLAY_SCALE = 1.4;
const PET_DISPLAY_OFFSET_Y = -1.1;

type PetSceneProps = {
  config: PetConfig;
  rotation: PetRotation;
  /** When set, the pet plays the exercise greetings and idle motion (see `animation/petMotion.ts`). */
  animation?: PetAnimation;
  reduceMotion?: boolean;
};

export function PetScene({ config, rotation, animation, reduceMotion = false }: PetSceneProps): React.JSX.Element {
  const groupRef = useRef<Group>(null);
  const hopGroupRef = useRef<Group>(null);
  const modelGroupRef = useRef<Group>(null);

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = rotation.y;
      groupRef.current.rotation.x = rotation.x;
    }
    if (animation === undefined) {
      return;
    }
    const time = state.clock.elapsedTime;
    const motion = computePetMotion({
      exercise: animation.exercise,
      elapsed: animation.elapsed(time),
      time,
      reduceMotion,
    });
    if (hopGroupRef.current) {
      hopGroupRef.current.position.y = motion.hop;
    }
    applyPetMotion(modelGroupRef.current, motion);
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[2, 3, 4]} intensity={1.2} />
      <group ref={groupRef}>
        <group ref={hopGroupRef}>
          <group ref={modelGroupRef} position={[0, PET_DISPLAY_OFFSET_Y, 0]} scale={PET_DISPLAY_SCALE}>
            <PetModel config={config} />
          </group>
        </group>
      </group>
    </>
  );
}
