## ADDED Requirements

### Requirement: GLB model loading
The system SHALL load a pet model from a bundled GLB asset through a reusable loader that resolves the asset with `expo-asset` and parses it with `GLTFLoader`. The loader MUST expose the states `loading`, `ready` and `error`, MUST NOT use network access, and MUST ignore the result of a load that was cancelled by an unmount or by a change of asset.

#### Scenario: Successful load
- **GIVEN** a species descriptor of kind `glb` that points to a valid bundled asset
- **WHEN** the species model mounts
- **THEN** the loader reports `loading` and then `ready` with a parsed scene

#### Scenario: Corrupt asset
- **GIVEN** a descriptor that points to bytes that are not a valid GLB
- **WHEN** the species model mounts
- **THEN** the loader reports `error`, does not throw to the caller and the fallback model is rendered

#### Scenario: Stale load is ignored
- **GIVEN** a load for species A is pending
- **WHEN** the user switches to species B before the load of A finishes
- **THEN** the result of A is discarded and only B is rendered

### Requirement: Asset contract
Every GLB pet model MUST follow the asset contract defined in `domain/petModelContract.ts` and in `docs/pet-model-production-spec.md`: the glTF material names `mat_body` and `mat_eye` MUST exist; the optional material names are `mat_muzzle`, `mat_chest`, `mat_tail`, `mat_tail_tip`, `mat_nose`, `mat_inner_ear` and `mat_paws`, and each region that the art contains MUST use its own material; the root node MUST be named `Pet` with the children `Body`, `Head`, `Eye_L`, `Eye_R`, `Ear_L`, `Ear_R`, `Arm_L`, `Arm_R`, `Leg_L`, `Leg_R` and `Tail`; a final model MUST also contain an `Armature` with a bone hierarchy compatible with a humanoid rig; the model MUST use Y-up, +Z forward, 1 unit = 1 meter, applied transforms, and its origin MUST be at the center of the feet on y = 0. The contract identifiers MUST be defined once, in `domain/`, and MUST NOT depend on `three`.

#### Scenario: Conforming model is accepted
- **GIVEN** a GLB that has all required materials and nodes
- **WHEN** it is validated
- **THEN** the validator returns no issues

#### Scenario: Missing required material
- **GIVEN** a GLB without the material `mat_body`
- **WHEN** it is validated
- **THEN** the validator returns an issue that names `mat_body` and the model is rejected

#### Scenario: Missing required node
- **GIVEN** a GLB without the node `Ear_L`
- **WHEN** it is validated
- **THEN** the validator returns an issue that names `Ear_L` and the model is rejected

#### Scenario: Missing limb node
- **GIVEN** a GLB without the node `Arm_R`
- **WHEN** it is validated
- **THEN** the validator returns an issue that names `Arm_R`

#### Scenario: Final model without armature
- **GIVEN** a GLB declared as final in its descriptor and without an `Armature`
- **WHEN** it is validated
- **THEN** the validator returns an issue for the missing armature, while a provisional model without armature is accepted

#### Scenario: Origin and scale
- **GIVEN** a GLB whose lowest vertex is not at y = 0 within 1 cm, or whose root scale is not 1
- **WHEN** it is validated
- **THEN** the validator returns an issue for the origin or the scale

### Requirement: Model validation never throws
The validator MUST return a list of issues for any input, including null, an empty scene or a scene with duplicate names, and MUST NOT throw.

#### Scenario: Empty scene
- **WHEN** an empty scene is validated
- **THEN** the validator returns issues for every required material and node

#### Scenario: Duplicate material names
- **WHEN** a scene has two materials named `mat_body`
- **THEN** the validator returns an issue that reports the duplicate

### Requirement: Customization binding
The system SHALL apply `PetConfig` to a GLB model by name. `bodyColor` MUST be applied only to `mat_body`; `eyeColor` MUST be applied only to `mat_eye`; `eyeSize` MUST set the influence of the morph target `eyeSize_large` to 0 for `normal` and to 1 for `large` on both eyes; `earSize` MUST set the influence of the morph target `earSize_large` to 0 for `small` and to 1 for `large` on both ears. Materials `mat_nose`, `mat_chest`, `mat_tail_tip` and `mat_inner_ear` MUST keep their authored color. A config change MUST NOT create or dispose any geometry, material or texture.

#### Scenario: Body color
- **WHEN** `bodyColor` changes
- **THEN** only `mat_body` changes color and the colors of all other materials are unchanged

#### Scenario: Eye color
- **WHEN** `eyeColor` changes
- **THEN** only `mat_eye` changes color

#### Scenario: Eye size
- **WHEN** `eyeSize` changes from `normal` to `large`
- **THEN** the influence of `eyeSize_large` is 1 on both eyes and the eye meshes are not replaced

#### Scenario: Ear size
- **WHEN** `earSize` changes from `small` to `large`
- **THEN** the influence of `earSize_large` is 1 on both ears

#### Scenario: Secondary colors stay fixed
- **GIVEN** a model that contains `mat_chest` and `mat_tail_tip`
- **WHEN** `bodyColor` or `eyeColor` changes
- **THEN** `mat_chest` and `mat_tail_tip` keep their authored colors

#### Scenario: No resources created on change
- **WHEN** any `PetConfig` field changes
- **THEN** no geometry, material or texture is created or disposed

### Requirement: Embedded textures
The system SHALL support GLB models whose materials use PBR textures in PNG or JPEG format embedded in the GLB, and MUST decode them in Expo Go without a native dependency outside Expo Go. Customizable materials (`mat_body`) MUST use a neutral detail texture so that changing `bodyColor` keeps the texture detail. Hair particle systems, Draco, meshopt and KTX2 MUST NOT be required. The compatibility MUST be demonstrated by a technical test on a physical device, not assumed.

#### Scenario: Textured model renders
- **GIVEN** a GLB with an embedded PNG detail texture on `mat_body`
- **WHEN** the model is displayed in Expo Go on a physical device
- **THEN** the texture is visible and no decoding error is logged

#### Scenario: Tint keeps detail
- **WHEN** `bodyColor` changes on a textured model
- **THEN** the body color changes and the texture detail remains visible

#### Scenario: Unsupported texture format
- **GIVEN** a GLB that requires KTX2, Draco or meshopt
- **WHEN** it is validated
- **THEN** the validator returns an issue and the fallback model is rendered

#### Scenario: Texture path not proven
- **WHEN** Expo Go cannot decode embedded textures
- **THEN** the limitation and alternatives are documented and no development build is introduced without explicit approval

### Requirement: Only functional controls
The system MUST NOT offer a customization option whose effect is absent from the model. The supported options of a GLB species MUST equal the options for which the model contains the required morph targets.

#### Scenario: Model without ear morph target
- **GIVEN** a GLB species whose model has no `earSize_large` target
- **WHEN** the species definition is inspected
- **THEN** its supported `earSize` values contain only the default value

#### Scenario: Supported options match the model
- **WHEN** the registry test runs for every GLB species
- **THEN** the supported options of the definition equal the options detected in the model

### Requirement: Species model descriptors
The system SHALL register each species through a descriptor of kind `glb` or `procedural` in `rendering/`. A `glb` descriptor MUST contain the bundled asset, the contract version and a license reference. `PetScene`, `PetCanvas` and `PetModel` MUST NOT branch on species ids or on descriptor kinds.

#### Scenario: Add a species without renderer changes
- **GIVEN** a new species definition, a conforming GLB and one descriptor entry
- **WHEN** the registry test runs with that species
- **THEN** the species resolves to a model and no file in `PetScene`, `PetCanvas` or `PetModel` changed

#### Scenario: Descriptor without license reference
- **WHEN** a `glb` descriptor has no license reference
- **THEN** the descriptor test fails

#### Scenario: Unknown species
- **WHEN** the registry is asked for an unknown species id
- **THEN** it returns the model of the default species and does not throw

### Requirement: Fallback model
When a GLB model fails to load or fails validation, the system MUST render the procedural model of the same species, MUST keep the app usable, MUST NOT show raw error text to the user and MUST log the issues only when `__DEV__` is true.

#### Scenario: Load error
- **WHEN** the GLB of the active species fails to load
- **THEN** the procedural model of that species is rendered and the customization controls keep working

#### Scenario: Validation error
- **WHEN** the GLB of the active species is rejected by the validator
- **THEN** the procedural model of that species is rendered

### Requirement: GLB resource lifecycle
The system MUST parse each GLB asset once and share its geometries and textures between instances, MUST give each instance its own cloned materials, and MUST dispose the cloned materials on unmount. Geometries and textures MUST be disposed when no instance uses the asset and the species is no longer active.

#### Scenario: Colors do not leak between instances
- **GIVEN** two instances of the same asset
- **WHEN** the body color of one instance changes
- **THEN** the other instance keeps its color

#### Scenario: Unmount disposes materials
- **WHEN** a GLB model unmounts
- **THEN** its cloned materials are disposed

#### Scenario: Last user disposes geometry
- **WHEN** the last instance of an asset unmounts and the species is no longer active
- **THEN** the geometries and textures of that asset are disposed

#### Scenario: Species switch
- **WHEN** the user switches species
- **THEN** the canvas is not remounted and the previous model is disposed

### Requirement: Asset licensing record
Every GLB under `mobile/assets/models/pets/` MUST have a license record that states author, source, license and whether commercial use was verified. The provisional model MUST be labeled provisional and MUST NOT be presented as final art.

#### Scenario: Missing record
- **WHEN** a GLB exists without a license record
- **THEN** the license test fails

#### Scenario: Provisional label
- **WHEN** the license record of the provisional model is inspected
- **THEN** it states that the model is provisional and was not generated by an AI model service

### Requirement: Asset bundling
The system MUST bundle `.glb` files through Metro by appending `glb` to the Expo default `resolver.assetExts` and MUST NOT replace the default list.

#### Scenario: Default extensions kept
- **WHEN** the Metro configuration is loaded
- **THEN** `assetExts` contains `glb` and every extension of the Expo default configuration

### Requirement: Blender production specification
The project MUST include `docs/pet-model-production-spec.md` that defines: GLB export settings, hierarchy and naming, material separation, morph targets, scale/orientation/origin, armature requirements, mobile geometry guidance, texture guidance, license requirements and an acceptance checklist. It MUST also describe the bipedal rig, the rest pose, the animation-readiness (walk, run, jump, squat) and the morph targets reserved for future body changes. The document MUST state which items are code deliverables and which are art deliverables, MUST reference the concept images as non-asset references, and MUST present numeric polygon, texture, memory and FPS budgets only as hypotheses until device measurements exist.

#### Scenario: Specification is present
- **WHEN** the documentation is reviewed
- **THEN** each contract identifier of `domain/petModelContract.ts` appears in the specification

#### Scenario: Budgets are measured
- **WHEN** the specification lists performance budgets
- **THEN** each budget is marked as a hypothesis and refers to the device measurement that supports it, or is marked as pending measurement

### Requirement: Progress states
The README MUST track four separate states: (A) technical pipeline implemented, (B) provisional model integrated, (C) final professional model integrated, (D) mobile validation completed. PET-003 MUST NOT be reported as complete while C or D is open, and the professional visual objective MUST be recorded as NOT MET until the final fox and wolf models pass the acceptance checklist. The concept images MUST NOT be reported as 3D assets.

#### Scenario: Provisional models only
- **WHEN** only the provisional GLB exists
- **THEN** the README records A and B as done or in progress, C as blocked on art and the visual objective as NOT MET

#### Scenario: Devices not identified
- **WHEN** no physical device has been tested on a platform
- **THEN** state D is recorded as pending for that platform and no compatibility is claimed

#### Scenario: Final fox integrated before the wolf
- **WHEN** only the final fox model has been integrated
- **THEN** state C is recorded as partial, with the wolf pending

### Requirement: Device validation evidence
The system SHALL be validated with a GLB model on at least one physical device per platform for loading, species switching, each available customization, rotation and a 30-second sustained frame-rate measurement. The primary runtime is Expo Go. Results MUST be recorded in `mobile/README.md` with device model, OS version, available memory and runtime. A platform without a physical device MUST be recorded as NOT VALIDATED with the blocker.

#### Scenario: Device validation recorded
- **WHEN** the validation is executed on a physical device
- **THEN** the README records device, OS, runtime, each check result and the measured frame rate

#### Scenario: Missing device
- **WHEN** no physical device exists for a platform
- **THEN** the README records the platform as NOT VALIDATED with the blocker and the result is not reported as passed

### Requirement: Local file read strategies
The loader MUST NOT assume that `fetch(localUri)` can read a bundled asset in Expo Go. It SHALL try the strategies `expo-file-system`, `fetch` and `three-file-loader` in a defined order, MUST stop at the first success, and MUST keep every failed attempt (strategy and error message) in the load report.

#### Scenario: First strategy fails
- **GIVEN** the first strategy throws
- **WHEN** the file is read
- **THEN** the next strategy is tried and the report lists the failed attempt with its error message

#### Scenario: All strategies fail
- **WHEN** every strategy fails
- **THEN** the load fails with an error that lists each attempt, and the fallback model is rendered

### Requirement: Load report
The loader SHALL produce a report of the steps resolve asset, read file, parse and validate, each with its status, duration and, on failure, the real error message. A parse that does not finish within the timeout MUST fail with an error that names the timeout instead of hanging.

#### Scenario: Successful load report
- **WHEN** a valid GLB is loaded
- **THEN** every step is reported as successful with the strategy that read the file

#### Scenario: Parse timeout
- **GIVEN** a parse that never finishes
- **WHEN** the timeout elapses
- **THEN** the report marks the parse step as failed with a timeout message

### Requirement: Hermes runtime globals
Before parsing a GLB, the loader MUST ensure the browser globals that `GLTFLoader` and `FileLoader` read exist in the Hermes runtime of Expo Go: `navigator.userAgent` (a string) and `ProgressEvent`. The shim MUST only add what is missing and MUST NOT overwrite an existing value. (Found on the first iPhone run: `Cannot read property 'match' of undefined` from `navigator.userAgent.match`, and `ProgressEvent doesn't exist` from `FileLoader`.)

#### Scenario: Missing globals are added
- **GIVEN** a runtime without `navigator.userAgent` and without `ProgressEvent`
- **WHEN** the shim runs
- **THEN** `navigator.userAgent` is a string and `new ProgressEvent('progress', { loaded: 1, total: 2, lengthComputable: true })` exposes those values

#### Scenario: Existing globals are kept
- **GIVEN** a runtime that already defines `navigator.userAgent` and `ProgressEvent`
- **WHEN** the shim runs
- **THEN** both values are unchanged

### Requirement: Single Three.js instance in the bundle
The Metro configuration MUST resolve the bare module `three` to one single file for every importer, so that the React Three Fiber native patches (`TextureLoader`, `FileLoader`, `Blob`) apply to the same `three` copy that `GLTFLoader` uses. (Found on the iPhone: R3F `require('three')` and `GLTFLoader` `import 'three'` resolved to two different builds, logged as "Multiple instances of Three.js", and the embedded texture could not decode.) Subpath imports such as `three/examples/jsm/...` MUST keep their default resolution, and the default Expo resolver MUST remain the fallback for every other module.

#### Scenario: Bare three is pinned
- **WHEN** Metro resolves `three` for any origin module
- **THEN** it resolves to `three/build/three.module.js`

#### Scenario: Other modules are untouched
- **WHEN** Metro resolves any other module, including `three/examples/jsm/loaders/GLTFLoader.js`
- **THEN** the default resolution is used

### Requirement: Texture decode errors are reported
`GLTFLoader` swallows a failed embedded-texture load (it logs `Couldn't load texture` and returns the model without the texture). The loader MUST record the real error of every failed texture load and put it in the load report; the diagnostics report MUST then be FAIL, because a model whose embedded texture did not decode is not validated. (Found on the second iPhone run: four `Couldn't load texture` logs, no error cause.)

#### Scenario: A texture fails to decode
- **GIVEN** the texture loader rejects with an error
- **WHEN** the model is parsed
- **THEN** the load report lists that error message and the diagnostics RESULT is FAIL

#### Scenario: All textures decode
- **WHEN** no texture load fails
- **THEN** the load report has no texture errors

### Requirement: Temporary diagnostics screen
The app MUST provide a temporary diagnostics route `/pet-diagnostics`, reachable from the home screen only when `__DEV__` is true, that shows the load report with real errors, the embedded PNG rendered by React Native `Image`, the provisional model rendered through the production loading path with touch rotation, body color buttons, and whether the procedural fallback is active.

#### Scenario: Diagnostics on a failing load
- **WHEN** the GLB cannot be loaded
- **THEN** the screen shows the failing step and error message and shows that the fallback is active

#### Scenario: Color change keeps secondary materials
- **WHEN** the user taps a body color button in the diagnostics screen
- **THEN** the body color changes and the chest and tail tip colors do not

#### Scenario: Not reachable in production
- **WHEN** `__DEV__` is false
- **THEN** the home screen shows no link to the diagnostics route

### Requirement: GLB fox activation gate
A descriptor for the provisional fox GLB MUST exist and reference the asset statically so that Metro bundles it, but the fox MUST stay procedural until the constant `ENABLE_GLB_FOX` is set to true after the device validation. `ENABLE_GLB_FOX` was set to true on 2026-10-20 after the iPhone 12 Pro Max (iOS 26.6.2, Expo Go) run reported PASS with texture, rotation and body color change confirmed; Android is NOT VALIDATED. The procedural fox remains the fallback. A wolf GLB descriptor MAY be registered only behind its own gate (see "GLB wolf activation gate"); the box wolf fixture MUST NOT be registered for the species.

#### Scenario: Default registry
- **WHEN** the registry is read with the shipped value of `ENABLE_GLB_FOX` (true)
- **THEN** the fox resolves to the GLB descriptor and the wolf resolves to a procedural descriptor

#### Scenario: Gate closed
- **WHEN** the registry is built with `enableGlbFox` set to false
- **THEN** the fox and the wolf resolve to procedural descriptors

#### Scenario: Gate opened
- **WHEN** `ENABLE_GLB_FOX` is true
- **THEN** the fox resolves to the GLB descriptor with the procedural fox as fallback and the wolf stays procedural

### Requirement: Stylized provisional fox
The provisional fox GLB MUST be a stylized, smooth-shaded character instead of boxes: rounded head, muzzle, pointed ears with inner ears, torso with a lighter chest, arms with paws, legs with paws and a bushy tail with a light tip. It MUST use one material per region (`mat_body`, `mat_eye`, `mat_muzzle`, `mat_chest`, `mat_tail_tip`, `mat_nose`, `mat_inner_ear`, `mat_paws`), keep the `eyeSize_large` and `earSize_large` morph targets, an embedded PNG on `mat_body` with UV coordinates, no unsupported extension, and at most 25,000 triangles. It MUST stay marked `provisional` in the license record and MUST NOT be presented as the final professional model.

#### Scenario: Rounded geometry
- **WHEN** the fox GLB is parsed
- **THEN** the head, torso, limbs and tail meshes have far more vertices than a box (at least 100 each)

#### Scenario: Region materials and budget
- **WHEN** the fox GLB is parsed
- **THEN** every region material above exists, the validator reports no issues and the total triangle count is at most 25,000

### Requirement: Provisional fox armature
The provisional fox GLB MUST contain an `Armature` node under `Pet` with a single skin whose joints are the shared rig bone names, each with the prefix `Bone_` so they never collide with the mesh node names (Bone_Hips, Bone_Spine, Bone_Chest, Bone_Neck, Bone_Head, Bone_Shoulder_L/R, Bone_UpperArm_L/R, Bone_LowerArm_L/R, Bone_Hand_L/R, Bone_UpperLeg_L/R, Bone_LowerLeg_L/R, Bone_Foot_L/R, Bone_Tail_1, Bone_Tail_2, Bone_Tail_3), at most 70 bones, every body-part mesh bound to that skin with at most 4 influences per vertex and normalized weights, while keeping the morph targets and the validator result with no issues. Animation clips are not required.

#### Scenario: Rig names
- **WHEN** the fox GLB is parsed
- **THEN** the skeleton contains every bone name in the contract and no more than 70 bones

#### Scenario: Valid skinning
- **WHEN** a skinned mesh of the fox is inspected
- **THEN** every vertex has weights that sum to 1 (tolerance 0.001) and the mesh is bound to the skeleton

### Requirement: Approved visual design before the definitive model
A definitive pet model MUST be built from a visual design sheet (`docs/pet-visual-design.md`) that fixes the style, proportions, palette, customization options, future slots and animation needs, and that the user approved through mockup renders. The sheet MUST NOT copy, trace or reuse the concept images while their origin and license are unconfirmed.

#### Scenario: Design not approved
- **WHEN** the user has not approved the mockup renders of a species
- **THEN** the integrated GLB of that species is not replaced

#### Scenario: Design approved
- **WHEN** the user approves the mockup renders of a species
- **THEN** the GLB is built from the sheet with independent materials and the shared rig, and is validated before integration

### Requirement: Toy-style fox from the approved design
The fox GLB MUST be built from the design approved on 2026-10-21 (`docs/pet-visual-design.md`): a visible neck between head and torso, big glossy eyes with highlights, wide ears with inner ear, cheek tufts, light muzzle and chest, dark paws, a fluffy tail with a light tip. It MUST contain the empty nodes `Slot_Head`, `Slot_Neck` and `Slot_Back` for future accessories, keep the `Bone_` rig fitted to its proportions, and apply `eyeSize_large` to the eyes, pupils and highlights and `earSize_large` to the ears and inner ears, with the validator reporting no issues.

#### Scenario: Accessory slots and neck
- **WHEN** the fox GLB is parsed
- **THEN** the nodes `Neck`, `Slot_Head`, `Slot_Neck` and `Slot_Back` exist

#### Scenario: Complete morph targets
- **WHEN** the fox GLB is parsed
- **THEN** the pupils and highlights expose `eyeSize_large` and the inner ears expose `earSize_large`

### Requirement: Toy-style wolf from the approved design
The wolf GLB MUST be built from the wolf design approved by the user on 2026-10-21 (`docs/pet-visual-design.md`, an original interpretation, not a copy, of the traits of `lobo.jpg`): taller and slimmer than the fox, a visible neck, a long muzzle with a big dark nose, big blue eyes with highlights, tall pointed ears with pink inner ear, spiky light cheek tufts, three crest spikes, a long light chest strip, light paws and a long low bushy tail with a light tip. It MUST follow the same contract as the fox: one material per region, the `Bone_` rig fitted to its proportions, `eyeSize_large` and `earSize_large` morph targets starting at influence 0, the `Slot_Head`, `Slot_Neck` and `Slot_Back` empties, no unsupported extension, at most 25,000 triangles, and the validator reporting no issues. It MUST have a different silhouette from the fox (longer muzzle, taller body). It remains `provisional` in the license record.

#### Scenario: Wolf conforms to the contract
- **WHEN** the wolf GLB is parsed
- **THEN** it has the region materials, the rig, the slots, the morph targets at 0 and the validator reports no issues

#### Scenario: Wolf differs from the fox
- **WHEN** the wolf and the fox GLBs are compared
- **THEN** the wolf muzzle is longer and its body is taller than the fox ones

### Requirement: GLB wolf activation gate
The wolf descriptor MUST reference the wolf GLB statically (so Metro bundles it) and MUST stay procedural until the constant `ENABLE_GLB_WOLF` is set to true after a physical-device run of the wolf GLB. `ENABLE_GLB_WOLF` was set to true on 2026-10-21 after the user reported on an iPhone (Expo Go) that the movement works and that everything looks right; the evidence is user-reported (no report text or screenshot), Android is NOT VALIDATED and frame rate and memory were not measured. With the gate closed the wolf resolves to the procedural descriptor; with the gate open it resolves to the GLB descriptor with the procedural wolf as fallback.

#### Scenario: Default registry
- **WHEN** the registry is read with the shipped value of `ENABLE_GLB_WOLF` (true)
- **THEN** the wolf resolves to the GLB descriptor and the fox resolves to its own descriptor

#### Scenario: Gate closed
- **WHEN** the registry is built with `enableGlbWolf` set to false
- **THEN** the wolf resolves to a procedural descriptor

#### Scenario: Gate open
- **WHEN** the registry is built with `enableGlbWolf` set to true
- **THEN** the wolf resolves to the GLB descriptor with the license key `pet-provisional-wolf` and the procedural wolf as fallback

### Requirement: Seamless skin
The skin of the fox and the wolf MUST be one continuous surface split into the contract meshes (`Body`, `Neck`, `Head`, `Ear_L`, `Ear_R`, `Arm_L`, `Arm_R`, `Leg_L`, `Leg_R`, `Tail`) so that the join between neighbouring body parts is not visible: neighbouring meshes MUST share boundary vertex positions and their normals at those positions MUST agree. Colored zones (muzzle, chest, paws, tail tip, inner ear) MUST be material zones of the same surface, not separate intersecting meshes. Eye, pupil and highlight meshes keep `eyeSize_large`; the ear meshes keep `earSize_large`.

#### Scenario: Neighbouring meshes share their boundary
- **WHEN** the GLB is parsed
- **THEN** each pair Head/Neck, Neck/Body, Arm/Body, Leg/Body, Tail/Body and Ear/Head shares at least 20 boundary vertex positions

#### Scenario: Shading is continuous across the cut
- **WHEN** the shared boundary vertices of two neighbouring meshes are compared
- **THEN** at least 95% of their normals differ by less than 12 degrees

### Requirement: Bundled asset verification
The change MUST verify that Metro includes the `.glb` in a real bundle export and MUST record the command and the resulting asset in the README, distinguishing it from unit tests and from physical-device validation.

#### Scenario: Export contains the asset
- **WHEN** the project is exported for iOS
- **THEN** the exported assets include a file whose content equals the provisional fox GLB
