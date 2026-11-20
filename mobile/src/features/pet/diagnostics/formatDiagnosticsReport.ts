import type { FileReadAttempt } from '../rendering/glb/readLocalFile';
import type { PetModelLoadReport } from '../rendering/glb/loadPetModelWithReport';
import type { PetModelIssue } from '../rendering/glb/validatePetModel';

export type DiagnosticsSnapshot = {
  readonly generatedAt: string;
  readonly platform: string;
  readonly assetLabel: string;
  readonly load: PetModelLoadReport;
  readonly loadError?: string;
  readonly readProbe: readonly FileReadAttempt[];
  readonly validationIssues: readonly PetModelIssue[];
  readonly embeddedImages: readonly { readonly mimeType: string; readonly bytes: number }[];
  /** What React Native `Image` did with the embedded PNG: 'pending', 'loaded' or 'error: <message>'. */
  readonly reactNativeImage: string;
  /** 'fallback' means the production path rejected the GLB and rendered the procedural model. */
  readonly productionPath: 'loading' | 'ready' | 'fallback';
  /** Pose requested from the production path: the relaxed display pose or the rig bind pose. */
  readonly poseMode?: 'display' | 'bind';
  /** Display pose tracks that could not be applied; informative, they do not fail the verdict. */
  readonly poseIssues?: readonly string[];
  /** Whether the production path really applied the display pose; `false` with no clip in the model. */
  readonly poseApplied?: boolean;
};

const POSE_LABELS: Readonly<Record<'display' | 'bind', string>> = {
  display: 'display (Pose_Display)',
  bind: 'bind (rig rest pose)',
};
const POSE_NOT_APPLIED_LABEL = 'display requested, NOT applied (no Pose_Display clip)';

function describePose(snapshot: DiagnosticsSnapshot, poseMode: 'display' | 'bind'): string {
  const isMissing = poseMode === 'display' && snapshot.productionPath === 'ready' && snapshot.poseApplied === false;
  return isMissing ? POSE_NOT_APPLIED_LABEL : POSE_LABELS[poseMode];
}

type Verdict = 'PASS' | 'FAIL' | 'PENDING';

function decideVerdict(snapshot: DiagnosticsSnapshot): Verdict {
  const hasFailedStep = snapshot.load.steps.some((step) => step.status === 'failed');
  if (
    snapshot.loadError !== undefined ||
    (snapshot.load.textureErrors?.length ?? 0) > 0 ||
    hasFailedStep ||
    snapshot.validationIssues.length > 0 ||
    snapshot.productionPath === 'fallback' ||
    snapshot.reactNativeImage.startsWith('error')
  ) {
    return 'FAIL';
  }
  const isPending =
    snapshot.productionPath === 'loading' ||
    snapshot.reactNativeImage === 'pending' ||
    snapshot.load.steps.length === 0;
  return isPending ? 'PENDING' : 'PASS';
}

function formatAttempt(attempt: FileReadAttempt): string {
  return attempt.ok
    ? `${attempt.strategy}: ok (${attempt.bytes ?? 0} bytes, ${attempt.durationMs} ms)`
    : `${attempt.strategy}: FAILED (${attempt.durationMs} ms): ${attempt.error ?? 'unknown error'}`;
}

/** Plain text that the user can share from the device. Contains no personal data. */
export function formatDiagnosticsReport(snapshot: DiagnosticsSnapshot): string {
  const lines: string[] = [
    'FIDUVI GLB diagnostics',
    `Generated: ${snapshot.generatedAt}`,
    `Platform: ${snapshot.platform}`,
    `Asset: ${snapshot.assetLabel}`,
    `RESULT: ${decideVerdict(snapshot)}`,
  ];
  if (snapshot.loadError !== undefined) {
    lines.push(`Error: ${snapshot.loadError}`);
  }
  lines.push(`Procedural fallback: ${snapshot.productionPath === 'fallback' ? 'ACTIVE' : 'not active'}`);
  if (snapshot.poseMode !== undefined) {
    lines.push(`Pose: ${describePose(snapshot, snapshot.poseMode)}`);
  }
  (snapshot.poseIssues ?? []).forEach((issue) => lines.push(`- pose: ${issue}`));
  (snapshot.load.animationWarnings ?? []).forEach((warning) => lines.push(`- warning: ${warning}`));
  lines.push('', '-- Load steps');
  snapshot.load.steps.forEach((step) => {
    lines.push(
      step.status === 'ok'
        ? `${step.name}: ok (${step.durationMs} ms)${step.detail === undefined ? '' : ` - ${step.detail}`}`
        : `${step.name}: FAILED (${step.durationMs} ms): ${step.error ?? 'unknown error'}`,
    );
  });

  const textureErrors = snapshot.load.textureErrors ?? [];
  if (textureErrors.length > 0) {
    lines.push(`Texture decode: FAILED (${textureErrors.length} error(s), the model has no texture)`);
    textureErrors.forEach((message) => lines.push(`- ${message}`));
  } else if (snapshot.load.textureErrors !== undefined) {
    lines.push('Texture decode: ok');
  }

  lines.push('', '-- File read strategies (each one tried separately)');
  snapshot.readProbe.forEach((attempt) => lines.push(formatAttempt(attempt)));

  lines.push('', '-- Validation against the asset contract');
  if (snapshot.validationIssues.length === 0) {
    lines.push('no issues');
  } else {
    snapshot.validationIssues.forEach((issue) => lines.push(`- ${issue.code}: ${issue.message}`));
  }

  lines.push('', '-- Embedded images');
  snapshot.embeddedImages.forEach((image) => lines.push(`${image.mimeType}, ${image.bytes} bytes`));
  if (snapshot.embeddedImages.length === 0) {
    lines.push('none found');
  }
  lines.push(`React Native Image: ${snapshot.reactNativeImage}`);

  lines.push(
    '',
    '-- Notes',
    'The texture on the 3D model, the rotation and the body color change need a visual check on the device.',
  );
  return lines.join('\n');
}
