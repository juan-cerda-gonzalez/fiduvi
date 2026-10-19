import { PET_SPECIES, SPECIES_IDS } from '../../domain/petSpecies';
import { EAR_SIZE_SCALE, EYE_SIZE_SCALE, computePetLayout } from '../petLayout';

describe('computePetLayout', () => {
  describe.each(SPECIES_IDS)('%s', (speciesId) => {
    const proportions = PET_SPECIES[speciesId].proportions;
    const layout = computePetLayout(proportions, { eyeSize: 'normal', earSize: 'small' });

    it('rests the four legs on the ground', () => {
      expect(layout.legs).toHaveLength(4);
      layout.legs.forEach((leg) => {
        expect(leg.position[1] - leg.scale[1] / 2).toBeCloseTo(0);
      });
    });

    it('places the head in front of the body and above the legs', () => {
      expect(layout.head.position[2]).toBeGreaterThan(layout.body.position[2]);
      expect(layout.head.position[1]).toBeGreaterThan(proportions.legLength);
    });

    it('places the muzzle tip in front of the head', () => {
      const muzzleTipZ = layout.muzzle.position[2] + layout.muzzle.scale[1] / 2;
      expect(muzzleTipZ).toBeGreaterThan(layout.head.position[2] + layout.head.scale[0]);
    });

    it('places the eyes symmetrically in front of the head center', () => {
      expect(layout.eyes.left.position[0]).toBeCloseTo(-layout.eyes.right.position[0]);
      expect(layout.eyes.left.position[2]).toBeGreaterThan(layout.head.position[2]);
    });

    it('places the ears symmetrically above the head center', () => {
      expect(layout.ears.left.position[0]).toBeCloseTo(-layout.ears.right.position[0]);
      expect(layout.ears.left.position[1]).toBeGreaterThan(layout.head.position[1]);
    });

    it('places the tail behind the body', () => {
      expect(layout.tail.pivot[2]).toBeLessThan(layout.body.position[2]);
    });

    it('produces only finite numbers', () => {
      expect(JSON.stringify(layout)).not.toMatch(/null|NaN|Infinity/);
    });
  });

  it('grows the eyes when the eye size is large', () => {
    const proportions = PET_SPECIES.fox.proportions;
    const normal = computePetLayout(proportions, { eyeSize: 'normal', earSize: 'small' });
    const large = computePetLayout(proportions, { eyeSize: 'large', earSize: 'small' });
    expect(large.eyes.left.radius).toBeGreaterThan(normal.eyes.left.radius);
    expect(large.eyes.left.radius / normal.eyes.left.radius).toBeCloseTo(
      EYE_SIZE_SCALE.large / EYE_SIZE_SCALE.normal,
    );
  });

  it('grows the ears when the ear size is large and keeps them anchored on the head', () => {
    const proportions = PET_SPECIES.wolf.proportions;
    const small = computePetLayout(proportions, { eyeSize: 'normal', earSize: 'small' });
    const large = computePetLayout(proportions, { eyeSize: 'normal', earSize: 'large' });
    expect(large.ears.left.scale[1]).toBeGreaterThan(small.ears.left.scale[1]);
    expect(large.ears.left.scale[1] / small.ears.left.scale[1]).toBeCloseTo(
      EAR_SIZE_SCALE.large / EAR_SIZE_SCALE.small,
    );
    const baseOf = (ear: typeof small.ears.left): number => ear.position[1] - ear.scale[1] / 2;
    expect(baseOf(large.ears.left)).toBeLessThan(small.head.position[1] + small.head.scale[0]);
    expect(baseOf(large.ears.left)).toBeCloseTo(baseOf(small.ears.left) - 0, 0);
  });

  it('gives wolf and fox visibly different muzzle, ear and tail geometry', () => {
    const options = { eyeSize: 'normal', earSize: 'small' } as const;
    const wolf = computePetLayout(PET_SPECIES.wolf.proportions, options);
    const fox = computePetLayout(PET_SPECIES.fox.proportions, options);
    expect(fox.muzzle.scale).not.toEqual(wolf.muzzle.scale);
    expect(fox.ears.left.scale).not.toEqual(wolf.ears.left.scale);
    expect(fox.tail.scale).not.toEqual(wolf.tail.scale);
    expect(fox.tail.rotationX).not.toBe(wolf.tail.rotationX);
  });
});
