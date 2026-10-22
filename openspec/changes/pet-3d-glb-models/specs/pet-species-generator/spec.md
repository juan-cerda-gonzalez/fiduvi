## MODIFIED Requirements

### Requirement: Species catalog
The system SHALL provide two species, `wolf` and `fox`. Each species MUST render a head, two ears, a muzzle, a body, limbs and a tail (two arms and two legs for GLB models, four legs for the legacy procedural fallback), either from a bundled GLB model that follows the asset contract of `pet-glb-models` or, as a fallback, from programmatic Three.js geometries. The two species MUST differ visibly in muzzle, ears, tail and overall silhouette in both implementations.

#### Scenario: Wolf is displayed
- **WHEN** the active species is `wolf`
- **THEN** the pet renders with a long muzzle, medium upright ears and a thick hanging tail, and no render errors are logged

#### Scenario: Fox is displayed
- **WHEN** the active species is `fox`
- **THEN** the pet renders with a narrow pointed muzzle, tall triangular ears and a large bushy tail with a light tip, and no render errors are logged

#### Scenario: Species differ in the required features
- **WHEN** the models of `wolf` and `fox` are compared
- **THEN** at least the muzzle, ear and tail proportions differ between the two species

#### Scenario: Fallback to procedural
- **WHEN** the GLB model of a species cannot be loaded or is rejected by the validator
- **THEN** the procedural model of that species is rendered

### Requirement: Species definitions
Each species MUST be described by a definition in `domain/` that contains its id, a display label, its default option values and the list of supported values for each option. Primitive `proportions` and `accentColors` are OPTIONAL and apply only to the procedural implementation; a species with only a GLB model MUST NOT be required to define them. The definitions MUST be the only source of per-species option defaults and supported values; rendering code MUST NOT hardcode them.

#### Scenario: Definition lookup
- **WHEN** a definition is requested for a known species id
- **THEN** the system returns the definition with defaults and supported option values

#### Scenario: Default values are supported values
- **WHEN** the definition of any registered species is inspected
- **THEN** each default option value is contained in the supported values of that option

#### Scenario: GLB-only species
- **GIVEN** a species definition without `proportions`
- **WHEN** the definition is validated by the domain tests
- **THEN** it is accepted if its descriptor is of kind `glb`

#### Scenario: Procedural species requires proportions
- **GIVEN** a species whose only descriptor is of kind `procedural`
- **WHEN** the registry test runs
- **THEN** the definition MUST contain `proportions`

### Requirement: Extensible species registry
The system SHALL resolve the model of a species through a registry of descriptors in `rendering/`. Adding a species MUST require only a new definition in `domain/`, a model asset or component and one registry entry. `PetScene`, `PetCanvas` and `PetModel` MUST NOT import any species-specific file and MUST NOT contain per-species branching.

#### Scenario: Every defined species has a model
- **WHEN** the registry test runs
- **THEN** each species defined in `domain/` has a registered descriptor and each registered descriptor has a definition

#### Scenario: Main rendering components are species-agnostic
- **WHEN** the boundary test runs
- **THEN** it fails if `PetScene`, `PetCanvas` or `PetModel` imports a file from the species folder or refers to a species id literal

#### Scenario: Unregistered species
- **WHEN** the registry is asked for a species id that has no descriptor
- **THEN** it returns the model of the default species and does not throw
