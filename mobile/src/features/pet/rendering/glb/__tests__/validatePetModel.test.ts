import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';

import { createPetFixture } from '../testing/petModelFixture';
import { validatePetModel } from '../validatePetModel';

const codes = (issues: readonly { code: string }[]): string[] => issues.map((issue) => issue.code);

describe('validatePetModel', () => {
  it('accepts a conforming model without issues', () => {
    const result = validatePetModel(createPetFixture(), {});
    expect(result.issues).toEqual([]);
  });

  it('reports a missing required material by name', () => {
    const { issues } = validatePetModel(createPetFixture({ omit: ['mat_body'] }), {});
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'missing-material', message: expect.stringContaining('mat_body') }),
      ]),
    );
  });

  it.each(['Ear_L', 'Arm_R', 'Leg_L', 'Tail'])('reports a missing node %s', (nodeName) => {
    const { issues } = validatePetModel(createPetFixture({ omit: [nodeName] }), {});
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'missing-node', message: expect.stringContaining(nodeName) }),
      ]),
    );
  });

  it('reports a root that is not named Pet', () => {
    const model = createPetFixture();
    model.name = 'Other';
    expect(codes(validatePetModel(model, {}).issues)).toContain('missing-root');
  });

  it('reports duplicate material names', () => {
    const { issues } = validatePetModel(createPetFixture({ duplicateBodyMaterial: true }), {});
    expect(codes(issues)).toContain('duplicate-material');
  });

  it('reports a duplicated contract version 2 material', () => {
    const model = createPetFixture();
    ['Ear_L', 'Ear_R'].forEach((earName) => {
      const earTip = new Mesh(new BoxGeometry(0.05, 0.05, 0.05), new MeshStandardMaterial({ name: 'mat_ear_tip' }));
      earTip.position.y = 0.5;
      model.getObjectByName(earName)?.add(earTip);
    });
    const { issues } = validatePetModel(model, {});
    expect(issues).toEqual([
      expect.objectContaining({ code: 'duplicate-material', message: expect.stringContaining('mat_ear_tip') }),
    ]);
  });

  it('accepts the contract version 2 optional materials when each is unique', () => {
    const model = createPetFixture();
    ['mat_ear_tip', 'mat_mouth', 'mat_tongue'].forEach((materialName) => {
      const part = new Mesh(new BoxGeometry(0.05, 0.05, 0.05), new MeshStandardMaterial({ name: materialName }));
      part.position.y = 0.5;
      model.getObjectByName('Head')?.add(part);
    });
    expect(validatePetModel(model, {}).issues).toEqual([]);
  });

  it('reports an origin above the ground', () => {
    expect(codes(validatePetModel(createPetFixture({ offsetY: 0.5 }), {}).issues)).toContain(
      'bad-origin',
    );
  });

  it('reports a root scale other than 1', () => {
    expect(codes(validatePetModel(createPetFixture({ rootScale: 2 }), {}).issues)).toContain(
      'bad-scale',
    );
  });

  it('requires an armature only for final models', () => {
    const noArmature = createPetFixture();
    expect(codes(validatePetModel(noArmature, { isFinal: false }).issues)).not.toContain(
      'missing-armature',
    );
    expect(codes(validatePetModel(noArmature, { isFinal: true }).issues)).toContain(
      'missing-armature',
    );
    expect(
      codes(validatePetModel(createPetFixture({ withArmature: true }), { isFinal: true }).issues),
    ).toEqual([]);
  });

  it.each(['KHR_draco_mesh_compression', 'EXT_meshopt_compression', 'KHR_texture_basisu'])(
    'reports the unsupported extension %s',
    (extension) => {
      const { issues } = validatePetModel(createPetFixture(), { extensionsUsed: [extension] });
      expect(codes(issues)).toContain('unsupported-extension');
    },
  );

  it('accepts the allowed extensions', () => {
    const { issues } = validatePetModel(createPetFixture(), {
      extensionsUsed: ['KHR_mesh_quantization'],
    });
    expect(issues).toEqual([]);
  });

  describe('supported options', () => {
    it('detects both sizes when the morph targets exist', () => {
      expect(validatePetModel(createPetFixture(), {}).supportedOptions).toEqual({
        eyeSize: ['normal', 'large'],
        earSize: ['small', 'large'],
      });
    });

    it('limits ear sizes to the default when an ear has no morph target', () => {
      const { supportedOptions } = validatePetModel(
        createPetFixture({ withoutMorphTargets: ['Ear_L'] }),
        {},
      );
      expect(supportedOptions.earSize).toEqual(['small']);
      expect(supportedOptions.eyeSize).toEqual(['normal', 'large']);
    });
  });

  describe('never throws', () => {
    it.each([[null], [undefined]])('returns issues for %s', (input) => {
      expect(() => validatePetModel(input, {})).not.toThrow();
      expect(validatePetModel(input, {}).issues.length).toBeGreaterThan(0);
    });

    it('returns issues for every required material and node of an empty scene', () => {
      const { issues } = validatePetModel(new Group(), {});
      const messages = issues.map((issue) => issue.message).join('|');
      expect(messages).toContain('mat_body');
      expect(messages).toContain('mat_eye');
      expect(messages).toContain('Ear_L');
      expect(messages).toContain('Leg_R');
    });
  });
});
