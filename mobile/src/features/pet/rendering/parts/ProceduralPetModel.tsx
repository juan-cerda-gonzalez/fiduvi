import { useEffect } from 'react';

import type { ProceduralSpeciesDefinition } from '../../domain/petSpecies';
import { computePetLayout } from '../petLayout';
import type { SpeciesModelProps } from '../speciesModelProps';
import { PetBody } from './PetBody';
import { PetChest } from './PetChest';
import { PetEar } from './PetEar';
import { PetEye } from './PetEye';
import { PetHead } from './PetHead';
import { PetLeg } from './PetLeg';
import { PetTail } from './PetTail';
import { usePetResources } from './petResources';

type ProceduralPetModelProps = SpeciesModelProps & {
  definition: ProceduralSpeciesDefinition;
};

/**
 * Builds a pet from the shared parts using the proportions and accent colors of one species
 * definition. Species model components wrap it, so every species shares the same style.
 */
export function ProceduralPetModel({
  config,
  definition,
  onReady,
  visible = true,
}: ProceduralPetModelProps): React.JSX.Element {
  const { accentColors, proportions } = definition;
  const layout = computePetLayout(proportions, {
    eyeSize: config.eyeSize,
    earSize: config.earSize,
  });
  const resources = usePetResources({
    bodyColor: config.bodyColor,
    eyeColor: config.eyeColor,
  });

  useEffect(() => {
    onReady?.();
    // A procedural model is ready as soon as it mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <group visible={visible}>
      <PetBody resources={resources} transform={layout.body} />
      <PetHead resources={resources} head={layout.head} muzzle={layout.muzzle} nose={layout.nose} />
      <PetEye resources={resources} transform={layout.eyes.left} />
      <PetEye resources={resources} transform={layout.eyes.right} />
      <PetEar resources={resources} transform={layout.ears.left} />
      <PetEar resources={resources} transform={layout.ears.right} />
      {layout.legs.map((leg, index) => (
        <PetLeg key={index} resources={resources} transform={leg} />
      ))}
      <PetTail resources={resources} transform={layout.tail} tipColor={accentColors.tailTip} />
      {accentColors.chest !== undefined ? (
        <PetChest
          geometries={resources.geometries}
          color={accentColors.chest}
          transform={layout.chest}
        />
      ) : null}
    </group>
  );
}
