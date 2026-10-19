import { BufferGeometry, Material, MeshStandardMaterial } from 'three';
import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';

import { createDefaultPetConfig } from '../../domain/petConfig';
import type { PetConfig } from '../../domain/petConfig';
import { PET_SPECIES, SPECIES_IDS } from '../../domain/petSpecies';
import { PetModel } from '../PetModel';
import { ProceduralPetModel } from '../parts/ProceduralPetModel';

type Resources = {
  geometries: Set<BufferGeometry>;
  materials: Set<Material>;
  scales: string[];
};

function collectResources(renderer: ReactTestRenderer): Resources {
  const meshes = renderer.root.findAll((node) => node.type === 'mesh');
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  const scales: string[] = [];
  meshes.forEach((mesh) => {
    geometries.add(mesh.props.geometry as BufferGeometry);
    materials.add(mesh.props.material as Material);
    scales.push(JSON.stringify(mesh.props.scale));
  });
  return { geometries, materials, scales };
}

function hasMaterialColor(materials: Set<Material>, hex: string): boolean {
  return Array.from(materials).some(
    (material) =>
      material instanceof MeshStandardMaterial &&
      `#${material.color.getHexString()}`.toLowerCase() === hex.toLowerCase(),
  );
}

function spyOnDisposal(resources: Resources): jest.SpyInstance[] {
  return [...resources.geometries, ...resources.materials].map((resource) =>
    jest.spyOn(resource, 'dispose'),
  );
}

async function render(config: PetConfig): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(<PetModel config={config} />);
  });
  return renderer;
}

async function update(renderer: ReactTestRenderer, config: PetConfig): Promise<void> {
  await act(async () => {
    renderer.update(<PetModel config={config} />);
  });
}

describe('species model resources', () => {
  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  describe.each(SPECIES_IDS)('%s', (speciesId) => {
    const base: PetConfig = {
      ...createDefaultPetConfig(speciesId),
      bodyColor: '#A55EEA',
      eyeColor: '#FF6B6B',
    };

    it('renders meshes with explicit geometries and materials', async () => {
      const renderer = await render(base);
      const resources = collectResources(renderer);
      expect(resources.geometries.size).toBeGreaterThan(0);
      expect(resources.materials.size).toBeGreaterThan(0);
      expect(hasMaterialColor(resources.materials, base.bodyColor)).toBe(true);
      expect(hasMaterialColor(resources.materials, base.eyeColor)).toBe(true);
      await act(async () => renderer.unmount());
    });

    it('disposes every geometry and material on unmount', async () => {
      const renderer = await render(base);
      const spies = spyOnDisposal(collectResources(renderer));
      expect(spies.length).toBeGreaterThan(0);
      await act(async () => renderer.unmount());
      spies.forEach((spy) => expect(spy).toHaveBeenCalled());
    });

    it('updates the body color in place without creating or disposing resources', async () => {
      const renderer = await render(base);
      const before = collectResources(renderer);
      const spies = spyOnDisposal(before);

      await update(renderer, { ...base, bodyColor: '#1DD1A1' });

      const after = collectResources(renderer);
      expect(after.geometries).toEqual(before.geometries);
      expect(after.materials).toEqual(before.materials);
      expect(hasMaterialColor(after.materials, '#1DD1A1')).toBe(true);
      expect(hasMaterialColor(after.materials, base.bodyColor)).toBe(false);
      spies.forEach((spy) => expect(spy).not.toHaveBeenCalled());
      await act(async () => renderer.unmount());
    });

    it('updates the eye color in place without creating or disposing resources', async () => {
      const renderer = await render(base);
      const before = collectResources(renderer);
      const spies = spyOnDisposal(before);

      await update(renderer, { ...base, eyeColor: '#54A0FF' });

      const after = collectResources(renderer);
      expect(after.geometries).toEqual(before.geometries);
      expect(after.materials).toEqual(before.materials);
      expect(hasMaterialColor(after.materials, '#54A0FF')).toBe(true);
      expect(hasMaterialColor(after.materials, base.eyeColor)).toBe(false);
      spies.forEach((spy) => expect(spy).not.toHaveBeenCalled());
      await act(async () => renderer.unmount());
    });

    it.each([
      ['eye size', { eyeSize: 'large' }],
      ['ear size', { earSize: 'large' }],
    ] as const)(
      'changes the %s by scaling parts without creating or disposing resources',
      async (_label, change) => {
        const renderer = await render(base);
        const before = collectResources(renderer);
        const spies = spyOnDisposal(before);

        await update(renderer, { ...base, ...change });

        const after = collectResources(renderer);
        expect(after.geometries).toEqual(before.geometries);
        expect(after.materials).toEqual(before.materials);
        expect(after.scales).not.toEqual(before.scales);
        spies.forEach((spy) => expect(spy).not.toHaveBeenCalled());
        await act(async () => renderer.unmount());
      },
    );
  });

  describe('accent materials', () => {
    const accentConfig = createDefaultPetConfig('fox');

    it('creates only the body, eye and nose materials for a species without accents', async () => {
      const renderer = await render(createDefaultPetConfig('wolf'));
      expect(collectResources(renderer).materials.size).toBe(3);
      await act(async () => renderer.unmount());
    });

    it('allocates no material that is never drawn', async () => {
      const disposeSpy = jest.spyOn(Material.prototype, 'dispose');
      const renderer = await render(createDefaultPetConfig('wolf'));
      const drawnMaterials = collectResources(renderer).materials.size;
      disposeSpy.mockClear();
      await act(async () => renderer.unmount());
      expect(disposeSpy).toHaveBeenCalledTimes(drawnMaterials);
      disposeSpy.mockRestore();
    });

    it('creates one material per accent part for a species with accents', async () => {
      const renderer = await render(accentConfig);
      expect(collectResources(renderer).materials.size).toBe(5);
      await act(async () => renderer.unmount());
    });

    it('renders the tail tip and the chest with the colors the definition gives them', async () => {
      const definition = {
        ...PET_SPECIES.fox,
        accentColors: { tailTip: '#112233', chest: '#445566' },
      };
      let renderer!: ReactTestRenderer;
      await act(async () => {
        renderer = create(<ProceduralPetModel config={accentConfig} definition={definition} />);
      });
      const { materials } = collectResources(renderer);
      expect(hasMaterialColor(materials, '#112233')).toBe(true);
      expect(hasMaterialColor(materials, '#445566')).toBe(true);
      await act(async () => renderer.unmount());
    });

    it('creates a material only for the accent a species defines', async () => {
      const definition = { ...PET_SPECIES.fox, accentColors: { chest: '#445566' } };
      let renderer!: ReactTestRenderer;
      await act(async () => {
        renderer = create(<ProceduralPetModel config={accentConfig} definition={definition} />);
      });
      const { materials } = collectResources(renderer);
      expect(materials.size).toBe(4);
      expect(hasMaterialColor(materials, '#445566')).toBe(true);
      await act(async () => renderer.unmount());
    });
  });

  it('disposes the previous species resources when the species changes', async () => {
    const renderer = await render(createDefaultPetConfig('wolf'));
    const wolfResources = collectResources(renderer);
    const spies = spyOnDisposal(wolfResources);

    await update(renderer, createDefaultPetConfig('fox'));

    spies.forEach((spy) => expect(spy).toHaveBeenCalled());
    const foxResources = collectResources(renderer);
    foxResources.geometries.forEach((geometry) => expect(wolfResources.geometries).not.toContain(geometry));
    await act(async () => renderer.unmount());
  });
});
