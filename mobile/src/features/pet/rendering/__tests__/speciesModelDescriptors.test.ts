import fs from 'fs';
import path from 'path';

import { PET_MODEL_CONTRACT_VERSION } from '../../domain/petModelContract';
import { PET_SPECIES, SPECIES_IDS } from '../../domain/petSpecies';
import { PROVISIONAL_FOX_GLB_ASSET, PROVISIONAL_WOLF_GLB_ASSET } from '../glbAssets';
import { ENABLE_GLB_FOX, ENABLE_GLB_WOLF } from '../glbFeatureFlags';
import { FoxModel } from '../species/FoxModel';
import { WolfModel } from '../species/WolfModel';
import {
  SPECIES_MODELS,
  SPECIES_MODEL_DESCRIPTORS,
  createSpeciesModel,
  createSpeciesModelDescriptors,
  findDescriptorIssues,
  getSpeciesModel,
} from '../speciesModelRegistry';
import type { SpeciesModelDescriptor } from '../speciesModelRegistry';

const glbDescriptor: SpeciesModelDescriptor = {
  kind: 'glb',
  asset: 1,
  contractVersion: PET_MODEL_CONTRACT_VERSION,
  license: 'provisional-fixture',
  isFinal: false,
  fallback: WolfModel,
};

describe('species model descriptors', () => {
  it.each(SPECIES_IDS)('has a descriptor for the defined species %s', (speciesId) => {
    expect(SPECIES_MODEL_DESCRIPTORS[speciesId]).toBeDefined();
  });

  it('has no descriptor for a species without a definition', () => {
    expect(Object.keys(SPECIES_MODEL_DESCRIPTORS).sort()).toEqual(Object.keys(PET_SPECIES).sort());
  });

  it('requires a license reference on every glb descriptor', () => {
    expect(findDescriptorIssues(glbDescriptor)).toEqual([]);
    expect(findDescriptorIssues({ ...glbDescriptor, license: '' })).toEqual([
      expect.stringContaining('license'),
    ]);
    expect(findDescriptorIssues({ ...glbDescriptor, license: '   ' })).toHaveLength(1);
  });

  it('requires a contract version on every glb descriptor', () => {
    expect(findDescriptorIssues({ ...glbDescriptor, contractVersion: 0 })).toHaveLength(1);
  });

  it('reports no issue for any registered descriptor', () => {
    Object.values(SPECIES_MODEL_DESCRIPTORS).forEach((descriptor) =>
      expect(findDescriptorIssues(descriptor)).toEqual([]),
    );
  });

  it('resolves a new glb species to a component without touching the renderer', () => {
    const model = createSpeciesModel(glbDescriptor);
    expect(typeof model).toBe('function');
    expect(model).not.toBe(WolfModel);
  });

  it('returns the procedural component for a procedural descriptor', () => {
    expect(createSpeciesModel({ kind: 'procedural', component: WolfModel })).toBe(WolfModel);
  });

  describe('GLB fox activation gate', () => {
    it('has the gate open after the iPhone validation was recorded (2026-10-20)', () => {
      expect(ENABLE_GLB_FOX).toBe(true);
    });

    it('registers the fox as GLB by default', () => {
      expect(SPECIES_MODEL_DESCRIPTORS.fox.kind).toBe('glb');
    });

    it('registers the fox and the wolf as procedural when the gate is closed', () => {
      const descriptors = createSpeciesModelDescriptors({ enableGlbFox: false, enableGlbWolf: false });
      expect(descriptors.fox.kind).toBe('procedural');
      expect(descriptors.wolf.kind).toBe('procedural');
    });

    it('resolves the fox to the GLB descriptor when the gate is open', () => {
      const descriptors = createSpeciesModelDescriptors({ enableGlbFox: true, enableGlbWolf: false });
      const fox = descriptors.fox;

      expect(fox.kind).toBe('glb');
      if (fox.kind !== 'glb') {
        throw new Error('The fox descriptor must be a glb descriptor');
      }
      expect(fox.asset).toBe(PROVISIONAL_FOX_GLB_ASSET);
      expect(fox.fallback).toBe(FoxModel);
      expect(fox.isFinal).toBe(false);
      expect(findDescriptorIssues(fox)).toEqual([]);
    });

    it('keeps the wolf procedural while its own gate is closed, whatever the fox gate says', () => {
      expect(createSpeciesModelDescriptors({ enableGlbFox: true, enableGlbWolf: false }).wolf.kind).toBe('procedural');
      expect(createSpeciesModelDescriptors({ enableGlbFox: false, enableGlbWolf: false }).wolf.kind).toBe('procedural');
    });

    it('references the fox GLB statically so that Metro bundles it', () => {
      expect(typeof PROVISIONAL_FOX_GLB_ASSET).toBe('number');
    });

    it('points the fox GLB license reference to an existing license record', () => {
      const fox = createSpeciesModelDescriptors({ enableGlbFox: true, enableGlbWolf: false }).fox;
      const records = JSON.parse(
        fs.readFileSync(
          path.resolve(__dirname, '../../../../../assets/models/pets/licenses.json'),
          'utf8',
        ),
      ) as Record<string, unknown>;
      expect(fox.kind === 'glb' && fox.license in records).toBe(true);
    });
  });

  describe('GLB wolf activation gate', () => {
    it('has the wolf gate open after the iPhone check reported by the user (2026-10-21)', () => {
      expect(ENABLE_GLB_WOLF).toBe(true);
    });

    it('registers the wolf as GLB and the fox as GLB by default', () => {
      expect(SPECIES_MODEL_DESCRIPTORS.wolf.kind).toBe('glb');
      expect(SPECIES_MODEL_DESCRIPTORS.fox.kind).toBe('glb');
    });

    it('registers the wolf as procedural when its gate is closed', () => {
      const descriptors = createSpeciesModelDescriptors({ enableGlbFox: true, enableGlbWolf: false });
      expect(descriptors.wolf.kind).toBe('procedural');
    });

    it('resolves the wolf to the GLB descriptor when its gate is open, without changing the fox', () => {
      const descriptors = createSpeciesModelDescriptors({ enableGlbFox: false, enableGlbWolf: true });
      const wolf = descriptors.wolf;

      expect(wolf.kind).toBe('glb');
      if (wolf.kind !== 'glb') {
        throw new Error('The wolf descriptor must be a glb descriptor');
      }
      expect(wolf.asset).toBe(PROVISIONAL_WOLF_GLB_ASSET);
      expect(wolf.fallback).toBe(WolfModel);
      expect(wolf.license).toBe('pet-provisional-wolf');
      expect(wolf.isFinal).toBe(false);
      expect(findDescriptorIssues(wolf)).toEqual([]);
      expect(descriptors.fox.kind).toBe('procedural');
    });

    it('references the wolf GLB statically and points to an existing license record', () => {
      expect(typeof PROVISIONAL_WOLF_GLB_ASSET).toBe('number');
      const records = JSON.parse(
        fs.readFileSync(
          path.resolve(__dirname, '../../../../../assets/models/pets/licenses.json'),
          'utf8',
        ),
      ) as Record<string, unknown>;
      expect('pet-provisional-wolf' in records).toBe(true);
    });
  });

  it('keeps the registered models in sync with the descriptors', () => {
    SPECIES_IDS.forEach((speciesId) => {
      expect(getSpeciesModel(speciesId)).toBe(SPECIES_MODELS[speciesId]);
    });
  });
});
