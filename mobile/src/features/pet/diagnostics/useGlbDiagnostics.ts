import { useEffect, useState } from 'react';
import type { Object3D } from 'three';
import { Mesh } from 'three';

import { DEFAULT_FILE_READERS } from '../rendering/glb/defaultFileReaders';
import { GLTF_EXTENSIONS_KEY, loadPetModelDetailed } from '../rendering/glb/loadPetModel';
import type { PetModelLoadReport } from '../rendering/glb/loadPetModelWithReport';
import { probeFileReaders, readLocalFile } from '../rendering/glb/readLocalFile';
import type { FileReadAttempt } from '../rendering/glb/readLocalFile';
import { validatePetModel } from '../rendering/glb/validatePetModel';
import type { PetModelIssue } from '../rendering/glb/validatePetModel';
import { extractEmbeddedImages } from './embeddedImages';
import type { EmbeddedImage } from './embeddedImages';

export type GlbDiagnostics = {
  readonly isDone: boolean;
  readonly load: PetModelLoadReport;
  readonly loadError?: string;
  readonly readProbe: readonly FileReadAttempt[];
  readonly validationIssues: readonly PetModelIssue[];
  readonly images: readonly EmbeddedImage[];
};

const EMPTY_LOAD: PetModelLoadReport = { steps: [], readAttempts: [] };

const INITIAL: GlbDiagnostics = {
  isDone: false,
  load: EMPTY_LOAD,
  readProbe: [],
  validationIssues: [],
  images: [],
};

function disposeModel(root: Object3D): void {
  root.traverse((node) => {
    if (node instanceof Mesh) {
      node.geometry.dispose();
      (Array.isArray(node.material) ? node.material : [node.material]).forEach((m) => m.dispose());
    }
  });
}

/**
 * Loads the asset on its own (outside the production cache) and collects everything the screen
 * needs: the load report with real errors, every read strategy tried separately, the validation
 * result and the embedded images. `runId` restarts the run.
 */
export function useGlbDiagnostics(asset: number, runId: number, isFinal = false): GlbDiagnostics {
  const [result, setResult] = useState<{ key: string; value: GlbDiagnostics } | null>(null);
  const key = `${asset}:${runId}`;

  useEffect(() => {
    let isCancelled = false;

    (async () => {
      const loaded = await loadPetModelDetailed(asset);
      const validationIssues = loaded.root
        ? validatePetModel(loaded.root, {
            isFinal,
            extensionsUsed: loaded.root.userData[GLTF_EXTENSIONS_KEY] as string[] | undefined,
          }).issues
        : [];
      if (loaded.root) {
        disposeModel(loaded.root);
      }

      const localUri = loaded.report.localUri;
      let readProbe: FileReadAttempt[] = [];
      let images: EmbeddedImage[] = [];
      if (localUri !== undefined) {
        readProbe = await probeFileReaders(localUri, DEFAULT_FILE_READERS);
        try {
          images = extractEmbeddedImages((await readLocalFile(localUri, DEFAULT_FILE_READERS)).buffer);
        } catch {
          images = [];
        }
      }

      if (!isCancelled) {
        setResult({
          key,
          value: {
            isDone: true,
            load: loaded.report,
            loadError: loaded.error?.message,
            readProbe,
            validationIssues,
            images,
          },
        });
      }
    })().catch((error: unknown) => {
      if (!isCancelled) {
        setResult({
          key,
          value: { ...INITIAL, isDone: true, loadError: error instanceof Error ? error.message : String(error) },
        });
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [asset, key, isFinal]);

  return result !== null && result.key === key ? result.value : INITIAL;
}
