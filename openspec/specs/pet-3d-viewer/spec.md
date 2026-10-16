# pet-3d-viewer Specification

## Purpose
TBD - created by archiving change init-project. Update Purpose after archive.

## Requirements
### Requirement: Placeholder pet rendering
The system SHALL render a 3D placeholder pet composed of primitive geometries (a body, two eyes and two ears) with basic lighting on the home screen.

#### Scenario: Pet is displayed on launch
- **WHEN** the app launches on Android or iOS
- **THEN** the 3D pet is visible and no render errors are logged

### Requirement: Touch rotation
The system SHALL rotate the pet around the Y axis in response to a one-finger horizontal drag, and MUST clamp any X-axis rotation to a bounded range. Rotation MUST be applied without per-frame React state updates.

#### Scenario: Drag rotates the pet
- **WHEN** the user drags one finger horizontally across the 3D area
- **THEN** the pet rotates in the drag direction, following the finger

#### Scenario: Interaction with the color picker
- **WHEN** the user taps a color swatch
- **THEN** the color changes and the pet does not rotate

### Requirement: Real-time color change
The system SHALL provide a picker of 6 to 8 preset colors, each with an accessible label and a touch target of at least 44x44 pt. Selecting a color MUST update the body material color immediately, without remounting the scene.

#### Scenario: Selecting a color
- **WHEN** the user selects a swatch
- **THEN** the pet body displays the selected color immediately and the scene is not remounted

#### Scenario: Default color
- **WHEN** the app launches
- **THEN** the pet body uses the default color defined in `petConfig`

### Requirement: Scene lifecycle and resource disposal
The system MUST pause the render loop when the scene is inactive, MUST recover from graphics context loss, and MUST dispose of geometries, materials and the renderer when the scene unmounts.

#### Scenario: Background and foreground
- **WHEN** the app moves to the background and returns to the foreground
- **THEN** the app does not crash and the pet is rendered again

#### Scenario: Scene unmount
- **WHEN** the 3D scene unmounts
- **THEN** its geometries, materials and renderer are disposed

### Requirement: Rendering performance
The system SHALL sustain at least 30 frames per second while rotating the pet on the validation device of each platform, and the measured values MUST be recorded.

#### Scenario: Frame rate measurement
- **WHEN** the pet is rotated continuously for 30 seconds on a physical device
- **THEN** the sustained frame rate is at least 30 fps and the result is recorded in `mobile/README.md`

### Requirement: Decoupled 3D module
The 3D module MUST receive its configuration through props (`PetConfig`) and MUST NOT import business logic, storage or services. The `domain/` folder MUST NOT import `three` or `react-native`. The structure MUST allow replacing the placeholder with a GLB-based model component that has the same props contract.

#### Scenario: Boundary enforcement
- **WHEN** lint or the boundary test runs
- **THEN** it fails if `rendering/` imports business logic, storage or services, or if `domain/` imports `three` or `react-native`

#### Scenario: Pure domain logic
- **WHEN** `petConfig` unit tests run in Jest
- **THEN** they pass without mocking `three` or `react-native`
