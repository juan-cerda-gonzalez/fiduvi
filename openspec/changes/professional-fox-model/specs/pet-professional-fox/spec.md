## ADDED Requirements

### Requirement: Contract version 2 optional materials
The asset contract in `domain/petModelContract.ts` MUST declare `PET_MODEL_CONTRACT_VERSION` equal to 2 and MUST add `mat_ear_tip`, `mat_mouth`, `mat_tongue` and `mat_eye_shine` to the optional material ids, the optional morph target name `blink`, and the reserved animation clip names `Pose_Display`, `Idle`, `Breathe`, `Blink`, `Walk`, `Run`, `Stretch` and `Celebrate`. No new required material, node, morph target or clip MUST be added, so every GLB accepted by contract version 1 MUST still be accepted. A clip whose name is not reserved MUST NOT reject the model and MUST be listed as a warning in the load report. The contract module MUST NOT import `three` or `react-native`.

#### Scenario: New optional materials are declared
- **WHEN** the contract constants are read
- **THEN** the optional material ids contain `mat_ear_tip`, `mat_mouth`, `mat_tongue` and `mat_eye_shine`, the morph names contain `blink`, the reserved clip names are the eight listed, and the contract version is 2

#### Scenario: Unknown clip name
- **GIVEN** a conforming GLB with a clip named `Dance`
- **WHEN** it is loaded
- **THEN** the validator returns no issue for it and the load report lists `Dance` as a warning

#### Scenario: Version 1 assets stay valid
- **GIVEN** the provisional fox and wolf GLBs produced for PET-003
- **WHEN** they are validated with the version 2 contract
- **THEN** the validator returns no issues

#### Scenario: Duplicate new material
- **GIVEN** a scene with two materials named `mat_ear_tip`
- **WHEN** it is validated
- **THEN** the validator returns an issue that reports the duplicate

### Requirement: Professional fox region materials
The professional fox GLB `mobile/assets/models/pets/fox/pet_fox.glb` MUST contain each of these materials exactly once, each assigned to its own region: `mat_body` (main fur), `mat_chest` (chest and belly), `mat_muzzle` (muzzle and cheek fluff), `mat_tail_tip` (tail tip), `mat_paws` (forearms, lower legs and paws), `mat_ear_tip` (ear backs and tips), `mat_inner_ear` (inner ears), `mat_eye` (irises), `mat_nose` (pupils, nose and lash line), `mat_mouth` (mouth interior), `mat_tongue` (tongue) and `mat_eye_shine` (eye catchlights). The authored base color factors MUST be: `mat_chest`, `mat_muzzle` and `mat_tail_tip` `#F7E7D9`; `mat_paws` and `mat_ear_tip` `#4A2E24`; each within a tolerance of 2/255 per channel in sRGB.

#### Scenario: All region materials exist
- **WHEN** the professional fox GLB is parsed
- **THEN** each listed material exists exactly once and is used by at least one primitive

#### Scenario: Secondary colors match the reference palette
- **WHEN** the authored base color factors of `mat_chest`, `mat_tail_tip`, `mat_paws` and `mat_ear_tip` are read
- **THEN** they equal `#F7E7D9`, `#F7E7D9`, `#4A2E24` and `#4A2E24` within the tolerance

### Requirement: Main color customization keeps secondary regions
When the professional fox is displayed, changing `bodyColor` MUST change only `mat_body`, and changing `eyeColor` MUST change only `mat_eye`. The materials `mat_chest`, `mat_muzzle`, `mat_tail_tip`, `mat_paws`, `mat_ear_tip`, `mat_inner_ear`, `mat_nose`, `mat_mouth`, `mat_tongue` and `mat_eye_shine` MUST keep their authored colors. A config change MUST NOT create or dispose any geometry, material or texture.

#### Scenario: Body color change on the real asset
- **GIVEN** the professional fox GLB loaded through the production path
- **WHEN** `bodyColor` changes from `#F36B2B` to another palette color
- **THEN** `mat_body` has the new color and the chest and tail tip materials keep `#F7E7D9`

#### Scenario: Eye color change on the real asset
- **WHEN** `eyeColor` changes
- **THEN** only `mat_eye` changes color

### Requirement: Reference proportions and silhouette
The professional fox MUST follow the proportions of the FIDUVI reference sheet, measured on the exported GLB in its bind pose with the origin at the feet: total height 1.0 m within 0.02 m; head height between 0.26 and 0.29 of the total height; ear height above the top of the skull at least 0.55 of the head height; the height of each eye at least 0.22 of the head height; tail length, measured as the diagonal of the `Tail` bounding box, at least 0.55 of the total height; tail width (x size of the `Tail` bounding box) at least 0.6 of the torso width (x size of the `Body` bounding box); muzzle depth, measured as the distance along +Z between the front of the `Eye_L` bounding box and the front of the `Head` bounding box, at most 0.35 of the head depth (z size of the `Head` bounding box). It MUST be bipedal with the contract nodes of PET-003.

#### Scenario: Proportions within range
- **WHEN** the bounding boxes of `Head`, `Ear_L`, `Eye_L`, `Tail`, `Body` and the whole model are measured
- **THEN** every ratio above is within its range

#### Scenario: Different from the provisional fox
- **WHEN** the head-to-height ratios of the provisional fox and the professional fox are compared
- **THEN** the professional fox ratio is between 0.26 and 0.29 and the provisional fox ratio is outside that range

### Requirement: Fur detail texture within mobile limits
The professional fox MUST carry its fur detail through geometry tufts merged into the seamless skin and one embedded PNG base-color texture on `mat_body` of at most 512x512 pixels, power-of-two, with a mean luminance of at least 0.8 so that `bodyColor` keeps its hue. Other materials MAY reference the same image; any other embedded image MUST be at most 64x64 pixels. Hair particles, alpha-blended or alpha-tested fur cards, KTX2, Draco and meshopt MUST NOT be used.

#### Scenario: Texture limits
- **WHEN** the embedded images of the GLB are inspected
- **THEN** there is one image of at most 512x512 used by `mat_body`, its mean luminance is at least 0.8, and any other image is at most 64x64

#### Scenario: No transparency on fur
- **WHEN** the materials are inspected
- **THEN** no material uses `alphaMode` `BLEND` or `MASK`

#### Scenario: Texture decodes on device
- **WHEN** the professional fox is loaded in Expo Go on the iPhone
- **THEN** the load report shows no texture error and the fur detail is visible

### Requirement: Soft color zone borders and continuous limbs
The borders between the material zones of the seamless skin MUST read as smooth curves, not as a triangle zigzag, and arms and legs MUST read as continuous tapered limbs without a kink at the elbow or knee and without a step between the ankle and the foot. Both are measured on the exported GLB in its bind pose: the mean turning angle along the material borders of the skin, and the largest bend of the radius profile of each arm and leg (second difference between neighbouring slices along the limb, relative to its mean radius). The limits live in `professionalFoxModel.test.ts`. The smoothing MUST NOT remove the face details: the proportions, budgets and seamless-skin requirements MUST still hold.

#### Scenario: Color borders are smooth
- **WHEN** the material borders of the skin meshes are measured
- **THEN** their mean turning angle is within the tested limit

#### Scenario: Limbs are continuous
- **WHEN** the radius profiles of `Arm_L`, `Arm_R`, `Leg_L` and `Leg_R` are measured along their bones
- **THEN** their largest relative bend is within the tested limit

### Requirement: Visible natural neck
The head MUST NOT rest directly on the torso: the professional fox MUST show a neck narrower than the head, with a vertical clearance between the lowest point of the `Head` node and the highest point of the `Body` node, measured on the exported GLB in its bind pose. The limits live in `professionalFoxModel.test.ts`. The head proportions and the total height MUST NOT change because of it.

#### Scenario: Neck visible between head and torso
- **WHEN** the bounding boxes of `Head`, `Neck` and `Body` are measured
- **THEN** the clearance between `Head` and `Body`, the height of `Neck` and its width relative to the head are within the tested limits

### Requirement: Size options reach every morphing mesh
`eyeSize` MUST drive the `eyeSize_large` morph target and `earSize` the `earSize_large` morph target on every mesh of the model that has them, not only on the contract eye and ear nodes, so the iris, pupil, catchlights, lash line and eyelid scale together. The `blink` morph MUST stay at 0.

#### Scenario: Large eyes on the real asset
- **GIVEN** the professional fox GLB
- **WHEN** `eyeSize` is `large` and `earSize` is `large`
- **THEN** every mesh with `eyeSize_large` or `earSize_large` has that influence at 1 and every `blink` influence is 0

### Requirement: Color swatches fit the screen
The color picker MUST wrap its swatches onto more rows when they do not fit the screen width, keeping every swatch whole and at least 44x44 points.

#### Scenario: Eight colors on a phone
- **WHEN** the picker shows the palette on a screen narrower than the swatch row
- **THEN** the row wraps instead of clipping the first and last swatches

### Requirement: Trustworthy diagnostics report
The diagnostics report MUST say when the display pose was requested but not applied because the model has no `Pose_Display` clip. Selecting the current pose again MUST do nothing, and "Run again" MUST reload the model so the status returns from `loading`. The screen MUST offer eye color, eye size and ear size controls, so the device run can check them on the gated professional fox.

#### Scenario: Model without the clip
- **WHEN** the display pose is requested on a ready model without `Pose_Display`
- **THEN** the report says that the pose was not applied

#### Scenario: Run again
- **WHEN** "Run again" is pressed with the same model and pose
- **THEN** the production model is remounted and reports its status again

### Requirement: Professional fox mobile budget
The professional fox GLB MUST have at most 25,000 triangles, at most 14 materials, at most 22 bones in one skin and a file size of at most 1.5 MB, and MUST use only glTF extensions allowed by the PET-003 contract.

#### Scenario: Budget respected
- **WHEN** the GLB is parsed in the test suite
- **THEN** the triangle count, material count, bone count and file size are within the limits

### Requirement: Rig, morph targets and slots readiness
The professional fox MUST contain the `Armature` with every bone of `RIG_BONE_NAMES` (prefix `Bone_`) fitted to its proportions and bound in an A-pose (upper arms between 30° and 60° below horizontal), one skin, at most 4 influences per vertex with weights summing to 1 within 0.001, the morph target `eyeSize_large` on the irises, pupils, catchlights and lash lines, the morph target `earSize_large` on the ears including ear tips and inner ears, the morph target `blink` on the eyelid and lash meshes, every morph influence at 0 by default, and the empties `Slot_Head`, `Slot_Neck` and `Slot_Back`. The seamless-skin boundary rules of PET-003 MUST hold. The only animation clip MUST be `Pose_Display`.

#### Scenario: Rig and skin valid
- **WHEN** the skinned meshes of the GLB are inspected
- **THEN** every contract bone exists, each vertex has normalized weights and at most 4 influences

#### Scenario: Morph targets start at zero
- **WHEN** the GLB is parsed
- **THEN** every `eyeSize_large`, `earSize_large` and `blink` influence is 0

#### Scenario: A-pose bind pose
- **WHEN** the bind pose of `Bone_UpperArm_L` and `Bone_UpperArm_R` is measured
- **THEN** each upper arm points between 30° and 60° below horizontal

#### Scenario: Blink prepared
- **WHEN** the `blink` influence is set to 1 in a Blender preview render
- **THEN** both eyes are closed by the eyelids without the eyelid crossing the muzzle or the brows

#### Scenario: Slots present
- **WHEN** the GLB is parsed
- **THEN** the nodes `Slot_Head`, `Slot_Neck` and `Slot_Back` exist

#### Scenario: Posed deformation reviewed
- **WHEN** the posed preview renders (arm raised, knee bent, tail bent, head turned) are generated
- **THEN** no visible tear or join appears at the shoulders, hips, neck or tail base, as confirmed in the visual review

### Requirement: Professional fox activation gate
The fox descriptor MUST be resolved as follows: when `ENABLE_GLB_FOX` is false the fox is procedural; when `ENABLE_GLB_FOX` is true and `ENABLE_PROFESSIONAL_FOX` is false the fox uses the provisional fox GLB exactly as in PET-003; when both are true the fox uses `pet_fox.glb` with license key `pet-fox`. In every GLB case the procedural fox MUST be the fallback. `ENABLE_PROFESSIONAL_FOX` MUST be shipped `false` until the iPhone validation of the professional fox passes. The wolf resolution MUST NOT change.

#### Scenario: Gate closed
- **WHEN** the registry is built with `enableProfessionalFox` false and `enableGlbFox` true
- **THEN** the fox resolves to the provisional fox GLB descriptor

#### Scenario: Gate open
- **WHEN** the registry is built with `enableProfessionalFox` true and `enableGlbFox` true
- **THEN** the fox resolves to the `pet_fox.glb` descriptor with license key `pet-fox` and the procedural fox as fallback

#### Scenario: Master switch off
- **WHEN** the registry is built with `enableGlbFox` false and `enableProfessionalFox` true
- **THEN** the fox resolves to the procedural descriptor

#### Scenario: Load failure falls back
- **GIVEN** the gate is open
- **WHEN** `pet_fox.glb` fails to load or validate
- **THEN** the procedural fox is rendered and the customization controls keep working

### Requirement: Provisional fox kept for rollback
The provisional fox GLB MUST remain bundled and registered as the gate-closed fox until a later change removes it, and the procedural fox implementation MUST NOT be removed by this change.

#### Scenario: Both fox assets bundled
- **WHEN** the app is exported with `npx expo export --platform ios`
- **THEN** the exported assets contain files whose content equals `pet_provisional_fox.glb` and `pet_fox.glb`

### Requirement: Reference palette in the customization options
`PET_COLORS` MUST contain `#F36B2B` (FIDUVI orange) and `#19A595` (FIDUVI teal) in addition to the existing colors, and the fox defaults MUST be `bodyColor` `#F36B2B` and `eyeColor` `#19A595`. Defaults MUST stay defined per species. Existing colors MUST NOT be removed and the wolf defaults and authored wolf colors MUST NOT change.

#### Scenario: Fox defaults
- **WHEN** a new fox config is created
- **THEN** `bodyColor` is `#F36B2B` and `eyeColor` is `#19A595`

#### Scenario: Wolf unchanged
- **WHEN** a new wolf config is created
- **THEN** its defaults equal the defaults before this change

#### Scenario: Old colors remain valid
- **GIVEN** a config with a color that was in `PET_COLORS` before this change
- **WHEN** it is validated
- **THEN** it is accepted

### Requirement: Relaxed display pose
The app MUST NOT show the professional fox in its T-pose or A-pose. The GLB MUST contain a single-keyframe clip `Pose_Display` with tracks only for contract bones, describing a relaxed, friendly standing pose: arms relaxed along the body, a confident stance, the smiling face and the tail curved to one side. After cloning a model instance and before its first rendered frame, the system MUST sample `Pose_Display` at t = 0 and write the values to the bones of that instance only, without creating an `AnimationMixer` and without per-frame work. Framing MUST be computed after the pose is applied. A model without `Pose_Display` MUST render in its bind pose exactly as before this change. A missing bone MUST be reported as a pose issue of the loaded model (shown by the diagnostics screen and logged only when `__DEV__` is true) and MUST NOT prevent the rest of the pose from being applied. The diagnostics screen MUST be able to request the bind pose instead.

#### Scenario: Pose applied once
- **GIVEN** the professional fox GLB loaded through the production path
- **WHEN** the model is mounted
- **THEN** the instance bones hold the `Pose_Display` values, no `AnimationMixer` exists and no per-frame update modifies the bones

#### Scenario: Arms relaxed after posing
- **WHEN** `Pose_Display` is applied to the professional fox
- **THEN** both upper arms point at least 65° below horizontal (relaxed along the body, unlike the 30-60° A-pose), both hand bones are below their shoulder bones and the lowest vertex stays within 1 cm of y = 0

#### Scenario: Instances do not share the pose state
- **GIVEN** two instances of the professional fox
- **WHEN** a bone of one instance is rotated after posing
- **THEN** the same bone of the other instance and of the cached source are unchanged

#### Scenario: Model without pose clip
- **WHEN** the provisional fox or the wolf GLB is mounted
- **THEN** it renders in its bind pose and no issue is reported for the missing clip

#### Scenario: Missing bone in the clip
- **GIVEN** a `Pose_Display` clip with a track for a bone that does not exist
- **WHEN** the pose is applied
- **THEN** the pose issues name the missing bone and the other tracks are applied

#### Scenario: Pose on device
- **WHEN** the professional fox is shown in Expo Go on the iPhone
- **THEN** it appears in the relaxed pose without tears at the shoulders, hips or tail base, and the diagnostics toggle can show the bind pose for comparison

### Requirement: Reference sheet stored with its origin
The reference sheet MUST be stored as `docs/reference/pet-004/fiduvi_fox_reference_sheet.png` with `docs/reference/pet-004/ORIGIN.md` stating: AI-generated concept reference made for FIDUVI, the authorization date (2026-10-29) and scope (3D modeling reference and repository storage), that it is not a texture and not shipped in the app, and the result of the third-party content check (logos, watermarks, text, recognizable existing characters). If the check finds third-party content, the image MUST NOT be committed and the finding MUST be reported to the user. No file under `mobile/` MUST reference the image.

#### Scenario: Reference recorded
- **WHEN** `docs/reference/pet-004/` is inspected
- **THEN** it contains the sheet and an `ORIGIN.md` with every item above

#### Scenario: Reference not bundled
- **WHEN** the files under `mobile/` and the iOS export are searched for `fiduvi_fox_reference_sheet`
- **THEN** no reference and no exported copy is found

### Requirement: Reproducible Blender source and license
The professional fox MUST be produced by the versioned script `mobile/tools/blender/generate_fiduvi_fox.py` with Blender 5.2.2, sharing its mesh, rig and export helpers with `generate_provisional_pets.py` through `mobile/tools/blender/pet_mesh_lib.py` instead of copying them. The script MUST use fixed random seeds and MUST also save the `.blend` source to `mobile/tools/blender/source/fiduvi_fox.blend`. The script, the `.blend` and the GLB MUST be versioned; if the `.blend` exceeds 10 MB it MUST be tracked with Git LFS instead of being omitted. `mobile/tools/blender/README.md` MUST document the regeneration command, the Blender version, the expected outputs and how to verify them. `licenses.json` MUST contain the key `pet-fox` with author, source, license, `commercialUseVerified`, `generatedByAiModelService: false`, generator version, limitations and `provisional: true` until the acceptance checklist passes. The reference sheet MUST NOT be embedded as a texture or projected onto the geometry.

#### Scenario: License record present
- **WHEN** the license test runs
- **THEN** `pet_fox.glb` has the `pet-fox` record with every field above

#### Scenario: Large source file
- **WHEN** `fiduvi_fox.blend` is larger than 10 MB
- **THEN** `.gitattributes` tracks it with Git LFS and the file is still committed

#### Scenario: Regeneration is reproducible
- **WHEN** the documented command is run twice
- **THEN** both GLBs have the same node names, materials, triangle count and bone count

#### Scenario: Provisional generator still valid
- **WHEN** the provisional fox and wolf are regenerated after the helper extraction
- **THEN** the existing provisional model tests pass

### Requirement: Visual approval and acceptance gate
The professional fox GLB MUST NOT be integrated before the user approves its Blender mockup renders (front, three-quarter, side, back, in the display pose) compared with the reference sheet. It MUST NOT be marked final (`provisional: false`), the README MUST NOT record the fox visual objective as MET, and PET-004 MUST NOT be reported as complete until: the user approves the artistic result, the acceptance checklist in `docs/pet-model-production-spec.md` passes, and the iPhone validation in Expo Go passes. A GLB that loads and renders MUST NOT by itself be reported as a professional or finished fox. Every checklist item MUST be recorded as PASS, FAIL or NOT VALIDATED with its evidence. If the scripted result does not reach the expected quality, the limitations MUST be documented and the model MUST stay provisional.

#### Scenario: Renders not approved
- **WHEN** the user has not approved the mockup renders
- **THEN** `pet_fox.glb` is not added to the registry and `ENABLE_PROFESSIONAL_FOX` stays false

#### Scenario: GLB works but art not approved
- **WHEN** all automated tests pass and the iPhone run passes but the user has not approved the artistic result
- **THEN** PET-004 is reported as not complete and the fox stays `provisional: true`

#### Scenario: Device validation missing
- **WHEN** the iPhone validation of the professional fox has not been reported
- **THEN** the license record stays `provisional: true` and the README records the device validation as pending

#### Scenario: Art approved and device validation passed
- **WHEN** the user approved the artistic result and reported that the iPhone run in Expo Go passed
- **THEN** `ENABLE_PROFESSIONAL_FOX` is true, the license record is `provisional: false`, the README records the fox visual objective as MET for iOS with the evidence type (user statement or report text), and Android stays NOT VALIDATED

### Requirement: Comparison evidence
The change MUST produce, under `docs/evidence/pet-004/`, Blender renders of the professional fox in the display pose (front, three-quarter, side, back), the bind pose, deformation poses, a side-by-side comparison with the provisional fox using the same camera and lighting, and a side-by-side comparison with the matching views of the reference sheet (turnaround, hero face, HAPPY expression), each PNG at most 1024 pixels wide. Each modeling iteration presented to the user MUST include the reference comparison. In-app screenshots from the iPhone MUST be added when the user provides them; when they are not provided the README MUST record them as pending. The diagnostics screen MUST allow switching between the provisional and the professional fox asset when `__DEV__` is true.

#### Scenario: Comparison sheet exists
- **WHEN** the evidence folder is inspected
- **THEN** it contains the four display-pose views, the bind-pose view, the deformation views, the provisional comparison and the reference comparison

#### Scenario: Diagnostics switch
- **GIVEN** the diagnostics screen in `__DEV__`
- **WHEN** the user selects the professional fox
- **THEN** the screen loads `pet_fox.glb` through the production path and shows its load report, and selecting the provisional fox loads `pet_provisional_fox.glb`

### Requirement: Professional fox device validation
The professional fox MUST be validated in Expo Go on a physical iPhone for: load without fallback, texture decode, relaxed display pose without tears, touch rotation, body color change with chest and tail tip unchanged, eye color, eye size, ear size and a 30-second rotation frame-rate observation. The results MUST be recorded in `mobile/README.md` with device model, OS version, runtime, date, each check result and whether the evidence is a screenshot, report text or user statement. Android MUST be recorded as NOT VALIDATED with the blocker while no device exists.

#### Scenario: iPhone run recorded
- **WHEN** the user reports the iPhone run
- **THEN** the README records each check with its result and evidence type

#### Scenario: Unmeasured frame rate
- **WHEN** no frame-rate measurement was taken
- **THEN** the README records frame rate as NOT MEASURED and the check is not reported as passed
