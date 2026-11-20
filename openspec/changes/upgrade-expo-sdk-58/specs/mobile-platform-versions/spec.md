## ADDED Requirements

### Requirement: Expo SDK 58 alignment
The mobile app MUST use Expo SDK 58: `expo` ^58.0.0 and every Expo-managed dependency at the version listed for that `expo` release in `expo/bundledNativeModules.json` (including `react` 19.3.0, `react-native` 0.88.1 and `react-native-gesture-handler` ~3.3.0). `npx expo install --check` MUST report no outdated dependency and `npx expo-doctor` MUST pass every check.

#### Scenario: Dependencies aligned
- **WHEN** `npx expo install --check` runs in `mobile/`
- **THEN** it reports that the dependencies are up to date

#### Scenario: Doctor passes
- **WHEN** `npx expo-doctor` runs in `mobile/`
- **THEN** every check passes

### Requirement: Node.js prerequisite
The development environment MUST use Node.js 22.13 or newer on the 22 line, 24.3 or newer on the 24 line, or 26 or newer, as required by SDK 58. The required version MUST be documented in the development guide.

#### Scenario: Supported Node version
- **WHEN** `node --version` runs on the development machine before the upgrade commands
- **THEN** the version is within the supported ranges, or the upgrade is stopped and reported as blocked

### Requirement: 3D stack version policy
`three` MUST stay at 0.170.0 and `@types/three` at ^0.170.0. A version change of `three`, `@react-three/fiber` or `expo-gl` beyond what SDK 58 requires MUST NOT be made without a physical-device proof in Expo Go. The Metro resolution of `three` to a single file, the Hermes runtime shims and the React Three Fiber native side-effect import MUST keep working.

#### Scenario: three unchanged
- **WHEN** the installed version of `three` is read after the upgrade
- **THEN** it is 0.170.0

#### Scenario: GLB pipeline still bundled
- **WHEN** `npx expo export --platform ios` runs after the upgrade
- **THEN** the provisional fox, the provisional wolf and the professional fox GLB are in the export with MD5 equal to their sources

### Requirement: Touch rotation with Gesture Handler 3
The pet MUST keep rotating with a one-finger drag after the move to `react-native-gesture-handler` 3: a touch begin MUST start a rotation and each update MUST rotate the pet by the gesture translation on both axes, with the callbacks running on the JavaScript thread. `usePetRotation` MUST keep returning `{ rotation, gesture }` for `GestureDetector`.

#### Scenario: Begin and update rotate the pet
- **GIVEN** the gesture returned by `usePetRotation`
- **WHEN** its begin callback runs and then its update callback runs with translation (40, -10)
- **THEN** `PetRotation.begin` was called once and `PetRotation.update` was called with 40 and -10

#### Scenario: Rotation on the device
- **WHEN** the user drags one finger over the pet on the iPhone in Expo Go SDK 58
- **THEN** the pet rotates as before the upgrade

### Requirement: Behavior preserved after the upgrade
After the upgrade, the full Jest suite, `npx tsc --noEmit` and `npx expo lint` MUST pass, and no user-visible behavior MUST change: species switching, every customization control, the procedural fallback, the diagnostics screen reachable only when `__DEV__` is true, and the PET-004 display pose.

#### Scenario: Quality gates
- **WHEN** the quality gates run after the upgrade
- **THEN** Jest, `tsc` and `expo lint` pass with at least the number of tests that passed before the upgrade

### Requirement: Device evidence on SDK 58
The upgrade MUST be validated in Expo Go SDK 58 on the user's physical iPhone: the app opens, species switching, customization, rotation, and the diagnostics screen with the provisional fox, the professional fox (display and bind pose) and the wolf reporting `RESULT: PASS` and `Texture decode: ok`. The results MUST be recorded in `mobile/README.md` with device model, OS version, Expo Go SDK, date and evidence type. Android MUST be recorded as NOT VALIDATED while no device exists.

#### Scenario: iPhone run recorded
- **WHEN** the user reports the iPhone run on SDK 58
- **THEN** the README records each check with its result and evidence type

#### Scenario: 3D stack fails on the device
- **WHEN** the 3D scene or the GLB pipeline fails in Expo Go SDK 58
- **THEN** the real error is recorded, the result is FAIL, and options are presented for approval instead of changing the 3D stack silently
