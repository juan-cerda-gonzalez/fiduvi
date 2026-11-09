# FIDUVI Pet Visual Design (toy style)

Visual design sheet for the definitive FIDUVI pets, written **before** the final GLB models (change `pet-3d-glb-models`, design D17). It fixes the look, the customization options and the animation needs so the GLB can be built from an approved design instead of iterating on provisional models. The production contract for the files is in `docs/pet-model-production-spec.md`.

## Table of Contents
- [Status](#status)
- [Style](#style)
- [Fox design](#fox-design)
- [Wolf design](#wolf-design)
- [Palette](#palette)
- [Customization](#customization)
- [Future variants and slots](#future-variants-and-slots)
- [Animation needs](#animation-needs)
- [Technical budget](#technical-budget)
- [Approval](#approval)
- [Professional fox (PET-004)](#professional-fox-pet-004)

## Status

| Item | State |
| --- | --- |
| Seamless skin | Added 2026-10-21 after user feedback: merged smooth surface, no visible joins between body parts (design D19) |
| Style decision | **Decided 2026-10-21 by the user: soft, rounded, toy-like (Animal Crossing direction)** |
| Fox design | **Approved by the user on 2026-10-21**; built as the provisional fox GLB (device run pending) |
| Wolf design | **Approved by the user on 2026-10-21** (mockup renders); original interpretation of `lobo.jpg` traits; GLB not built yet |
| Concept images (`zorro.jpg`, `lobo.jpg`) | References only, never copied, traced or used as textures; origin and license unconfirmed (open question Q7) |
| FIDUVI fox reference sheet (PET-004) | Stored in `docs/reference/pet-004/` (AI-generated concept for FIDUVI, authorized 2026-10-29, see `ORIGIN.md`); modeling reference only, never a texture. Supersedes the toy-style fox design for the professional fox |
| Professional fox (PET-004) | **Accepted 2026-11-09**: artistic result (v14) approved by the user on 2026-11-05; iPhone run in Expo Go passed (user statement); `ENABLE_PROFESSIONAL_FOX` open; Android NOT VALIDATED |
| Professional visual objective | **MET for the fox on iOS** (2026-11-09); **NOT MET** for the wolf |

## Style

- Soft, rounded, plush-toy look; no sharp edges except ear and tail tips.
- Chibi proportions: the head is about 40% of the total height, the body is small and pear-shaped, limbs are short and thick, hands and feet are big round paws.
- Simple, readable shapes that stay recognizable at a small size (the pet is shown about 200 px tall on a phone).
- Faces carry the personality: big wide-set glossy eyes with highlights, tiny nose, small smile.
- Flat, saturated colors with very subtle fur grain; no hair particles, no heavy effects.
- Friendly and expressive. Mostly bipedal, to walk, run, jump and squat later.

## Fox design

| Part | Design |
| --- | --- |
| Head | Wide, slightly flattened sphere, about 40% of the height |
| Face | Cream muzzle that tapers to a small dark nose, tiny smile, cream cheek tufts pointing outward |
| Eyes | Large oval, wide-set, colored iris (customizable), dark pupil, two highlights |
| Ears | Big, tall, rounded triangles tilted outward and slightly back, dark inner ear |
| Neck | Short, narrower than the head and the body, so the head does not sit directly on the torso (user feedback 2026-10-21) |
| Body | Small pear shape, cream chest patch |
| Arms and legs | Short, thick, tapered; dark paws |
| Tail | Big and fluffy, curved up, cream tip |
| Silhouette | Tall ears and a big tail on a small body |

## Wolf design

Same toy style and the same rig as the fox, with a clearly different silhouette. The user asked on 2026-10-21 for the wolf to follow the concept image `lobo.jpg`. Because its origin and license are unconfirmed (open question Q7), the design is an **original interpretation of general traits**, not a copy: nothing is traced and no pixel of the image is used as a texture.

| Part | Design |
| --- | --- |
| Head | Big and slightly narrower than the fox head, longer muzzle |
| Face | Light muzzle with a big dark nose, friendly smile, spiky light cheek tufts pointing outward and back |
| Eyes | Big, wide-set, blue iris (customizable), dark pupil, highlights |
| Ears | Tall, pointed, upright, pink inner ear |
| Crest | Three small fur spikes on top of the head |
| Neck | Short and slim, visible between the head and the torso (user feedback 2026-10-21) |
| Body | Taller and slimmer than the fox, long light chest strip from chin to belly |
| Arms and legs | Longer than the fox, light paws |
| Tail | Long, bushy, carried low, light tip |
| Silhouette | Tall upright ears, long muzzle, crest and a low tail on a taller body |

The detail level of the concept image (sculpted fur, teeth, claws) is not reachable with a script. Matching it needs either a 3D artist or a licensed third-party model whose commercial use is verified (see Approval).

## Palette

| Region | Fox default | Wolf default | Customizable now |
| --- | --- | --- | --- |
| Body (`mat_body`) | Orange `#FF9F43` | Slate blue-grey `#5B6B80` | **Yes** (body color) |
| Eyes (`mat_eye`) | Green | Blue | **Yes** (eye color) |
| Muzzle, cheeks, chest (`mat_muzzle`, `mat_chest`) | Cream `#FFF1D6` | Light grey `#E6EAF0` | No (fixed per species) |
| Tail tip (`mat_tail_tip`) | Cream white | Species pattern | No |
| Paws (`mat_paws`) | Dark brown `#4A2C1D` | Light grey `#E6EAF0` | No |
| Nose, mouth, pupils (`mat_nose`) | Dark brown | Near black | No |
| Inner ear (`mat_inner_ear`) | Dark brown | Pink `#E6737F` | No |

## Customization

| Option | Representation in the model |
| --- | --- |
| Body color | `mat_body` base color factor |
| Eye color | `mat_eye` base color factor |
| Eye size (`normal`, `large`) | Morph target `eyeSize_large` on the eyes, pupils and highlights |
| Ear size (`small`, `large`) | Morph target `earSize_large` on the ears and inner ears |

The panel `PetCustomizationPanel` on the main screen already offers these four controls. A control exists only if the model really supports it.

## Future variants and slots

Not implemented in this change; the model is prepared for them.

- Independent materials already allow later controls for chest, muzzle, tail tip and paws colors.
- Empty nodes reserved for accessories: `Slot_Head` (hats), `Slot_Neck` (scarves), `Slot_Back` (backpacks).
- Evolution stages as scale and shape-key variants (`body_*` prefix) or swapped meshes.
- Patterns (stripes, spots) as an extra texture layer on `mat_body`.

## Animation needs

Rig with the shared `Bone_` names (`RIG_BONE_NAMES`): idle breathing, walk, run, jump, squat, plus emotions (blink, ear twitch, tail wag). Clips are not part of this change.

## Technical budget

Hypotheses to confirm on devices: about 15,000 triangles (the seamless fox has 18,506 and the wolf 20,522, above this hypothesis and within the 25,000 limit checked by the tests; frame rate must confirm it), one neutral base-color texture of 128 px or less, at most 10 materials, about 25 bones, PNG textures embedded in the GLB.

## Approval

The fox and the wolf designs are each approved only when the user accepts their mockup renders (front, three-quarter, side, back). Until then the GLB is not rebuilt and the integrated provisional fox stays unchanged.

## Professional fox (PET-004)

Art target of the professional FIDUVI fox (change `professional-fox-model`). The reference is `docs/reference/pet-004/fiduvi_fox_reference_sheet.png`. It replaces the toy-style proportions above for the fox only; the wolf keeps the toy-style design.

### Personality

A fitness companion that cheers the user on: friendly, warm, energetic and confident; cute but not babyish; never realistic and never a generic assembly of spheres and cylinders.

### Mandatory traits

| Part | Trait from the reference | 3D realization |
| --- | --- | --- |
| Proportions | About 3.5 to 4 heads tall; big head, small compact body | Head height 26-29% of total height (tested) |
| Head | Round skull, wide cheeks with outward cream fluff, orange forehead tuft | Lofted skull, cheek fluff and forehead tuft merged into the skin |
| Eyes | Large, wide-set, teal iris, big dark pupil, one large and one small catchlight, dark upper lash line | Iris (`mat_eye`), pupil and lash line (`mat_nose`), two catchlights (`mat_eye_shine`), eyelids for `blink` |
| Ears | Very large, pointed, upright and slightly outward; dark backs and tips; light pink-cream inner ear | Ear height above skull at least 55% of head height; `mat_ear_tip`, `mat_inner_ear` |
| Muzzle | Short, cream, small dark nose, open happy smile, pink tongue | Head front at most 35% of head depth ahead of the eyes; `mat_muzzle`, `mat_nose`, `mat_mouth`, `Tongue` (`mat_tongue`) |
| Body | Orange; cream chest and belly from chin to belly with a fluffy chest ruff | `mat_body` and `mat_chest` zones; chest tufts |
| Limbs | Short; dark "stockings" on forearms and lower legs; big round paws | `mat_paws` zone from mid-forearm and mid-shin down |
| Tail | Very large and fluffy, curved, orange with a long cream tip | Tail bounding-box diagonal at least 55% of height, width at least 60% of torso width; `mat_tail_tip` |
| Fur | Soft, visible fur grain and tufts, not strands | Geometry tufts plus one 512x512 grayscale fur-stroke texture on `mat_body`; no particles, no alpha cards |
| Pose | Friendly, confident stance; T-pose given only for modeling | A bind pose for the rig; relaxed `Pose_Display` shown in the app |

### Region materials and colors

| Region | Material | Color | Customizable |
| --- | --- | --- | --- |
| Main fur | `mat_body` | `#F36B2B` default (tinted texture) | Yes (body color) |
| Chest and belly | `mat_chest` | `#F7E7D9` | No |
| Muzzle and cheek fluff | `mat_muzzle` | `#F7E7D9` | No |
| Tail tip | `mat_tail_tip` | `#F7E7D9` | No |
| Forearms, lower legs, paws | `mat_paws` | `#4A2E24` | No |
| Ear backs and tips | `mat_ear_tip` | `#4A2E24` | No |
| Inner ears | `mat_inner_ear` | `#F2C9B8` | No |
| Irises | `mat_eye` | `#19A595` default | Yes (eye color) |
| Pupils, nose, lash line | `mat_nose` | `#1E1412` | No |
| Mouth interior | `mat_mouth` | `#5A1E1E` | No |
| Tongue | `mat_tongue` | `#E9817F` | No |
| Eye catchlights | `mat_eye_shine` | `#FFFFFF` | No |

### Poses and animation readiness

- **Bind pose:** A-pose (upper arms 30-60 degrees below horizontal), used only for modeling and rigging; never shown to the user.
- **Display pose:** the GLB clip `Pose_Display` (one keyframe): arms relaxed along the body, confident stance, slight head tilt, tail curved to one side. The app applies it once after loading.
- **Prepared, not implemented:** reserved clip names `Idle`, `Breathe`, `Blink`, `Walk`, `Run`, `Stretch`, `Celebrate`; morph target `blink` on the eyelids; shared 22-bone `Bone_` rig.

### What scripted modeling cannot reach

The reference is a painted render with sculpted fur clumps and soft strand shading. A Python-built mesh with one small texture cannot reproduce strand-level fur, painted shading or hand-tuned expression details. The target is the closest stylized equivalent; the gap is recorded in the iteration log and an artist can replace the model later through the same contract.

### Current limitations

Fur has no strands (tufts and texture grain only), the lighting is not tuned for the new materials, the display pose has not been shown on a device, Android is NOT VALIDATED, and frame rate and memory are NOT MEASURED. See `mobile/README.md` ("PET-004 limitations").

### Future work

Not in PET-004: idle, breathing, blink, walk, run, stretch and celebrate animations; expressions beyond the default happy face; evolution; advanced customization; replacing the scripted model with an artist-produced one.

### Visual acceptance checklist

Each item is recorded as PASS, FAIL or NOT VALIDATED with its evidence (renders in `docs/evidence/pet-004/`, user approval, iPhone screenshots):

1. Reads as the FIDUVI fox of the reference at first glance (silhouette: big ears, big head, big tail, small body).
2. Proportions within the tested ranges.
3. Face is cute and friendly: big expressive eyes with catchlights, open smile, short muzzle.
4. Color zones match the reference palette (cream chest, muzzle, tail tip; dark ear tips, stockings and paws).
5. Fur reads as soft (tufts and texture grain), not as smooth plastic primitives.
6. No visible joins, tears or artifacts in the display pose and in the deformation poses.
7. Display pose is relaxed and friendly; no T/A-pose visible in the app.
8. Clearly better than the provisional fox in the side-by-side comparison.
9. Approved by the user.
