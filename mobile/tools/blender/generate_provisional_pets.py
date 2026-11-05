"""
Generates the PROVISIONAL pet GLB models (toy style, smooth ellipsoids, rigged) built from the
approved designs in docs/pet-visual-design.md (design D15-D18 of the change).

Neither model is the final professional art and neither MUST be mistaken for it. They follow the asset
contract in docs/pet-model-production-spec.md: bipedal node names, one named material per region,
`eyeSize_large` / `earSize_large` shape keys (exported as morph targets) and an embedded neutral PNG
detail texture on `mat_body`.

Usage (from mobile/):
  "C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe" --background --python tools/blender/generate_provisional_pets.py -- assets/models/pets/provisional
Optional preview renders (front, three-quarter, side, body tinted orange), written after the export:
  ... -- assets/models/pets/provisional --preview <output dir>

Generic helpers (ellipsoids, seamless skin, rig, slots, renders, export) live in pet_mesh_lib.py,
shared with generate_fiduvi_fox.py.

Coordinates: this script works in glTF space (Y up, +Z forward) and converts to Blender space
(Z up, -Y forward) in `to_blender`, so the exported file has +Z forward and feet at y = 0.
"""

import math
import os
import random
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from pet_mesh_lib import (  # noqa: E402  (the path is set above: Blender does not add the script folder)
    add_shape,
    add_slots,
    build_seamless_skin,
    export_glb,
    mirrored,
    mirrored_bones,
    render_view,
    reset_scene,
    setup_preview_scene,
    tint_body_for_preview,
)

TEXTURE_SIZE = 64

MATERIALS = {
    "mat_body": (1.0, 1.0, 1.0, 1.0),
    "mat_eye": (0.1, 0.8, 0.6, 1.0),
    "mat_chest": (1.0, 0.93, 0.78, 1.0),
    "mat_tail_tip": (0.98, 0.96, 0.92, 1.0),
    "mat_muzzle": (1.0, 0.93, 0.78, 1.0),
    "mat_nose": (0.08, 0.06, 0.06, 1.0),
    "mat_inner_ear": (0.25, 0.12, 0.08, 1.0),
    "mat_paws": (0.18, 0.1, 0.07, 1.0),
}


# Wolf palette (design sheet): slate body is tinted in the preview, the rest is fixed per species.
WOLF_PALETTE = {
    "mat_eye": (0.1, 0.45, 0.95, 1.0),
    "mat_chest": (0.9, 0.92, 0.95, 1.0),
    "mat_muzzle": (0.9, 0.92, 0.95, 1.0),
    "mat_tail_tip": (0.95, 0.96, 0.98, 1.0),
    "mat_nose": (0.03, 0.03, 0.04, 1.0),
    "mat_inner_ear": (0.9, 0.45, 0.5, 1.0),
    "mat_paws": (0.9, 0.92, 0.95, 1.0),
}
FOX_TINT = (1.0, 0.45, 0.12, 1.0)
WOLF_TINT = (0.36, 0.44, 0.56, 1.0)


def create_detail_image():
    """Neutral (near white) noise: multiplying it by a tint keeps the detail visible."""
    image = bpy.data.images.new("pet_detail", TEXTURE_SIZE, TEXTURE_SIZE, alpha=False)
    rng = random.Random(12345)
    pixels = []
    for _ in range(TEXTURE_SIZE * TEXTURE_SIZE):
        value = rng.randint(228, 255) / 255.0  # subtle: the tint must dominate, the grain only adds depth
        pixels.extend((value, value, value, 1.0))
    image.pixels = pixels
    image.file_format = "PNG"
    image.pack()
    return image


def create_materials(image, overrides=None):
    materials = {}
    for name, color in {**MATERIALS, **(overrides or {})}.items():
        material = bpy.data.materials.new(name)
        material.use_nodes = True
        bsdf = material.node_tree.nodes["Principled BSDF"]
        bsdf.inputs["Base Color"].default_value = color
        bsdf.inputs["Metallic"].default_value = 0.0
        bsdf.inputs["Roughness"].default_value = 0.8
        if name == "mat_body":
            texture = material.node_tree.nodes.new("ShaderNodeTexImage")
            texture.image = image
            material.node_tree.links.new(texture.outputs["Color"], bsdf.inputs["Base Color"])
        materials[name] = material
    return materials


# Bones in glTF space, fitted to each design. Names: RIG_BONE_NAMES in petModelContract.ts.
# `_S` means "both sides": x is given for the left side and mirrored for the right side.
FOX_BONES = mirrored_bones([
    ("Bone_Hips", None, (0, 0.40, 0), (0, 0.52, 0)),
    ("Bone_Spine", "Bone_Hips", (0, 0.52, 0), (0, 0.66, 0)),
    ("Bone_Chest", "Bone_Spine", (0, 0.66, 0), (0, 0.82, 0)),
    ("Bone_Neck", "Bone_Chest", (0, 0.82, 0.02), (0, 0.95, 0.03)),
    ("Bone_Head", "Bone_Neck", (0, 0.95, 0.03), (0, 1.7, 0.03)),
    ("Bone_Tail_1", "Bone_Hips", (0, 0.24, -0.13), (0, 0.42, -0.39)),
    ("Bone_Tail_2", "Bone_Tail_1", (0, 0.42, -0.39), (0, 0.60, -0.64)),
    ("Bone_Tail_3", "Bone_Tail_2", (0, 0.60, -0.64), (0, 0.78, -0.90)),
    ("Bone_Shoulder_S", "Bone_Chest", (-0.1, 0.78, 0.03), (-0.3, 0.78, 0.03)),
    ("Bone_UpperArm_S", "Bone_Shoulder_S", (-0.38, 0.78, 0.04), (-0.4, 0.63, 0.04)),
    ("Bone_LowerArm_S", "Bone_UpperArm_S", (-0.4, 0.63, 0.04), (-0.42, 0.5, 0.05)),
    ("Bone_Hand_S", "Bone_LowerArm_S", (-0.42, 0.5, 0.05), (-0.43, 0.42, 0.06)),
    ("Bone_UpperLeg_S", "Bone_Hips", (-0.14, 0.42, 0.0), (-0.14, 0.26, 0.0)),
    ("Bone_LowerLeg_S", "Bone_UpperLeg_S", (-0.14, 0.26, 0.0), (-0.14, 0.12, 0.0)),
    ("Bone_Foot_S", "Bone_LowerLeg_S", (-0.14, 0.12, 0.0), (-0.14, 0.06, 0.2)),
])

WOLF_BONES = mirrored_bones([
    ("Bone_Hips", None, (0, 0.50, 0), (0, 0.64, 0)),
    ("Bone_Spine", "Bone_Hips", (0, 0.64, 0), (0, 0.84, 0)),
    ("Bone_Chest", "Bone_Spine", (0, 0.84, 0), (0, 1.04, 0)),
    ("Bone_Neck", "Bone_Chest", (0, 1.04, 0.02), (0, 1.2, 0.03)),
    ("Bone_Head", "Bone_Neck", (0, 1.2, 0.03), (0, 1.95, 0.03)),
    ("Bone_Tail_1", "Bone_Hips", (0, 0.41, -0.07), (0, 0.513, -0.36)),
    ("Bone_Tail_2", "Bone_Tail_1", (0, 0.513, -0.36), (0, 0.62, -0.655)),
    ("Bone_Tail_3", "Bone_Tail_2", (0, 0.62, -0.655), (0, 0.728, -0.949)),
    ("Bone_Shoulder_S", "Bone_Chest", (-0.1, 1.0, 0.02), (-0.28, 1.0, 0.02)),
    ("Bone_UpperArm_S", "Bone_Shoulder_S", (-0.36, 1.02, 0.02), (-0.37, 0.78, 0.02)),
    ("Bone_LowerArm_S", "Bone_UpperArm_S", (-0.37, 0.78, 0.02), (-0.385, 0.58, 0.03)),
    ("Bone_Hand_S", "Bone_LowerArm_S", (-0.385, 0.58, 0.03), (-0.39, 0.42, 0.04)),
    ("Bone_UpperLeg_S", "Bone_Hips", (-0.13, 0.62, 0.0), (-0.13, 0.38, 0.0)),
    ("Bone_LowerLeg_S", "Bone_UpperLeg_S", (-0.13, 0.38, 0.0), (-0.13, 0.16, 0.0)),
    ("Bone_Foot_S", "Bone_LowerLeg_S", (-0.13, 0.16, 0.0), (-0.13, 0.06, 0.2)),
])

# Skin chains: bones blended along an axis at the given centers (glTF space).
FOX_CHAINS = {
    "body": ("y", [0.46, 0.59, 0.73]),
    "arm": ("y", [0.70, 0.55, 0.45]),
    "leg": ("y", [0.33, 0.19, 0.07]),
    "tail": ("z", [-0.26, -0.52, -0.77]),
}
WOLF_CHAINS = {
    "body": ("y", [0.56, 0.74, 0.95]),
    "arm": ("y", [0.90, 0.66, 0.48]),
    "leg": ("y", [0.50, 0.27, 0.08]),
    "tail": ("z", [-0.21, -0.51, -0.80]),
}


HEAD_PART_PREFIXES = ("Head", "Muzzle", "Nose", "MouthSmile", "Eye", "Pupil", "EyeShine", "EyeShineSmall",
                      "Cheek", "Ear", "EarInner", "Crest")


def lift_head_and_add_neck(root, materials, lift, neck_center, neck_radii):
    """Raises every head part by `lift` and adds a slim neck so the head does not sit on the torso."""
    for obj in list(root.children):
        if obj.type == "MESH" and obj.name.split("_")[0].rstrip("0123456789") in HEAD_PART_PREFIXES:
            center = list(obj["center"])
            obj["center"] = [center[0], center[1] + lift, center[2]]
            for vertex in obj.data.vertices:
                vertex.co.z += lift
            if obj.data.shape_keys is not None:
                for block in obj.data.shape_keys.key_blocks:
                    for point in block.data:
                        point.co.z += lift
    add_shape("Neck", materials["mat_body"], neck_radii, neck_center, root, segments=(22, 14))


def build_toy_fox(materials, rig=True):
    """Toy-style fox from the approved design (docs/pet-visual-design.md), rigged unless `rig` is False."""
    root = bpy.data.objects.new("Pet", None)
    bpy.context.scene.collection.objects.link(root)
    fine = (32, 22)
    small = (14, 10)
    eye = {"name": "eyeSize_large", "factor": 0.6}
    ear = {"name": "earSize_large", "factor": 0.45}

    add_shape("Body", materials["mat_body"], (0.30, 0.27, 0.25), (0, 0.58, 0), root, taper=0.15, segments=fine)
    add_shape("Chest", materials["mat_chest"], (0.2, 0.2, 0.1), (0, 0.56, 0.2), root, segments=(22, 14))
    add_shape("Head", materials["mat_body"], (0.46, 0.37, 0.38), (0, 1.1, 0.03), root, segments=fine)
    add_shape("Muzzle", materials["mat_muzzle"], (0.17, 0.12, 0.2), (0, 1.02, 0.35), root,
              taper=0.3, taper_axis="z", segments=(24, 16))
    add_shape("Nose", materials["mat_nose"], (0.055, 0.042, 0.045), (0, 1.07, 0.54), root, segments=small)
    for side in ("L", "R"):
        sign = 1 if side == "L" else -1
        add_shape("MouthSmile_" + side, materials["mat_nose"], (0.04, 0.012, 0.012),
                  (mirrored(side, 0.035), 0.965, 0.5), root, (0, 0, -22 * sign), segments=(10, 6))
        add_shape("Eye_" + side, materials["mat_eye"], (0.075, 0.095, 0.04),
                  (mirrored(side, 0.19), 1.14, 0.365), root, morph=eye, segments=(20, 14))
        add_shape("Pupil_" + side, materials["mat_nose"], (0.05, 0.07, 0.022),
                  (mirrored(side, 0.19), 1.135, 0.395), root, morph=eye,
                  morph_center=(mirrored(side, 0.19), 1.14, 0.365), segments=(16, 10))
        add_shape("EyeShine_" + side, materials["mat_tail_tip"], (0.022, 0.026, 0.012),
                  (mirrored(side, 0.175), 1.175, 0.41), root, morph=eye,
                  morph_center=(mirrored(side, 0.19), 1.14, 0.365), segments=(10, 8))
        add_shape("EyeShineSmall_" + side, materials["mat_tail_tip"], (0.011, 0.013, 0.008),
                  (mirrored(side, 0.21), 1.1, 0.41), root, morph=eye,
                  morph_center=(mirrored(side, 0.19), 1.14, 0.365), segments=(8, 6))
        add_shape("Cheek_" + side, materials["mat_muzzle"], (0.12, 0.1, 0.16),
                  (mirrored(side, 0.3), 1.0, 0.14), root, (0, -35 * sign, 0),
                  taper=0.5, taper_axis="z", segments=(18, 12))
        add_shape("Ear_" + side, materials["mat_body"], (0.17, 0.28, 0.06),
                  (mirrored(side, 0.24), 1.55, -0.02), root, (-8, 0, 16 * sign), taper=0.8, morph=ear)
        add_shape("EarInner_" + side, materials["mat_inner_ear"], (0.1, 0.2, 0.035),
                  (mirrored(side, 0.24), 1.53, 0.03), root, (-8, 0, 16 * sign), taper=0.8, morph=ear,
                  morph_center=(mirrored(side, 0.24), 1.55, -0.02))
        add_shape("ShoulderPad_" + side, materials["mat_body"], (0.11, 0.11, 0.11),
                  (mirrored(side, 0.36), 0.78, 0.03), root, segments=(18, 12))
        add_shape("Arm_" + side, materials["mat_body"], (0.095, 0.17, 0.095),
                  (mirrored(side, 0.4), 0.62, 0.04), root, (0, 0, -12 * sign), taper=-0.2)
        add_shape("PawArm_" + side, materials["mat_paws"], (0.1, 0.09, 0.1),
                  (mirrored(side, 0.43), 0.47, 0.06), root, segments=(18, 12))
        add_shape("Leg_" + side, materials["mat_body"], (0.12, 0.2, 0.13),
                  (mirrored(side, 0.14), 0.2, 0.0), root, taper=-0.2)
        add_shape("PawLeg_" + side, materials["mat_paws"], (0.15, 0.12, 0.19),
                  (mirrored(side, 0.14), 0.12, 0.05), root, segments=(20, 12))
    add_shape("Tail", materials["mat_body"], (0.2, 0.2, 0.4), (0, 0.45, -0.45), root, (35, 0, 0),
              taper=0.25, taper_axis="z", segments=(26, 16))
    add_shape("TailTip", materials["mat_tail_tip"], (0.19, 0.19, 0.22), (0, 0.62, -0.7), root, (35, 0, 0),
              taper=0.5, taper_axis="z", segments=(22, 14))
    lift_head_and_add_neck(root, materials, 0.16, (0, 0.88, 0.02), (0.17, 0.14, 0.16))
    add_slots(root, {"Slot_Head": (0, 1.63, 0.0), "Slot_Neck": (0, 0.93, 0.1), "Slot_Back": (0, 0.62, -0.27)})
    build_seamless_skin(root, materials, FOX_BONES, FOX_CHAINS, rig, ear)
    return root


def build_toy_wolf(materials, rig=True):
    """Toy-style wolf from the approved design (original interpretation, docs/pet-visual-design.md)."""
    root = bpy.data.objects.new("Pet", None)
    bpy.context.scene.collection.objects.link(root)
    fine = (32, 22)
    small = (14, 10)
    eye = {"name": "eyeSize_large", "factor": 0.6}
    ear = {"name": "earSize_large", "factor": 0.45}
    eye_center = (0.2, 1.22, 0.35)
    ear_center = (0.3, 1.62, -0.03)

    add_shape("Body", materials["mat_body"], (0.27, 0.36, 0.22), (0, 0.8, 0), root, taper=0.2, segments=fine)
    add_shape("Chest", materials["mat_chest"], (0.12, 0.3, 0.08), (0, 0.8, 0.19), root, segments=(20, 16))
    add_shape("Head", materials["mat_body"], (0.46, 0.34, 0.38), (0, 1.18, 0.03), root, segments=fine)
    add_shape("Muzzle", materials["mat_muzzle"], (0.18, 0.13, 0.32), (0, 1.07, 0.43), root,
              taper=0.35, taper_axis="z", segments=(24, 16))
    add_shape("Nose", materials["mat_nose"], (0.07, 0.05, 0.055), (0, 1.12, 0.73), root, segments=small)
    for index, (x, y, z, tilt) in enumerate(((0.05, 1.54, -0.02, -25), (0.0, 1.55, -0.1, -40), (-0.05, 1.54, -0.02, -25))):
        add_shape("Crest_%d" % (index + 1), materials["mat_body"], (0.05, 0.13, 0.05), (x, y, z), root,
                  (tilt, 0, (index - 1) * -12), taper=0.9, segments=(12, 8))
    for side in ("L", "R"):
        sign = 1 if side == "L" else -1
        add_shape("MouthSmile_" + side, materials["mat_nose"], (0.05, 0.012, 0.012),
                  (mirrored(side, 0.04), 0.985, 0.66), root, (0, 0, -20 * sign), segments=(10, 6))
        add_shape("Eye_" + side, materials["mat_eye"], (0.085, 0.1, 0.04),
                  (mirrored(side, 0.2), 1.22, 0.35), root, morph=eye, segments=(20, 14))
        add_shape("Pupil_" + side, materials["mat_nose"], (0.055, 0.07, 0.022),
                  (mirrored(side, 0.2), 1.217, 0.378), root, morph=eye,
                  morph_center=(mirrored(side, eye_center[0]), eye_center[1], eye_center[2]), segments=(16, 10))
        add_shape("EyeShine_" + side, materials["mat_tail_tip"], (0.024, 0.028, 0.012),
                  (mirrored(side, 0.183), 1.26, 0.394), root, morph=eye,
                  morph_center=(mirrored(side, eye_center[0]), eye_center[1], eye_center[2]), segments=(10, 8))
        add_shape("EyeShineSmall_" + side, materials["mat_tail_tip"], (0.012, 0.014, 0.008),
                  (mirrored(side, 0.222), 1.18, 0.394), root, morph=eye,
                  morph_center=(mirrored(side, eye_center[0]), eye_center[1], eye_center[2]), segments=(8, 6))
        for tuft, (tx, ty, tz, turn, roll) in enumerate(((0.34, 1.07, 0.1, 65, 8), (0.31, 0.98, 0.1, 55, -10), (0.28, 0.9, 0.08, 45, -22))):
            add_shape("Cheek%d_%s" % (tuft + 1, side), materials["mat_muzzle"], (0.09, 0.07, 0.18),
                      (mirrored(side, tx), ty, tz), root, (0, -turn * sign, roll * sign),
                      taper=0.7, taper_axis="z", segments=(14, 10))
        add_shape("Ear_" + side, materials["mat_body"], (0.2, 0.3, 0.06),
                  (mirrored(side, 0.3), 1.62, -0.03), root, (-6, 0, 24 * sign), taper=0.8, morph=ear)
        add_shape("EarInner_" + side, materials["mat_inner_ear"], (0.12, 0.22, 0.035),
                  (mirrored(side, 0.3), 1.6, 0.025), root, (-6, 0, 24 * sign), taper=0.8, morph=ear,
                  morph_center=(mirrored(side, ear_center[0]), ear_center[1], ear_center[2]))
        add_shape("ShoulderPad_" + side, materials["mat_body"], (0.09, 0.09, 0.09),
                  (mirrored(side, 0.33), 1.02, 0.02), root, segments=(18, 12))
        add_shape("Arm_" + side, materials["mat_body"], (0.075, 0.26, 0.075),
                  (mirrored(side, 0.36), 0.78, 0.02), root, (0, 0, -10 * sign), taper=-0.2)
        add_shape("PawArm_" + side, materials["mat_paws"], (0.085, 0.085, 0.085),
                  (mirrored(side, 0.39), 0.5, 0.04), root, segments=(18, 12))
        add_shape("Leg_" + side, materials["mat_body"], (0.1, 0.3, 0.11),
                  (mirrored(side, 0.13), 0.32, 0.0), root, taper=-0.2)
        add_shape("PawLeg_" + side, materials["mat_paws"], (0.13, 0.085, 0.17),
                  (mirrored(side, 0.13), 0.085, 0.06), root, segments=(20, 12))
    add_shape("Tail", materials["mat_body"], (0.16, 0.16, 0.42), (0, 0.55, -0.46), root, (20, 0, 0),
              taper=0.2, taper_axis="z", segments=(26, 16))
    add_shape("TailTip", materials["mat_tail_tip"], (0.16, 0.16, 0.22), (0, 0.653, -0.742), root, (20, 0, 0),
              taper=0.55, taper_axis="z", segments=(22, 14))
    lift_head_and_add_neck(root, materials, 0.26, (0, 1.14, 0.02), (0.16, 0.13, 0.15))
    add_slots(root, {"Slot_Head": (0, 1.8, 0.0), "Slot_Neck": (0, 1.1, 0.1), "Slot_Back": (0, 0.85, -0.22)})
    build_seamless_skin(root, materials, WOLF_BONES, WOLF_CHAINS, rig, ear)
    return root


def apply_test_pose():
    """Bends a few bones to prove that the skin weights deform the model (preview only)."""
    armature = bpy.data.objects["Armature"]
    pose = {
        "Bone_UpperLeg_R": (math.radians(-55), 0, 0),
        "Bone_LowerLeg_R": (math.radians(70), 0, 0),
        "Bone_UpperArm_L": (0, 0, math.radians(70)),
        "Bone_Tail_2": (math.radians(-25), 0, 0),
        "Bone_Head": (0, 0, math.radians(15)),
    }
    for name, rotation in pose.items():
        bone = armature.pose.bones[name]
        bone.rotation_mode = "XYZ"
        bone.rotation_euler = rotation


def render_previews(preview_dir, views=None, prefix="fox", tint_color=FOX_TINT):
    """Cycles renders of the current scene: front, three-quarter and side, body tinted.

    Two more renders (pose_front, pose_side) show the rig: some bones are bent.
    """
    os.makedirs(preview_dir, exist_ok=True)
    tint_body_for_preview(tint_color)
    camera = setup_preview_scene()
    views = views or [("front", 0), ("three_quarter", 40), ("side", 90), ("pose_front", 0), ("pose_side", 90)]
    for label, angle in views:
        if label == "pose_front":
            apply_test_pose()
        render_view(camera, os.path.join(preview_dir, "%s_%s.png" % (prefix, label)), angle)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if "--design-mockup" in argv:
        # Mockup renders for design approval; nothing is written to assets.
        mockup_dir = os.path.abspath(argv[argv.index("--design-mockup") + 1])
        species = argv[argv.index("--species") + 1] if "--species" in argv else "fox"
        reset_scene()
        if species == "wolf":
            materials = create_materials(create_detail_image(), WOLF_PALETTE)
            build_toy_wolf(materials, rig=False)
            tint_color = WOLF_TINT
        else:
            materials = create_materials(create_detail_image())
            build_toy_fox(materials, rig=False)
            tint_color = FOX_TINT
        views = [("front", 0), ("three_quarter", 40), ("side", 90), ("back", 180)]
        render_previews(mockup_dir, views, "toy_" + species, tint_color)
        return
    preview_dir = argv[argv.index("--preview") + 1] if "--preview" in argv else None
    positional = [value for value in argv if not value.startswith("--") and value != preview_dir]
    output_dir = os.path.abspath(positional[0] if positional else "assets/models/pets/provisional")
    os.makedirs(output_dir, exist_ok=True)

    for species_id in ("fox", "wolf"):
        reset_scene()
        image = create_detail_image()
        if species_id == "fox":
            materials = create_materials(image)
            build_toy_fox(materials)
        else:
            materials = create_materials(image, WOLF_PALETTE)
            build_toy_wolf(materials)
        path = os.path.join(output_dir, "pet_provisional_%s.glb" % species_id)
        export_glb(path)
        print("Wrote", path)
        if preview_dir is not None:
            render_previews(
                os.path.abspath(preview_dir),
                prefix=species_id,
                tint_color=FOX_TINT if species_id == "fox" else WOLF_TINT,
            )


main()
