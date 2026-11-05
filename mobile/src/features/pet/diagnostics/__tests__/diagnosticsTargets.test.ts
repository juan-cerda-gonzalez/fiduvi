import { PROFESSIONAL_FOX_GLB_ASSET, PROVISIONAL_FOX_GLB_ASSET, PROVISIONAL_WOLF_GLB_ASSET } from '../../rendering/glbAssets';
import { FoxModel } from '../../rendering/species/FoxModel';
import { DIAGNOSTICS_TARGETS, DIAGNOSTICS_TARGET_IDS } from '../diagnosticsTargets';

describe('diagnostics targets', () => {
  it('offers the provisional fox, the professional fox and the provisional wolf', () => {
    expect(DIAGNOSTICS_TARGET_IDS).toEqual(['provisionalFox', 'professionalFox', 'provisionalWolf']);
  });

  it('loads the professional fox asset as a final model with the procedural fox as fallback', () => {
    expect(DIAGNOSTICS_TARGETS.professionalFox).toEqual(
      expect.objectContaining({
        asset: PROFESSIONAL_FOX_GLB_ASSET,
        isFinal: true,
        speciesId: 'fox',
        Fallback: FoxModel,
      }),
    );
  });

  it('keeps the provisional assets as provisional models', () => {
    expect(DIAGNOSTICS_TARGETS.provisionalFox).toEqual(
      expect.objectContaining({ asset: PROVISIONAL_FOX_GLB_ASSET, isFinal: false, speciesId: 'fox' }),
    );
    expect(DIAGNOSTICS_TARGETS.provisionalWolf).toEqual(
      expect.objectContaining({ asset: PROVISIONAL_WOLF_GLB_ASSET, isFinal: false, speciesId: 'wolf' }),
    );
  });
});
