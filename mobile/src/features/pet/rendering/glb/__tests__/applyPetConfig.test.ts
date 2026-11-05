import { Color, Mesh, MeshStandardMaterial } from 'three';
import type { Object3D } from 'three';

import { createDefaultPetConfig } from '../../../domain/petConfig';
import { applyPetConfig } from '../applyPetConfig';
import { createPetFixture } from '../testing/petModelFixture';

function materialByName(root: Object3D, name: string): MeshStandardMaterial {
  let found: MeshStandardMaterial | undefined;
  root.traverse((node) => {
    if (node instanceof Mesh && node.material instanceof MeshStandardMaterial) {
      if (node.material.name === name) {
        found = node.material;
      }
    }
  });
  if (found === undefined) {
    throw new Error(`Material ${name} not found`);
  }
  return found;
}

function influence(root: Object3D, nodeName: string): number {
  const mesh = root.getObjectByName(nodeName) as Mesh;
  return (mesh.morphTargetInfluences as number[])[0];
}

const hex = (material: MeshStandardMaterial): string => `#${material.color.getHexString().toUpperCase()}`;

describe('applyPetConfig', () => {
  const baseConfig = createDefaultPetConfig('fox');

  it('applies the body color only to mat_body', () => {
    const model = createPetFixture();
    const chestBefore = hex(materialByName(model, 'mat_chest'));
    const eyeBefore = hex(materialByName(model, 'mat_eye'));

    applyPetConfig(model, { ...baseConfig, bodyColor: '#A55EEA', eyeColor: eyeBefore });

    expect(hex(materialByName(model, 'mat_body'))).toBe('#A55EEA');
    expect(hex(materialByName(model, 'mat_chest'))).toBe(chestBefore);
    expect(hex(materialByName(model, 'mat_eye'))).toBe(eyeBefore);
  });

  it('applies the eye color only to mat_eye', () => {
    const model = createPetFixture();
    const bodyBefore = hex(materialByName(model, 'mat_body'));

    applyPetConfig(model, { ...baseConfig, eyeColor: '#54A0FF', bodyColor: bodyBefore });

    expect(hex(materialByName(model, 'mat_eye'))).toBe('#54A0FF');
    expect(hex(materialByName(model, 'mat_body'))).toBe(bodyBefore);
  });

  it('keeps the secondary colors when the body and eye colors change', () => {
    const model = createPetFixture();
    const tipBefore = hex(materialByName(model, 'mat_tail_tip'));
    applyPetConfig(model, { ...baseConfig, bodyColor: '#FF6B6B', eyeColor: '#54A0FF' });
    expect(hex(materialByName(model, 'mat_tail_tip'))).toBe(tipBefore);
  });

  it('keeps the base color map when tinting', () => {
    const model = createPetFixture({ withBodyTexture: true });
    const body = materialByName(model, 'mat_body');
    const map = body.map;
    applyPetConfig(model, { ...baseConfig, bodyColor: '#1DD1A1' });
    expect(body.map).toBe(map);
    expect(body.color).toEqual(new Color('#1DD1A1'));
  });

  it('sets the eye morph target influence to 1 for large eyes and 0 for normal eyes', () => {
    const model = createPetFixture();
    applyPetConfig(model, { ...baseConfig, eyeSize: 'large' });
    expect(influence(model, 'Eye_L')).toBe(1);
    expect(influence(model, 'Eye_R')).toBe(1);
    applyPetConfig(model, { ...baseConfig, eyeSize: 'normal' });
    expect(influence(model, 'Eye_L')).toBe(0);
    expect(influence(model, 'Eye_R')).toBe(0);
  });

  it('sets the ear morph target influence to 1 for large ears and 0 for small ears', () => {
    const model = createPetFixture();
    applyPetConfig(model, { ...baseConfig, earSize: 'large' });
    expect(influence(model, 'Ear_L')).toBe(1);
    expect(influence(model, 'Ear_R')).toBe(1);
    applyPetConfig(model, { ...baseConfig, earSize: 'small' });
    expect(influence(model, 'Ear_L')).toBe(0);
  });

  it('does not create or dispose any geometry or material', () => {
    const model = createPetFixture();
    const disposals = jest.fn();
    const materials = new Set<unknown>();
    const geometries = new Set<unknown>();
    model.traverse((node) => {
      if (node instanceof Mesh) {
        node.geometry.addEventListener('dispose', disposals);
        (node.material as MeshStandardMaterial).addEventListener('dispose', disposals);
        materials.add(node.material);
        geometries.add(node.geometry);
      }
    });

    applyPetConfig(model, { ...baseConfig, bodyColor: '#A55EEA', eyeSize: 'large', earSize: 'large' });

    const after = { materials: new Set<unknown>(), geometries: new Set<unknown>() };
    model.traverse((node) => {
      if (node instanceof Mesh) {
        after.materials.add(node.material);
        after.geometries.add(node.geometry);
      }
    });
    expect(disposals).not.toHaveBeenCalled();
    expect(after.materials).toEqual(materials);
    expect(after.geometries).toEqual(geometries);
  });

  it('does not throw when a material or morph target is missing', () => {
    const model = createPetFixture({ omit: ['mat_eye'], withoutMorphTargets: ['Ear_L'] });
    expect(() => applyPetConfig(model, { ...baseConfig, earSize: 'large' })).not.toThrow();
  });
});
