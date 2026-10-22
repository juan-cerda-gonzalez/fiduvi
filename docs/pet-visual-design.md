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

## Status

| Item | State |
| --- | --- |
| Seamless skin | Added 2026-10-21 after user feedback: merged smooth surface, no visible joins between body parts (design D19) |
| Style decision | **Decided 2026-10-21 by the user: soft, rounded, toy-like (Animal Crossing direction)** |
| Fox design | **Approved by the user on 2026-10-21**; built as the provisional fox GLB (device run pending) |
| Wolf design | **Approved by the user on 2026-10-21** (mockup renders); original interpretation of `lobo.jpg` traits; GLB not built yet |
| Concept images (`zorro.jpg`, `lobo.jpg`) | References only, never copied, traced or used as textures; origin and license unconfirmed (open question Q7) |
| Professional visual objective | **NOT MET** until a final model is approved and validated on devices |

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
