## REMOVED Requirements

### Requirement: Placeholder pet rendering
**Reason**: The placeholder sphere pet is replaced by programmatic species models (wolf and fox).
**Migration**: See the `pet-species-generator` capability, requirement "Species catalog". The 3D area still renders a pet with basic lighting on the home screen.

## MODIFIED Requirements

### Requirement: Real-time color change
The system SHALL provide a picker of 6 to 8 preset body colors, each with an accessible label and a touch target of at least 44x44 pt. Selecting a color MUST update the body material color immediately, without remounting the scene.

#### Scenario: Selecting a color
- **WHEN** the user selects a swatch
- **THEN** the pet body displays the selected color immediately and the scene is not remounted

#### Scenario: Default color
- **WHEN** the app launches
- **THEN** the pet body uses the default body color defined by the definition of the default species in `domain/`

### Requirement: Decoupled 3D module
The 3D module MUST receive its configuration through props (`PetConfig`) and MUST NOT import business logic, storage or services. The `domain/` folder MUST NOT import `three` or `react-native`. The rendering structure MUST resolve species models through a registry, so that a species model can be replaced by a GLB-based model component that has the same props contract.

#### Scenario: Boundary enforcement
- **WHEN** lint or the boundary test runs
- **THEN** it fails if `rendering/` imports business logic, storage or services, or if `domain/` imports `three` or `react-native`

#### Scenario: Pure domain logic
- **WHEN** the `domain/` unit tests run in Jest
- **THEN** they pass without mocking `three` or `react-native`

#### Scenario: Replaceable species model
- **WHEN** a registry entry is pointed to another component that accepts the same props
- **THEN** the scene renders that component without changes to `PetScene` or `PetCanvas`
