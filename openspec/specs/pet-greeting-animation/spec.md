# pet-greeting-animation Specification

## Purpose
Opt-in, code-driven animation of the 3D pet on Hogar: exercise greetings (wave, jumping jacks, high knees, lateral raises), idle motion, hands kept visible, reduced motion and tap. Added by UX-002 (`design-system-navigation`).

## Requirements
### Requirement: Opt-in pet animation
`PetCanvas` MUST accept an optional `animated` prop (default `false`). When `animated` is `false` the pet MUST render exactly as before this requirement (static display pose, no per-frame bone or position changes), so the pet setup preview and the GLB diagnostics screen are unchanged. When `animated` is `true` the pet MUST play the exercise greetings and idle motion defined below. All motion MUST be computed in the render loop from a mutable animation state (no React state updates per frame), MUST be written on top of the display pose (rest transforms captured per model instance), and MUST NOT require a new GLB, an animation mixer, a new native dependency or a development build.

#### Scenario: Not animated by default
- **GIVEN** a `PetCanvas` rendered without `animated`
- **WHEN** frames are rendered
- **THEN** the arm, hand, leg and tail bones keep their display pose transforms and the model is not moved vertically

#### Scenario: Zero motion restores the display pose
- **GIVEN** an animated GLB pet whose rest transforms were captured from the display pose
- **WHEN** a motion with all values at zero is applied
- **THEN** every animated bone has exactly its display pose rotation

### Requirement: Exercise greetings
When animated, the pet MUST greet the user by performing an exercise. `PetCanvas` MUST accept an `exercise` prop (`wave`, `jumpingJacks`, `highKnees`, `lateralRaises`; default `wave`) and MUST play it when the canvas mounts and every time its `greetingKey` prop changes. Each exercise greeting MUST last 3.2 seconds, start and end in the display pose (amplitudes eased in during the first 0.25 s and out during the last 0.35 s), and drive these bones on top of the display pose, using the axes measured on the bundled GLBs (recorded in `docs/pet-model-production-spec.md`):

| Exercise | Spanish name | Motion |
| --- | --- | --- |
| `wave` | Saludo | right arm out to the side, waving between 70° and 95° at 2 Hz with the hand, two hops in the first 0.8 s (≤ 0.12) |
| `jumpingJacks` | Saltos de tijera | 3 repetitions: both arms opened sideways up to 95° while both legs spread up to 25°, a hop (≤ 0.08) on each open and close |
| `highKnees` | Rodillas arriba | 6 alternating knee lifts (3 per leg, one 1.0 s cycle per pair) (thigh forward up to 80°, knee bent up to 90°), the opposite arm swinging forward up to 40°, small hops (≤ 0.03) |
| `lateralRaises` | Elevaciones laterales | 3 repetitions: both arms raised sideways up to 95° and lowered |

The motion MUST work on every GLB model that follows the rig contract (professional fox, provisional fox, provisional wolf); a model without the rig bones (procedural fallback) MUST still hop and MUST NOT throw. Vertical offsets MUST never be negative. **Hands MUST stay visible from the front**: at no time of any exercise may a hand (`Bone_Hand_L`, `Bone_Hand_R`) be inside the bounding box of the `Head` mesh (within its width, above its bottom and behind its front). Arm raises are therefore capped at 95°: the professional fox has short arms and a head wider than its shoulders (user report 2026-11-24: raised arms disappeared behind the face).

#### Scenario: Wave raises the hand beside the head
- **GIVEN** any bundled GLB with its display pose applied
- **WHEN** the `wave` motion at 1.0 s is applied
- **THEN** `Bone_Hand_R` is higher than `Bone_UpperArm_R` and outside the `Head` bounding box

#### Scenario: Hands never hidden by the head
- **GIVEN** any bundled GLB with its display pose applied
- **WHEN** any exercise is applied at any sampled time of its 3.2 s
- **THEN** neither hand is inside the `Head` bounding box

#### Scenario: Jumping jacks open arms and legs
- **GIVEN** any bundled GLB with its display pose applied
- **WHEN** the `jumpingJacks` motion at the open peak of a repetition is applied
- **THEN** both hands are higher than both shoulders (`Bone_UpperArm_L`, `Bone_UpperArm_R`) and the horizontal distance between the feet is larger than in the display pose

#### Scenario: High knees lift one knee at a time
- **GIVEN** any bundled GLB with its display pose applied
- **WHEN** the `highKnees` motion at the right-knee peak is applied
- **THEN** `Bone_Foot_R` is higher than `Bone_Foot_L` and the left arm swings forward

#### Scenario: Lateral raises open both arms
- **GIVEN** any bundled GLB with its display pose applied
- **WHEN** the `lateralRaises` motion at the top of a repetition is applied
- **THEN** both hands are higher than both shoulders

#### Scenario: Every exercise ends in the display pose
- **WHEN** any exercise is evaluated at 3.2 s or later with reduced motion enabled
- **THEN** all limb angles and the hop are 0

#### Scenario: Replay on greetingKey change
- **GIVEN** an animated canvas that finished its exercise
- **WHEN** its `greetingKey` prop changes
- **THEN** the exercise given by the `exercise` prop starts again from 0 s

#### Scenario: Procedural model
- **GIVEN** a pet model without rig bones
- **WHEN** an exercise motion is applied
- **THEN** no error is thrown and only the vertical hop is visible

### Requirement: Energetic idle
When animated and not exercising, the pet MUST keep a continuous energetic idle: a small rhythmic bounce (at most 0.02 model units, about 1.5 cycles per second) and a sideways tail wag on `Bone_Tail_1` (local Z axis, at most 0.35 rad).

#### Scenario: Idle motion after the exercise
- **WHEN** the motion is evaluated after the exercise has ended, with reduced motion disabled
- **THEN** the bounce is between 0 and 0.02, the tail wag is between -0.35 and 0.35 rad, both vary over time, and all limb angles are 0

### Requirement: Reduced motion
When the system "reduce motion" accessibility setting is enabled, the animated pet MUST NOT hop or bounce and MUST NOT wag its tail; the limb movements of the exercises MUST still play. A change of the setting reported while its initial value is still being read MUST NOT be overwritten by that initial value.

#### Scenario: Reduce motion enabled
- **GIVEN** reduce motion is enabled
- **WHEN** the `jumpingJacks` motion at its first open peak is evaluated
- **THEN** the hop is 0 and the arm raise is greater than 0

### Requirement: Tap the pet
`PetCanvas` MUST accept an optional `onPetPress` callback. A tap on the canvas MUST call it; a one-finger drag MUST still rotate the pet and MUST NOT call it (tap and pan compete; the first to activate wins).

#### Scenario: Tap calls onPetPress
- **WHEN** the user taps the pet once without dragging
- **THEN** `onPetPress` is called once
