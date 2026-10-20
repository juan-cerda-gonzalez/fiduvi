# pet-species-generator Specification

## Purpose
Defines the modular multi-species pet generator: the species catalog (wolf and fox), the `PetConfig` contract, validation, species switching, the extensible species registry, customization controls and the resource lifecycle of species models. Created by archiving change multispecies-pet-generator.

## Requirements
### Requirement: Species catalog
The system SHALL provide two species, `wolf` and `fox`. Each species MUST render a head, two ears, a muzzle, a body, four limbs and a tail from programmatic Three.js geometries, without external model files. The two species MUST differ visibly in muzzle, ears and tail.

#### Scenario: Wolf is displayed
- **WHEN** the active species is `wolf`
- **THEN** the pet renders with a long muzzle, medium upright ears and a thick hanging tail, and no render errors are logged

#### Scenario: Fox is displayed
- **WHEN** the active species is `fox`
- **THEN** the pet renders with a narrow pointed muzzle, tall triangular ears and a large bushy tail with a light tip, and no render errors are logged

#### Scenario: Species differ in the required features
- **WHEN** the proportions of `wolf` and `fox` are compared
- **THEN** at least the muzzle, ear and tail proportions differ between the two species

### Requirement: PetConfig contract
The system SHALL define `PetConfig` in `domain/` as a plain data type with the fields `speciesId` (`'wolf' | 'fox'`), `bodyColor` (hex string), `eyeColor` (hex string), `eyeSize` (`'normal' | 'large'`) and `earSize` (`'small' | 'large'`). All fields MUST be readonly and `PetConfig` MUST NOT reference `three`, `react-native` or any rendering type.

#### Scenario: Pure domain module
- **WHEN** the `domain/` unit tests run in Jest
- **THEN** they pass without mocking `three` or `react-native`

#### Scenario: Default configuration
- **WHEN** the default configuration is requested for a species
- **THEN** it contains that species id, the species default body color, the species default eye color, the species default eye size and the species default ear size

### Requirement: Species definitions
Each species MUST be described by a definition in `domain/` that contains its id, a display label, its default option values, its proportions as plain numbers and the list of supported values for each option. The definitions MUST be the only source of per-species values; rendering code MUST NOT hardcode species-specific option defaults.

#### Scenario: Definition lookup
- **WHEN** a definition is requested for a known species id
- **THEN** the system returns the definition with defaults, proportions and supported option values

#### Scenario: Default values are supported values
- **WHEN** the definition of any registered species is inspected
- **THEN** each default option value is contained in the supported values of that option

### Requirement: Configuration validation and normalization
The system SHALL provide a pure function that validates a `PetConfig`-shaped input and returns a normalized `PetConfig` plus a list of issues. An unknown species id MUST fall back to the default species (`wolf`). A body color or eye color that is not a valid 6-digit hex string MUST fall back to the species default. An option value that is not supported by the species MUST fall back to the species default for that option. The function MUST NOT throw for any input.

#### Scenario: Valid configuration
- **WHEN** a configuration with a known species and supported values is validated
- **THEN** the returned configuration equals the input and the issue list is empty

#### Scenario: Unknown species
- **WHEN** a configuration with an unknown species id is validated
- **THEN** the returned configuration uses the default species and the issues report the unknown species id

#### Scenario: Invalid color
- **WHEN** a configuration with a body color that is not a 6-digit hex string is validated
- **THEN** the returned body color is the species default and the issues report the invalid color

#### Scenario: Unsupported option value
- **WHEN** a configuration contains an option value that the species definition does not list as supported
- **THEN** the returned option value is the species default for that option and the issues report the unsupported value

#### Scenario: Malformed input
- **WHEN** the input is null, undefined or missing fields
- **THEN** the function returns a complete default configuration and does not throw

### Requirement: Species switching rules
The system SHALL provide a pure function that returns the configuration after switching species. The function MUST change only `speciesId` and MUST keep `bodyColor`, `eyeColor`, `eyeSize` and `earSize` from the current configuration. When the target species does not support a kept option value, the function MUST replace only that value with the target species default for that option.

#### Scenario: Body color is preserved
- **WHEN** the current configuration uses any body color, including the default of the current species, and the user switches to the other species
- **THEN** the new configuration keeps the same body color

#### Scenario: Eye color is preserved
- **WHEN** the user selected an eye color and switches species
- **THEN** the new configuration keeps the selected eye color

#### Scenario: Sizes are preserved
- **WHEN** the user selected large eyes and large ears and switches species
- **THEN** the new configuration keeps large eyes and large ears

#### Scenario: Unsupported kept value
- **WHEN** the target species does not list a kept option value as supported
- **THEN** only that option takes the target species default and all other fields are kept

#### Scenario: Switching to the same species
- **WHEN** the target species equals the current species
- **THEN** the function returns a configuration equal to the current one

### Requirement: Extensible species registry
The system SHALL resolve the model component of a species through a registry in `rendering/`. Adding a species MUST require only a new definition in `domain/`, a new model component and one registry entry. `PetScene` and `PetCanvas` MUST NOT import any species-specific file and MUST NOT contain per-species branching.

#### Scenario: Every defined species has a model
- **WHEN** the registry test runs
- **THEN** each species defined in `domain/` has a registered model component and each registered model has a definition

#### Scenario: Main rendering components are species-agnostic
- **WHEN** the boundary test runs
- **THEN** it fails if `PetScene` or `PetCanvas` imports a file from the species folder or refers to a species id literal

#### Scenario: Unregistered species
- **WHEN** the registry is asked for a species id that has no model
- **THEN** it returns the model of the default species and does not throw

### Requirement: Real-time species switching
The system SHALL let the user switch between `wolf` and `fox` from a species selector. The switch MUST update the rendered pet immediately, MUST NOT reload the app and MUST NOT remount the 3D canvas.

#### Scenario: Switch species
- **WHEN** the user selects the other species
- **THEN** the pet on screen changes to that species within the same canvas and the selector marks the new species as selected

#### Scenario: Rotation is kept across a switch
- **WHEN** the user rotated the pet and then switches species
- **THEN** the pet keeps the current rotation

### Requirement: Customization options
The system SHALL provide controls for body color, eye color, eye size (`normal`, `large`) and ear size (`small`, `large`). Each control MUST apply its change to the rendered pet immediately for both species, without remounting the canvas. Each selectable control MUST have an accessible label and a touch target of at least 44x44 pt, and MUST expose its selected state to assistive technology.

#### Scenario: Change body color
- **WHEN** the user selects a body color swatch
- **THEN** the body, head and limbs of the active species display that color immediately

#### Scenario: Change eye color
- **WHEN** the user selects an eye color swatch
- **THEN** both eyes of the active species display that color immediately

#### Scenario: Change eye size
- **WHEN** the user selects `large` eyes
- **THEN** both eyes render larger than with `normal` and the change is visible on both species

#### Scenario: Change ear size
- **WHEN** the user selects `large` ears
- **THEN** both ears render larger than with `small` and the change is visible on both species

#### Scenario: Controls do not rotate the pet
- **WHEN** the user taps any customization control
- **THEN** the option changes and the pet does not rotate

### Requirement: Shared color palette
The system SHALL use the existing `PET_COLORS` palette (6 preset colors, each with a name and a hex value) for both body color and eye color. The default body color and the default eye color of every species MUST belong to that palette.

#### Scenario: Palette contents
- **WHEN** the palette is inspected
- **THEN** it contains 6 colors with unique hex values and both the default body color and the default eye color of every species are in it

#### Scenario: Same palette for body and eyes
- **WHEN** the body color picker and the eye color picker are displayed
- **THEN** both offer the same 6 colors

### Requirement: Coherent visual style
Both species MUST be composed from the same shared part components and the same material type, and MUST use the same lighting, so that their rendering style is consistent. Fixed secondary colors (for example the fox tail tip) MUST be defined in the species definition and MUST NOT depend on the customization options. Each accent part (tail tip, chest) MUST be rendered with the color that the species definition gives to that part, and a species MUST NOT allocate a material for an accent part it does not define.

#### Scenario: Shared parts
- **WHEN** the model components of both species are inspected
- **THEN** both use the shared body, head, ear, eye, leg and tail part components

#### Scenario: Shared lighting
- **WHEN** the species is switched
- **THEN** the scene lighting is unchanged

#### Scenario: Independent accent colors
- **WHEN** a species definition gives the tail tip and the chest different accent colors
- **THEN** the tail tip renders with its color and the chest renders with its own color

#### Scenario: No unused accent resources
- **WHEN** a species defines no accent colors
- **THEN** its model creates only the body, eye and nose materials and no accent material

### Requirement: Resource lifecycle of species models
The system MUST create the geometries of a species model once per species and proportion set, MUST NOT recreate geometries or materials when only colors or option sizes change, and MUST dispose of geometries and materials created by a species model when that model unmounts.

#### Scenario: Color change does not recreate resources
- **WHEN** the user changes body color or eye color
- **THEN** no geometry is created or disposed and the existing material colors are updated in place

#### Scenario: Size change does not recreate geometry
- **WHEN** the user changes eye size or ear size
- **THEN** no geometry is created or disposed and the part scale is updated

#### Scenario: Species switch disposes the previous model
- **WHEN** the user switches species
- **THEN** the geometries and materials of the previous species model are disposed

#### Scenario: Scene unmount
- **WHEN** the 3D scene unmounts
- **THEN** all species model geometries and materials are disposed

### Requirement: Cross-platform validation evidence
The system SHALL be validated on at least one physical device per platform for species rendering, species switching, every customization option, rotation and sustained frame rate. Results MUST be recorded in `mobile/README.md` with device, OS version and runtime. A platform without a physical device MUST be recorded as NOT VALIDATED with the blocker. For this change Android has no physical device, so it MUST be recorded as NOT VALIDATED and MUST NOT be reported as passed.

#### Scenario: Device validation recorded
- **WHEN** the validation is executed on a physical device
- **THEN** the README records device, OS, runtime, each check result and the measured frame rate while rotating for 30 seconds

#### Scenario: Missing device
- **WHEN** no physical device exists for a platform
- **THEN** the README records that platform as NOT VALIDATED with the blocker and the result is not reported as passed
