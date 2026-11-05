import type { SpeciesId } from '../domain/petSpecies';
import { PROFESSIONAL_FOX_GLB_ASSET, PROVISIONAL_FOX_GLB_ASSET, PROVISIONAL_WOLF_GLB_ASSET } from '../rendering/glbAssets';
import { FoxModel } from '../rendering/species/FoxModel';
import { WolfModel } from '../rendering/species/WolfModel';
import type { SpeciesModelProps } from '../rendering/speciesModelProps';

export const DIAGNOSTICS_TARGET_IDS = ['provisionalFox', 'professionalFox', 'provisionalWolf'] as const;
export type DiagnosticsTargetId = (typeof DIAGNOSTICS_TARGET_IDS)[number];
export type DiagnosticsPoseMode = 'display' | 'bind';

/** A new key remounts the production model, which is what makes it report its status again. */
export function diagnosticsModelKey(target: DiagnosticsTargetId, poseMode: DiagnosticsPoseMode, runId: number): string {
  return `${target}:${poseMode}:${runId}`;
}

export type DiagnosticsTarget = {
  readonly label: string;
  readonly asset: number;
  /** Rigged models are validated like final models (the armature is required). */
  readonly isFinal: boolean;
  readonly speciesId: SpeciesId;
  readonly Fallback: (props: SpeciesModelProps) => React.JSX.Element;
};

/**
 * Models the temporary diagnostics screen can load through the production path. The professional fox
 * is reachable here while its `ENABLE_PROFESSIONAL_FOX` gate is closed, so it can be checked on a device.
 */
export const DIAGNOSTICS_TARGETS: Readonly<Record<DiagnosticsTargetId, DiagnosticsTarget>> = {
  provisionalFox: {
    label: 'Provisional fox',
    asset: PROVISIONAL_FOX_GLB_ASSET,
    isFinal: false,
    speciesId: 'fox',
    Fallback: FoxModel,
  },
  professionalFox: {
    label: 'Professional fox',
    asset: PROFESSIONAL_FOX_GLB_ASSET,
    isFinal: true,
    speciesId: 'fox',
    Fallback: FoxModel,
  },
  provisionalWolf: {
    label: 'Provisional wolf',
    asset: PROVISIONAL_WOLF_GLB_ASSET,
    isFinal: false,
    speciesId: 'wolf',
    Fallback: WolfModel,
  },
};
