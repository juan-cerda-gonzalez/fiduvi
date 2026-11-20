import { formatDiagnosticsReport } from '../formatDiagnosticsReport';
import type { DiagnosticsSnapshot } from '../formatDiagnosticsReport';

const baseSnapshot: DiagnosticsSnapshot = {
  generatedAt: '2026-10-20T15:00:00.000Z',
  platform: 'ios 26.6',
  assetLabel: 'provisional fox',
  load: {
    steps: [
      { name: 'resolve-asset', status: 'ok', durationMs: 12, detail: 'file:///cache/fox.glb' },
      { name: 'read-file', status: 'ok', durationMs: 8, detail: 'expo-file-system, 24104 bytes' },
      { name: 'parse', status: 'ok', durationMs: 230 },
    ],
    readAttempts: [{ strategy: 'expo-file-system', ok: true, durationMs: 8, bytes: 24104 }],
    readStrategy: 'expo-file-system',
    localUri: 'file:///cache/fox.glb',
    bytes: 24104,
  },
  readProbe: [
    { strategy: 'expo-file-system', ok: true, durationMs: 8, bytes: 24104 },
    { strategy: 'fetch', ok: false, durationMs: 3, error: 'Network request failed' },
    { strategy: 'three-file-loader', ok: true, durationMs: 40, bytes: 24104 },
  ],
  validationIssues: [],
  embeddedImages: [{ mimeType: 'image/png', bytes: 2048 }],
  reactNativeImage: 'loaded',
  productionPath: 'ready',
};

describe('formatDiagnosticsReport', () => {
  it('starts with the verdict, the platform and the asset', () => {
    const text = formatDiagnosticsReport(baseSnapshot);
    expect(text).toContain('FIDUVI GLB diagnostics');
    expect(text).toContain('ios 26.6');
    expect(text).toContain('provisional fox');
    expect(text).toContain('RESULT: PASS');
  });

  it('lists every load step with status and duration', () => {
    const text = formatDiagnosticsReport(baseSnapshot);
    expect(text).toContain('resolve-asset: ok (12 ms)');
    expect(text).toContain('parse: ok (230 ms)');
  });

  it('lists every read strategy with its real error', () => {
    const text = formatDiagnosticsReport(baseSnapshot);
    expect(text).toContain('expo-file-system: ok (24104 bytes');
    expect(text).toContain('fetch: FAILED');
    expect(text).toContain('Network request failed');
  });

  it('fails the verdict and prints the real error when an embedded texture did not decode', () => {
    const text = formatDiagnosticsReport({
      ...baseSnapshot,
      load: { ...baseSnapshot.load, textureErrors: ['Image.getSize failed: bad file'] },
    });
    expect(text).toContain('RESULT: FAIL');
    expect(text).toContain('Texture decode: FAILED');
    expect(text).toContain('Image.getSize failed: bad file');
  });

  it('reports texture decode as ok when there are no texture errors', () => {
    const text = formatDiagnosticsReport({
      ...baseSnapshot,
      load: { ...baseSnapshot.load, textureErrors: [] },
    });
    expect(text).toContain('Texture decode: ok');
    expect(text).toContain('RESULT: PASS');
  });

  it('reports the embedded image and what React Native Image did with it', () => {
    const text = formatDiagnosticsReport(baseSnapshot);
    expect(text).toContain('image/png');
    expect(text).toContain('React Native Image: loaded');
  });

  it('reports a failed load with the failing step, the error and the fallback', () => {
    const text = formatDiagnosticsReport({
      ...baseSnapshot,
      load: {
        ...baseSnapshot.load,
        steps: [
          { name: 'resolve-asset', status: 'ok', durationMs: 1 },
          { name: 'read-file', status: 'ok', durationMs: 2 },
          { name: 'parse', status: 'failed', durationMs: 20000, error: 'GLTFLoader.parse timed out' },
        ],
      },
      loadError: 'parse failed: GLTFLoader.parse timed out',
      productionPath: 'fallback',
    });

    expect(text).toContain('RESULT: FAIL');
    expect(text).toContain('parse failed: GLTFLoader.parse timed out');
    expect(text).toContain('parse: FAILED');
    expect(text).toContain('Procedural fallback: ACTIVE');
  });

  it('reports validation issues', () => {
    const text = formatDiagnosticsReport({
      ...baseSnapshot,
      validationIssues: [{ code: 'missing-node', message: 'Required node "Tail" is missing' }],
    });
    expect(text).toContain('RESULT: FAIL');
    expect(text).toContain('missing-node');
    expect(text).toContain('Required node "Tail" is missing');
  });

  it('names the pose shown and lists pose issues and animation warnings without failing the verdict', () => {
    const text = formatDiagnosticsReport({
      ...baseSnapshot,
      poseMode: 'display',
      poseIssues: ['Display pose track targets the missing node "Bone_Tail_9"'],
      load: { ...baseSnapshot.load, animationWarnings: ['Animation clip "Dance" is not a reserved name of the asset contract'] },
    });
    expect(text).toContain('Pose: display (Pose_Display)');
    expect(text).toContain('Bone_Tail_9');
    expect(text).toContain('"Dance"');
    expect(text).toContain('RESULT: PASS');
  });

  it('says that the display pose was not applied when the ready model has no clip', () => {
    const text = formatDiagnosticsReport({ ...baseSnapshot, poseMode: 'display', poseApplied: false });
    expect(text).toContain('Pose: display requested, NOT applied (no Pose_Display clip)');
    expect(text).not.toContain('Pose: display (Pose_Display)');
  });

  it('does not claim a missing pose while the model is still loading', () => {
    const text = formatDiagnosticsReport({
      ...baseSnapshot,
      productionPath: 'loading',
      poseMode: 'display',
      poseApplied: false,
    });
    expect(text).not.toContain('NOT applied');
  });

  it('names the bind pose when the display pose is turned off', () => {
    expect(formatDiagnosticsReport({ ...baseSnapshot, poseMode: 'bind' })).toContain('Pose: bind (rig rest pose)');
  });

  it('says that the 3D result needs a visual check', () => {
    expect(formatDiagnosticsReport(baseSnapshot)).toContain('visual check');
  });

  it('contains no secrets or personal data fields', () => {
    const text = formatDiagnosticsReport(baseSnapshot);
    expect(text).not.toMatch(/token|password|email/i);
  });
});
