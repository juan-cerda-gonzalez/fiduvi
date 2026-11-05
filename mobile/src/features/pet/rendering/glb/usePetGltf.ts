import { useEffect, useState } from 'react';
import type { Object3D } from 'three';

import { applyDisplayPose } from './applyDisplayPose';
import { GLTF_EXTENSIONS_KEY, loadPetModel } from './loadPetModel';
import { createPetModelCache } from './petModelCache';
import type { PetModelCache } from './petModelCache';
import { validatePetModel } from './validatePetModel';
import type { ModelSupportedOptions, PetModelIssue } from './validatePetModel';

export type PetGltfState =
  | { readonly status: 'loading' }
  | {
      readonly status: 'ready';
      readonly scene: Object3D;
      readonly supportedOptions: ModelSupportedOptions;
      /** Tracks of the display pose that could not be applied (the model is still shown). */
      readonly poseIssues: readonly string[];
      /** `false` when the bind pose is shown: the pose was turned off or the model has no `Pose_Display`. */
      readonly poseApplied: boolean;
    }
  | { readonly status: 'error'; readonly issues: readonly PetModelIssue[] };

export type PetGltfSource = {
  readonly asset: number;
  readonly isFinal: boolean;
};

export type PetGltfOptions = {
  /** Shows the relaxed `Pose_Display` pose (default). `false` keeps the bind pose, for diagnostics. */
  readonly applyDisplayPose?: boolean;
};

/** Shared by every species model, so each asset is parsed once. */
export const sharedPetModelCache: PetModelCache<number> = createPetModelCache(loadPetModel);

const LOADING: PetGltfState = { status: 'loading' };

type LoadResult = {
  readonly asset: number;
  readonly isFinal: boolean;
  readonly withDisplayPose: boolean;
  readonly state: PetGltfState;
};

function toErrorState(error: unknown): PetGltfState {
  return {
    status: 'error',
    issues: [
      {
        code: 'missing-model',
        message: error instanceof Error ? error.message : 'The model could not be loaded',
      },
    ],
  };
}

/**
 * Loads, validates and instantiates a GLB model. The result of a load that was cancelled by an
 * unmount or by a change of asset is discarded and its instance released immediately.
 */
export function usePetGltf(
  source: PetGltfSource,
  cache: PetModelCache<number> = sharedPetModelCache,
  options: PetGltfOptions = {},
): PetGltfState {
  const { asset, isFinal } = source;
  const withDisplayPose = options.applyDisplayPose ?? true;
  const [result, setResult] = useState<LoadResult | null>(null);

  useEffect(() => {
    let isCancelled = false;
    let release: (() => void) | undefined;
    const setState = (state: PetGltfState): void => setResult({ asset, isFinal, withDisplayPose, state });

    cache
      .acquire(asset)
      .then((instance) => {
        if (isCancelled) {
          instance.release();
          return;
        }
        const extensionsUsed = instance.scene.userData[GLTF_EXTENSIONS_KEY] as string[] | undefined;
        const { issues, supportedOptions } = validatePetModel(instance.scene, {
          isFinal,
          extensionsUsed,
        });
        if (issues.length > 0) {
          instance.release();
          setState({ status: 'error', issues });
          return;
        }
        // Validation runs on the bind pose; the pose is written to this instance's own bones only.
        const pose = withDisplayPose ? applyDisplayPose(instance.scene) : { applied: false, issues: [] };
        release = instance.release;
        setState({
          status: 'ready',
          scene: instance.scene,
          supportedOptions,
          poseIssues: pose.issues,
          poseApplied: pose.applied,
        });
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setState(toErrorState(error));
        }
      });

    return () => {
      isCancelled = true;
      release?.();
    };
  }, [cache, asset, isFinal, withDisplayPose]);

  // A result that belongs to another asset is stale: report `loading` until the new one arrives.
  return result !== null &&
    result.asset === asset &&
    result.isFinal === isFinal &&
    result.withDisplayPose === withDisplayPose
    ? result.state
    : LOADING;
}
