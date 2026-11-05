import fs from 'fs';
import path from 'path';

import { PROFESSIONAL_FOX_GLB_ASSET, PROVISIONAL_FOX_GLB_ASSET, PROVISIONAL_WOLF_GLB_ASSET } from '../glbAssets';
import { ENABLE_PROFESSIONAL_FOX } from '../glbFeatureFlags';
import { FoxModel } from '../species/FoxModel';
import { createSpeciesModelDescriptors, findDescriptorIssues } from '../speciesModelRegistry';
import type { DescriptorOptions, SpeciesModelDescriptor } from '../speciesModelRegistry';

type GlbDescriptor = Extract<SpeciesModelDescriptor, { kind: 'glb' }>;

function foxDescriptor(options: DescriptorOptions): SpeciesModelDescriptor {
  return createSpeciesModelDescriptors(options).fox;
}

function asGlb(descriptor: SpeciesModelDescriptor): GlbDescriptor {
  if (descriptor.kind !== 'glb') {
    throw new Error('Expected a glb descriptor');
  }
  return descriptor;
}

describe('professional fox activation gate', () => {
  it('ships closed until the iPhone validation of the professional fox passes', () => {
    expect(ENABLE_PROFESSIONAL_FOX).toBe(false);
  });

  it('keeps the provisional fox GLB when the professional gate is closed', () => {
    const fox = asGlb(foxDescriptor({ enableGlbFox: true, enableGlbWolf: true, enableProfessionalFox: false }));

    expect(fox.asset).toBe(PROVISIONAL_FOX_GLB_ASSET);
    expect(fox.license).toBe('pet-provisional-fox');
  });

  it('uses the professional fox GLB with the procedural fallback when the gate is open', () => {
    const fox = asGlb(foxDescriptor({ enableGlbFox: true, enableGlbWolf: true, enableProfessionalFox: true }));

    expect(fox.asset).toBe(PROFESSIONAL_FOX_GLB_ASSET);
    expect(fox.license).toBe('pet-fox');
    expect(fox.fallback).toBe(FoxModel);
    expect(findDescriptorIssues(fox)).toEqual([]);
  });

  it('keeps the fox procedural when the GLB master switch is off', () => {
    expect(foxDescriptor({ enableGlbFox: false, enableGlbWolf: true, enableProfessionalFox: true }).kind).toBe(
      'procedural',
    );
  });

  it('does not change the wolf', () => {
    const closed = createSpeciesModelDescriptors({ enableGlbFox: true, enableGlbWolf: true, enableProfessionalFox: false });
    const open = createSpeciesModelDescriptors({ enableGlbFox: true, enableGlbWolf: true, enableProfessionalFox: true });

    expect(asGlb(open.wolf).asset).toBe(PROVISIONAL_WOLF_GLB_ASSET);
    expect(open.wolf).toEqual(closed.wolf);
  });

  it('points the professional fox to an existing license record', () => {
    const records = JSON.parse(
      fs.readFileSync(path.resolve(__dirname, '../../../../../assets/models/pets/licenses.json'), 'utf8'),
    ) as Record<string, unknown>;
    expect('pet-fox' in records).toBe(true);
  });

  it('bundles the professional fox GLB with a static require', () => {
    expect(typeof PROFESSIONAL_FOX_GLB_ASSET).toBe('number');
    expect(fs.existsSync(path.resolve(__dirname, '../../../../../assets/models/pets/fox/pet_fox.glb'))).toBe(true);
  });
});
