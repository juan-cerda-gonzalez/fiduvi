import { useEffect, useMemo } from 'react';
import { Box3, Vector3 } from 'three';
import type { Object3D } from 'three';

import type { SpeciesModelProps } from '../speciesModelProps';
import { applyPetConfig } from './applyPetConfig';
import { usePetGltf } from './usePetGltf';
import type { PetModelIssue } from './validatePetModel';
import type { PetGltfSource } from './usePetGltf';

/** Models are normalized to this height so every species fits the same camera framing. */
export const TARGET_MODEL_HEIGHT = 1.6;

export type GlbModelStatus = 'loading' | 'ready' | 'error';

type GlbPetModelProps = SpeciesModelProps & {
  source: PetGltfSource;
  /** Reports each status change with the validation or load issues (used by the diagnostics screen). */
  onStatusChange?: (status: GlbModelStatus, issues: readonly PetModelIssue[]) => void;
  /** Model rendered when the GLB cannot be loaded or fails validation. */
  Fallback: (props: SpeciesModelProps) => React.JSX.Element;
};

function computeFramingScale(scene: Object3D): number {
  const size = new Box3().setFromObject(scene).getSize(new Vector3());
  return size.y > 0 ? TARGET_MODEL_HEIGHT / size.y : 1;
}

export function GlbPetModel({
  config,
  source,
  Fallback,
  onReady,
  onStatusChange,
  visible = true,
}: GlbPetModelProps): React.JSX.Element | null {
  const state = usePetGltf(source);
  const scene = state.status === 'ready' ? state.scene : null;
  const framingScale = useMemo(() => (scene === null ? 1 : computeFramingScale(scene)), [scene]);

  useEffect(() => {
    if (scene !== null) {
      applyPetConfig(scene, config);
    }
  }, [scene, config]);

  useEffect(() => {
    onStatusChange?.(state.status, state.status === 'error' ? state.issues : []);
    if (state.status === 'ready') {
      onReady?.();
    } else if (state.status === 'error') {
      if (__DEV__) {
        console.warn('Pet GLB model rejected, using the fallback:', JSON.stringify(state.issues));
      }
    }
    // `onReady` is intentionally not a dependency: it must fire once per status change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status]);

  if (state.status === 'error') {
    return <Fallback config={config} onReady={onReady} visible={visible} />;
  }
  if (scene === null) {
    return null;
  }
  return (
    <group visible={visible} scale={framingScale}>
      <primitive object={scene} />
    </group>
  );
}
