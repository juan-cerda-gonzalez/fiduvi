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
  /**
   * Reports each status change with the validation or load issues, the display pose tracks that
   * could not be applied and whether the display pose is shown (used by the diagnostics screen).
   */
  onStatusChange?: (
    status: GlbModelStatus,
    issues: readonly PetModelIssue[],
    poseIssues: readonly string[],
    poseApplied: boolean,
  ) => void;
  /** Model rendered when the GLB cannot be loaded or fails validation. */
  Fallback: (props: SpeciesModelProps) => React.JSX.Element;
  /** Shows the relaxed `Pose_Display` pose (default); `false` shows the bind pose (diagnostics only). */
  displayPose?: boolean;
};

/** Precise bounds follow the posed skinned vertices, so a posed model is framed by its real size. */
function computeFramingScale(scene: Object3D): number {
  const size = new Box3().setFromObject(scene, true).getSize(new Vector3());
  return size.y > 0 ? TARGET_MODEL_HEIGHT / size.y : 1;
}

export function GlbPetModel({
  config,
  source,
  Fallback,
  onReady,
  onStatusChange,
  visible = true,
  displayPose = true,
}: GlbPetModelProps): React.JSX.Element | null {
  const state = usePetGltf(source, undefined, { applyDisplayPose: displayPose });
  const scene = state.status === 'ready' ? state.scene : null;
  const framingScale = useMemo(() => (scene === null ? 1 : computeFramingScale(scene)), [scene]);

  useEffect(() => {
    if (scene !== null) {
      applyPetConfig(scene, config);
    }
  }, [scene, config]);

  useEffect(() => {
    onStatusChange?.(
      state.status,
      state.status === 'error' ? state.issues : [],
      state.status === 'ready' ? state.poseIssues : [],
      state.status === 'ready' && state.poseApplied,
    );
    if (state.status === 'ready') {
      if (__DEV__ && state.poseIssues.length > 0) {
        console.warn('Pet GLB display pose partially applied:', JSON.stringify(state.poseIssues));
      }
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
