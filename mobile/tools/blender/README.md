# Pet model generators (Blender)

Reproducible Python scripts that build the FIDUVI pet GLB models. The scripts are the source of truth; never edit an exported `.glb` by hand.

## Table of Contents
- [Files](#files)
- [Requirements](#requirements)
- [Regenerate the professional fox](#regenerate-the-professional-fox)
- [Regenerate the provisional pets](#regenerate-the-provisional-pets)
- [Verify a regeneration](#verify-a-regeneration)
- [Known limitations](#known-limitations)

## Files

| File | Purpose |
| --- | --- |
| `pet_mesh_lib.py` | Shared, species-agnostic helpers: ellipsoid parts, tapered limb sweeps, seamless skin (union, voxel remesh, smoothing, decimation, labels, region meshes, skin weights), armature, slots, preview renders, GLB export |
| `generate_fiduvi_fox.py` | Professional FIDUVI fox (PET-004): `assets/models/pets/fox/pet_fox.glb` and `source/fiduvi_fox.blend` |
| `generate_provisional_pets.py` | Provisional toy fox and wolf (PET-003): `assets/models/pets/provisional/` |
| `source/fiduvi_fox.blend` | Saved Blender scene of the professional fox (about 1.1 MB, versioned directly; Git LFS is used only if it grows above 10 MB) |

## Requirements

- Blender **5.2.2 LTS** (glTF I/O exporter 5.2.40). On the development machine it is installed at `C:\Program Files\Blender Foundation\Blender 5.2\blender.exe` and is not on `PATH`.
- Run every command from `mobile/`.
- The professional fox reads the reference sheet `docs/reference/pet-004/fiduvi_fox_reference_sheet.png` only to build comparison renders; it is never used as a texture.

## Regenerate the professional fox

```bash
BLENDER="C:/Program Files/Blender Foundation/Blender 5.2/blender.exe"

# GLB + .blend source
"$BLENDER" --background --python tools/blender/generate_fiduvi_fox.py -- --export assets/models/pets/fox

# GLB + .blend + evidence renders (display pose views, face, blink, bind pose, deformation,
# reference comparisons and the provisional-vs-professional comparison)
"$BLENDER" --background --python tools/blender/generate_fiduvi_fox.py -- --export assets/models/pets/fox \
  --preview ../docs/evidence/pet-004 --compare-provisional assets/models/pets/provisional/pet_provisional_fox.glb

# Mockup renders only (no files under assets/ are written)
"$BLENDER" --background --python tools/blender/generate_fiduvi_fox.py -- --design-mockup <output dir>
```

Expected output of `--export`: `assets/models/pets/fox/pet_fox.glb` (about 1.3 MB) and `tools/blender/source/fiduvi_fox.blend`.

## Regenerate the provisional pets

```bash
"$BLENDER" --background --python tools/blender/generate_provisional_pets.py -- assets/models/pets/provisional
```

## Verify a regeneration

The exporter is not byte-for-byte deterministic: two runs of the same script produce files with different bytes and sizes that can differ by a few KB. A regeneration is equivalent when its **structure** is unchanged:

1. Same node names, material names, primitive count, triangle and vertex counts, joint count and animation names (compare the glTF JSON chunk).
2. `npx jest src/features/pet/rendering/glb` passes (asset contract, proportions, palette, budgets, rig, morphs, display pose, seamless skin).
3. `npx expo export --platform ios` bundles the new file (its exported copy has the same MD5 as the source).

Recorded for the professional fox on 2026-11-05 (v14, one export): 54 nodes, 12 materials, 39 primitives, 23,970 triangles, 17,068 vertices, 22 joints, one clip `Pose_Display`. Two exports of v9 (2026-10-29) had the same structure as each other; this was not repeated on v14.

## Known limitations

- Scripted modeling: the result is a stylized, plush-like character. It does not reach the painted fur and sculpted detail of the reference sheet; an artist-made `.blend` exported with the same contract can replace `pet_fox.glb` without code changes (see `docs/pet-model-production-spec.md`).
- Color zones are assigned per face from the nearest source volume, then `relax_zone_borders` turns the zigzag into smooth curves. The professional fox uses it; the provisional pets do not, so their borders stay jagged.
- `generate_provisional_pets.py` places `_L` meshes at -x while `mirrored_bones` places `_L` bones at +x. It is harmless while the provisional models stay in their bind pose; `generate_fiduvi_fox.py` uses anatomical sides (left = +x) for both.
