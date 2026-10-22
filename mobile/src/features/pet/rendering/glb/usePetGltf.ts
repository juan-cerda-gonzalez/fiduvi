import { useEffect, useState } from 'react';
import type { Object3D } from 'three';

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
    }
  | { readonly status: 'error'; readonly issues: readonly PetModelIssue[] };

export type PetGltfSource = {
  readonly asset: number;
  readonly isFinal: boolean;
};

/** Shared by every species model, so each asset is parsed once. */
export const sharedPetModelCache: PetModelCache<number> = createPetModelCache(loadPetModel);

const LOADING: PetGltfState = { status: 'loading' };

type LoadResult = {
  readonly asset: number;
  readonly isFinal: boolean;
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
): PetGltfState {
  const { asset, isFinal } = source;
  const [result, setResult] = useState<LoadResult | null>(null);

  useEffect(() => {
    let isCancelled = false;
    let release: (() => void) | undefined;
    const setState = (state: PetGltfState): void => setResult({ asset, isFinal, state });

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
        release = instance.release;
        setState({ status: 'ready', scene: instance.scene, supportedOptions });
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
  }, [cache, asset, isFinal]);

  // A result that belongs to another asset is stale: report `loading` until the new one arrives.
  return result !== null && result.asset === asset && result.isFinal === isFinal
    ? result.state
    : LOADING;
}
