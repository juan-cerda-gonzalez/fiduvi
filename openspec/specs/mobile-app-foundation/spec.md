# mobile-app-foundation Specification

## Purpose
TBD - created by archiving change init-project. Update Purpose after archive.

## Requirements
### Requirement: Expo TypeScript project baseline
The system SHALL provide a mobile application in `mobile/` created with Expo, React Native and TypeScript (strict mode), using Expo Router and a single committed lockfile.

#### Scenario: Project passes compatibility checks
- **WHEN** `npx expo install --check` and `npx expo-doctor` are run in `mobile/`
- **THEN** both commands report no errors

#### Scenario: Static quality gates pass
- **WHEN** `npx tsc --noEmit`, the lint script and the test script are run
- **THEN** all three complete with no errors

### Requirement: Runtime targets for this change
The system SHALL run on iOS and Android. For this change, validation on iOS MAY use Expo Go as an approved risk, and the web target (`npx expo start --web`) MUST be treated as development-only and MUST NOT count as device validation.

#### Scenario: App launches in Expo Go on iPhone
- **WHEN** the project is opened in Expo Go on a physical iPhone with a matching SDK version
- **THEN** the app launches without crashing

#### Scenario: Web is not validation
- **WHEN** the app renders correctly in a web browser
- **THEN** the device validation gate remains NOT VALIDATED until verified on a physical device

### Requirement: Free and open-source dependencies
All runtime and development dependencies SHALL be free and open source, and their licenses MUST be listed in the pull request.

#### Scenario: License review
- **WHEN** the pull request is prepared
- **THEN** it lists every added dependency with its license

### Requirement: 3D stack proof of concept gate
The 3D stack (`three`, `@react-three/fiber`, `expo-gl`) MUST be validated by a proof of concept on one physical iOS device and one physical Android device before production 3D code is merged. The PoC result, dependency versions, device models and OS versions MUST be recorded in `mobile/README.md`.

#### Scenario: PoC succeeds
- **WHEN** the PoC renders a 3D object and responds to a rotation gesture on both devices
- **THEN** the stack is recorded as validated with versions and device evidence

#### Scenario: PoC fails or devices are unavailable
- **WHEN** the PoC fails on a platform, or a physical device is unavailable
- **THEN** the stack is recorded as "not validated" with the blocker, and the stack is not changed without documented alternatives and approval

### Requirement: Documentation of setup and evidence
The system SHALL document setup commands, dependency versions, PoC results and the 3D extension points in `mobile/README.md`, and the validated versions MUST be recorded in `docs/frontend-standards.md`.

#### Scenario: Documentation is consistent
- **WHEN** a developer follows `mobile/README.md`
- **THEN** the documented commands install and launch the app
