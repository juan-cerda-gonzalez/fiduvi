## MODIFIED Requirements

### Requirement: Scene lifecycle and resource disposal
The system MUST pause the render loop when the scene is inactive, MUST recover from graphics context loss, and MUST dispose of geometries, materials, textures and the renderer when the scene unmounts. For GLB models, the system MUST keep the previous model visible while a new model loads and MUST NOT leave a pending load active after the scene unmounts.

#### Scenario: Background and foreground
- **WHEN** the app moves to the background and returns to the foreground
- **THEN** the app does not crash and the pet is rendered again

#### Scenario: Scene unmount
- **WHEN** the 3D scene unmounts
- **THEN** its geometries, materials, textures and renderer are disposed

#### Scenario: Loading a new species
- **WHEN** the user switches species and the new GLB is still loading
- **THEN** the previous model stays visible until the new model is ready, and the rotation is kept

#### Scenario: Unmount during load
- **WHEN** the scene unmounts while a GLB is loading
- **THEN** the loader result is discarded and no resource is created afterwards

### Requirement: Decoupled 3D module
The 3D module MUST receive its configuration through props (`PetConfig`) and MUST NOT import business logic, storage or services. The `domain/` folder MUST NOT import `three` or `react-native`. The rendering structure MUST resolve species models through a registry of descriptors, so that a species can be backed by a GLB asset or by a procedural component without changes to `PetScene` or `PetCanvas`. The folder `rendering/glb/` MUST follow the same import rules as `rendering/`.

#### Scenario: Boundary enforcement
- **WHEN** lint or the boundary test runs
- **THEN** it fails if `rendering/` (including `rendering/glb/`) imports business logic, storage or services, or if `domain/` imports `three` or `react-native`

#### Scenario: Pure domain logic
- **WHEN** the `domain/` unit tests run in Jest
- **THEN** they pass without mocking `three` or `react-native`

#### Scenario: Replaceable species model
- **WHEN** a registry entry is pointed to another descriptor, GLB or procedural
- **THEN** the scene renders that model without changes to `PetScene` or `PetCanvas`

### Requirement: Authored material lighting
The system MUST light GLB models with the same lights for every species, MUST use only standard PBR materials from the glTF core, and MUST NOT enable shadows, post-processing or environment maps in this change. Framing MUST be computed from the model bounds so that both species fit the view in portrait and landscape.

#### Scenario: Shared lighting
- **WHEN** the species is switched between two GLB species
- **THEN** the scene lights are unchanged

#### Scenario: Framing
- **WHEN** any registered GLB species is displayed
- **THEN** its bounding box fits inside the camera view with the default camera in portrait and landscape

#### Scenario: Unsupported material feature
- **WHEN** a GLB uses a material extension outside the glTF core
- **THEN** the validator returns an issue and the fallback model is rendered
