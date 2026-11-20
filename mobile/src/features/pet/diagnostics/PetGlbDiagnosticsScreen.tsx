import { Canvas, useFrame } from '@react-three/fiber/native';
import * as Device from 'expo-device';
import { useRef, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Group } from 'three';

import { ColorPicker } from '../components/ColorPicker';
import { OptionToggle } from '../components/OptionToggle';
import { EAR_SIZE_OPTIONS, EYE_SIZE_OPTIONS } from '../components/PetCustomizationPanel';
import { PET_COLORS, createDefaultPetConfig } from '../domain/petConfig';
import type { PetConfig } from '../domain/petConfig';
import { GlbPetModel } from '../rendering/glb/GlbPetModel';
import type { GlbModelStatus } from '../rendering/glb/GlbPetModel';
import type { PetModelIssue } from '../rendering/glb/validatePetModel';
import type { PetRotation } from '../rendering/petRotation';
import { usePetRotation } from '../rendering/usePetRotation';
import { DIAGNOSTICS_TARGETS, DIAGNOSTICS_TARGET_IDS, diagnosticsModelKey } from './diagnosticsTargets';
import type { DiagnosticsPoseMode, DiagnosticsTargetId } from './diagnosticsTargets';
import { formatDiagnosticsReport } from './formatDiagnosticsReport';
import type { DiagnosticsSnapshot } from './formatDiagnosticsReport';
import { useGlbDiagnostics } from './useGlbDiagnostics';

// Same framing as PetScene, so the GLB is judged under the production lights and scale.
const DISPLAY_SCALE = 1.4;
const DISPLAY_OFFSET_Y = -1.1;

type DiagnosticsSceneProps = {
  rotation: PetRotation;
  config: PetConfig;
  target: DiagnosticsTargetId;
  poseMode: DiagnosticsPoseMode;
  runId: number;
  onStatusChange: (
    status: GlbModelStatus,
    issues: readonly PetModelIssue[],
    poseIssues: readonly string[],
    poseApplied: boolean,
  ) => void;
};

function DiagnosticsScene({
  rotation,
  config,
  target,
  poseMode,
  runId,
  onStatusChange,
}: DiagnosticsSceneProps): React.JSX.Element {
  const groupRef = useRef<Group>(null);
  const { asset, isFinal, Fallback } = DIAGNOSTICS_TARGETS[target];

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.rotation.y = rotation.y;
      groupRef.current.rotation.x = rotation.x;
    }
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[2, 3, 4]} intensity={1.2} />
      <group ref={groupRef}>
        <group position={[0, DISPLAY_OFFSET_Y, 0]} scale={DISPLAY_SCALE}>
          <GlbPetModel
            key={diagnosticsModelKey(target, poseMode, runId)}
            config={config}
            source={{ asset, isFinal }}
            Fallback={Fallback}
            displayPose={poseMode === 'display'}
            onStatusChange={onStatusChange}
          />
        </group>
      </group>
    </>
  );
}

/**
 * TEMPORARY diagnostics screen for the GLB pipeline in Expo Go. It shows the real load errors,
 * the embedded PNG decoded by React Native `Image`, and the provisional model rendered through the
 * production loading path (cache, validation, fallback). Remove it once the device validation is
 * recorded in `mobile/README.md`.
 */
export function PetGlbDiagnosticsScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { rotation, gesture } = usePetRotation();
  const [target, setTarget] = useState<DiagnosticsTargetId>('professionalFox');
  const [poseMode, setPoseMode] = useState<DiagnosticsPoseMode>('display');
  const [runId, setRunId] = useState(0);
  const [bodyColor, setBodyColor] = useState<string | null>(null);
  const [faceOptions, setFaceOptions] = useState<Partial<Pick<PetConfig, 'eyeColor' | 'eyeSize' | 'earSize'>>>({});
  const [production, setProduction] = useState<{
    status: GlbModelStatus;
    issues: readonly PetModelIssue[];
    poseIssues: readonly string[];
    poseApplied: boolean;
  }>({ status: 'loading', issues: [], poseIssues: [], poseApplied: false });
  const [imageState, setImageState] = useState('pending');

  const { asset, label, speciesId, isFinal } = DIAGNOSTICS_TARGETS[target];
  const diagnostics = useGlbDiagnostics(asset, runId, isFinal);
  const defaultConfig = createDefaultPetConfig(speciesId);
  const config: PetConfig = { ...defaultConfig, ...(bodyColor === null ? {} : { bodyColor }), ...faceOptions };

  const firstImage = diagnostics.images[0];
  const reactNativeImage =
    diagnostics.isDone && firstImage === undefined ? 'error: no embedded image found' : imageState;

  const snapshot: DiagnosticsSnapshot = {
    generatedAt: new Date().toISOString(),
    platform: `${Platform.OS} ${String(Platform.Version)} (${Device.modelName ?? 'unknown model'}, OS ${
      Device.osVersion ?? 'unknown'
    })`,
    assetLabel: label,
    load: diagnostics.load,
    loadError: diagnostics.loadError,
    readProbe: diagnostics.readProbe,
    validationIssues: [...diagnostics.validationIssues, ...production.issues],
    embeddedImages: diagnostics.images.map((image) => ({ mimeType: image.mimeType, bytes: image.bytes })),
    reactNativeImage,
    productionPath:
      production.status === 'error' ? 'fallback' : production.status === 'ready' ? 'ready' : 'loading',
    poseMode,
    poseIssues: production.poseIssues,
    poseApplied: production.poseApplied,
  };
  const reportText = formatDiagnosticsReport(snapshot);

  const selectTarget = (next: DiagnosticsTargetId): void => {
    setTarget(next);
    setProduction({ status: 'loading', issues: [], poseIssues: [], poseApplied: false });
    setImageState('pending');
    setRunId((current) => current + 1);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <GestureDetector gesture={gesture}>
        <View style={styles.canvas}>
          <Canvas>
            <DiagnosticsScene
              rotation={rotation}
              config={config}
              target={target}
              poseMode={poseMode}
              runId={runId}
              onStatusChange={(status, issues, poseIssues, poseApplied) =>
                setProduction({ status, issues, poseIssues, poseApplied })
              }
            />
          </Canvas>
        </View>
      </GestureDetector>

      <ScrollView style={styles.panel} contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}>
        <Text style={styles.title}>GLB diagnostics (temporary)</Text>
        <Text style={styles.status}>
          3D: {production.status === 'error' ? 'FALLBACK (procedural) is shown' : production.status}
        </Text>

        <View style={styles.row}>
          {DIAGNOSTICS_TARGET_IDS.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={`Test ${DIAGNOSTICS_TARGETS[key].label}`}
              accessibilityState={{ selected: key === target }}
              onPress={() => selectTarget(key)}
              style={[styles.button, key === target && styles.buttonSelected]}
            >
              <Text style={styles.buttonLabel}>{DIAGNOSTICS_TARGETS[key].label}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.heading}>Pose (the app shows the display pose)</Text>
        <View style={styles.row}>
          {(['display', 'bind'] as const).map((mode) => (
            <Pressable
              key={mode}
              accessibilityRole="button"
              accessibilityLabel={mode === 'display' ? 'Show the display pose' : 'Show the bind pose'}
              accessibilityState={{ selected: mode === poseMode }}
              onPress={() => {
                // The same pose keeps the model mounted, so it would never report `ready` again.
                if (mode !== poseMode) {
                  setPoseMode(mode);
                  setProduction({ status: 'loading', issues: [], poseIssues: [], poseApplied: false });
                }
              }}
              style={[styles.button, mode === poseMode && styles.buttonSelected]}
            >
              <Text style={styles.buttonLabel}>{mode === 'display' ? 'Display pose' : 'Bind pose (A)'}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.heading}>Body color (chest and tail tip must NOT change)</Text>
        <View style={styles.row}>
          {PET_COLORS.map((color) => (
            <Pressable
              key={color.hex}
              accessibilityRole="button"
              accessibilityLabel={`Body color ${color.name}`}
              accessibilityState={{ selected: bodyColor === color.hex }}
              onPress={() => setBodyColor(color.hex)}
              style={[styles.swatch, { backgroundColor: color.hex }, bodyColor === color.hex && styles.swatchSelected]}
            />
          ))}
        </View>

        <Text style={styles.heading}>Eye color</Text>
        <ColorPicker
          label="Eye"
          colors={PET_COLORS}
          selectedColor={config.eyeColor}
          onSelect={(eyeColor) => setFaceOptions((current) => ({ ...current, eyeColor }))}
        />
        <OptionToggle
          label="Eye size"
          options={EYE_SIZE_OPTIONS}
          selected={config.eyeSize}
          onSelect={(eyeSize) => setFaceOptions((current) => ({ ...current, eyeSize }))}
        />
        <OptionToggle
          label="Ear size"
          options={EAR_SIZE_OPTIONS}
          selected={config.earSize}
          onSelect={(earSize) => setFaceOptions((current) => ({ ...current, earSize }))}
        />

        <Text style={styles.heading}>Embedded PNG (decoded by React Native Image)</Text>
        {firstImage === undefined ? (
          <Text style={styles.mono}>{diagnostics.isDone ? 'none found' : 'loading...'}</Text>
        ) : (
          <Image
            accessibilityLabel="Embedded texture"
            source={{ uri: `data:${firstImage.mimeType};base64,${firstImage.base64}` }}
            style={styles.image}
            onLoad={() => setImageState('loaded')}
            onError={(event) => setImageState(`error: ${event.nativeEvent.error}`)}
          />
        )}

        <Text style={styles.heading}>Report</Text>
        <Text selectable style={styles.mono}>
          {reportText}
        </Text>

        <View style={styles.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Share report"
            onPress={() => {
              void Share.share({ message: reportText });
            }}
            style={styles.button}
          >
            <Text style={styles.buttonLabel}>Share report</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Run again"
            onPress={() => selectTarget(target)}
            style={styles.button}
          >
            <Text style={styles.buttonLabel}>Run again</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  canvas: { height: 300 },
  panel: { flex: 1, paddingHorizontal: 16 },
  title: { fontSize: 18, fontWeight: '700', marginTop: 12 },
  status: { fontSize: 15, marginTop: 4 },
  heading: { fontSize: 14, fontWeight: '600', marginTop: 16, marginBottom: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  button: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C7CDD4',
  },
  buttonSelected: { backgroundColor: '#E6F0FF', borderColor: '#54A0FF' },
  buttonLabel: { fontSize: 14 },
  swatch: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: 'transparent' },
  swatchSelected: { borderColor: '#111827' },
  image: { width: 96, height: 96, borderWidth: 1, borderColor: '#C7CDD4' },
  mono: { fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontSize: 11 },
});
