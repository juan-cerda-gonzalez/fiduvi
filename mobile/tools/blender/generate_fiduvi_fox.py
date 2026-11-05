"""
Generates the PROFESSIONAL FIDUVI fox (change `professional-fox-model`, PET-004) from the reference sheet
docs/reference/pet-004/fiduvi_fox_reference_sheet.png and the art target in docs/pet-visual-design.md.

The sheet is only a modeling reference: no pixel of it is used as a texture or projected on the model.
The model follows the asset contract (version 2) in docs/pet-model-production-spec.md: contract node
names, one material per region, `eyeSize_large` / `earSize_large` / `blink` morph targets at 0, the
shared 22-bone `Bone_` rig bound in an A-pose, the single-keyframe `Pose_Display` clip with the relaxed
pose shown in the app, `Slot_*` empties and one embedded 512x512 neutral fur texture on `mat_body`.

Usage (from mobile/), Blender 5.2.2:
  BLENDER="C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe"
  Mockup renders only (assets untouched):
    "$BLENDER" --background --python tools/blender/generate_fiduvi_fox.py -- --design-mockup <dir>
  Export the GLB and the .blend source:
    "$BLENDER" --background --python tools/blender/generate_fiduvi_fox.py -- --export assets/models/pets/fox
  Export and render the evidence set (display pose views, bind pose, deformation, blink, comparisons):
    ... -- --export assets/models/pets/fox --preview <dir> --compare-provisional assets/models/pets/provisional/pet_provisional_fox.glb

Coordinates: glTF space (Y up, +Z forward, meters), converted with `to_blender`. The fox is 1.0 m tall to
the ear tips with the feet at y = 0. Random choices use fixed seeds, so runs produce the same structure.
"""

import math
import os
import random
import sys

import bmesh
import bpy
import numpy
from mathutils import Euler, Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from pet_mesh_lib import (  # noqa: E402  (the path is set above: Blender does not add the script folder)
    add_shape,
    add_shape_key,
    add_slots,
    add_sweep,
    build_seamless_skin,
    default_skin_config,
    ensure_directory,
    export_glb,
    mirrored_bones,
    render_view,
    reset_scene,
    setup_preview_scene,
    sweep_part_names,
    tint_body_for_preview,
    to_blender,
    to_gltf,
)

REPOSITORY_ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))
REFERENCE_SHEET = os.path.join(REPOSITORY_ROOT, "docs", "reference", "pet-004", "fiduvi_fox_reference_sheet.png")

FUR_TEXTURE_SIZE = 512
FUR_SEED = 4004
BODY_PREVIEW_COLOR = "#F36B2B"  # fox default body color (FIDUVI orange); the app tints mat_body at runtime
EYE_DEFAULT_COLOR = "#19A595"  # fox default eye color (FIDUVI teal)

# Region materials and their authored sRGB colors (docs/pet-visual-design.md, "Professional fox").
REGION_COLORS = {
    "mat_body": "#FFFFFF",  # neutral: the fur texture is multiplied by `bodyColor` in the app
    "mat_eye": "#FFFFFF",  # neutral: tinted by `eyeColor` in the app
    "mat_chest": "#F7E7D9",
    "mat_muzzle": "#F7E7D9",
    "mat_tail_tip": "#F7E7D9",
    "mat_paws": "#4A2E24",
    "mat_ear_tip": "#4A2E24",
    "mat_inner_ear": "#F2C9B8",
    "mat_nose": "#1E1412",
    "mat_mouth": "#5A1E1E",
    "mat_tongue": "#E9817F",
    "mat_eye_shine": "#FFFFFF",
}
ROUGHNESS = {"mat_eye": 0.25, "mat_nose": 0.35, "mat_eye_shine": 0.2, "mat_mouth": 0.6, "mat_tongue": 0.45}


def srgb_hex_to_linear(hex_color):
    """'#RRGGBB' (sRGB) -> linear RGBA, the space of Blender base colors and glTF color factors."""
    channels = [int(hex_color[index:index + 2], 16) / 255.0 for index in (1, 3, 5)]
    linear = [value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4 for value in channels]
    return (*linear, 1.0)


# ---------------------------------------------------------------------------------------------------
# Fur texture and materials
# ---------------------------------------------------------------------------------------------------

def create_fur_image():
    """Near-white fur strokes on a soft base: tinting keeps the hue and the strokes add a fur grain."""
    size = FUR_TEXTURE_SIZE
    rng = numpy.random.default_rng(FUR_SEED)
    # Soft low-frequency variation (clumps), tiled so the texture repeats without seams.
    coarse = rng.uniform(0.0, 1.0, (16, 16))
    coarse = numpy.kron(coarse, numpy.ones((size // 16, size // 16)))
    for _ in range(3):
        coarse = (coarse + numpy.roll(coarse, 8, 0) + numpy.roll(coarse, 8, 1) + numpy.roll(coarse, -8, 0)
                  + numpy.roll(coarse, -8, 1)) / 5.0
    value = 0.9 + (coarse - 0.5) * 0.06
    # Short strokes, mostly vertical with some spread: darker roots and lighter tips.
    stroke_count = 9000
    starts = rng.uniform(0, size, (stroke_count, 2))
    angles = rng.normal(math.pi / 2, 0.35, stroke_count)
    lengths = rng.uniform(5, 13, stroke_count)
    shades = rng.uniform(-0.12, 0.08, stroke_count)
    for (x0, y0), angle, length, shade in zip(starts, angles, lengths, shades):
        steps = int(length)
        for step in range(steps):
            fraction = step / max(1, steps - 1)
            x = int(x0 + math.cos(angle) * step) % size
            y = int(y0 + math.sin(angle) * step) % size
            value[y, x] = value[y, x] * 0.4 + (0.9 + shade * (1.0 - fraction) + 0.06 * fraction) * 0.6
    value = numpy.clip(value, 0.72, 1.0)
    rgba = numpy.ones((size, size, 4), dtype=numpy.float32)
    rgba[:, :, 0] = value
    rgba[:, :, 1] = value
    rgba[:, :, 2] = value
    image = bpy.data.images.new("fox_fur", size, size, alpha=False)
    image.colorspace_settings.name = "sRGB"
    image.pixels.foreach_set(rgba.ravel())
    image.file_format = "PNG"
    image.pack()
    return image


def create_materials(fur_image):
    materials = {}
    for name, hex_color in REGION_COLORS.items():
        material = bpy.data.materials.new(name)
        material.use_nodes = True
        bsdf = material.node_tree.nodes["Principled BSDF"]
        bsdf.inputs["Base Color"].default_value = srgb_hex_to_linear(hex_color)
        bsdf.inputs["Metallic"].default_value = 0.0
        bsdf.inputs["Roughness"].default_value = ROUGHNESS.get(name, 0.85)
        if name == "mat_body":
            texture = material.node_tree.nodes.new("ShaderNodeTexImage")
            texture.image = fur_image
            material.node_tree.links.new(texture.outputs["Color"], bsdf.inputs["Base Color"])
        materials[name] = material
    return materials


# ---------------------------------------------------------------------------------------------------
# Proportions (glTF meters; see design D2: head 26-29% of the height, ears rise >= 55% of the head)
# ---------------------------------------------------------------------------------------------------

SKULL_CENTER = (0.0, 0.715, 0.0)
SKULL_RADII = (0.168, 0.125, 0.14)
EYE_CENTER = (0.077, 0.703, 0.112)  # left side x is mirrored
EYE_RADII = (0.043, 0.051, 0.022)
EYE_YAW = 16  # degrees, the eyes follow the curve of the face
EAR_CENTER = (0.112, 0.894, -0.014)
EAR_RADII = (0.1, 0.122, 0.03)
EAR_TILT = (-7, 0, 19)  # back, -, outward (mirrored)
SHOULDER = (0.118, 0.50, 0.0)
WRIST = (0.245, 0.375, 0.01)  # A-pose: 45 degrees below horizontal
# Tapered limbs (radius at the start, the joint and the end of each path).
LIMB_SWEEP_COUNT = 20
# The smoothing passes thin the limbs by about 3 mm, so these are larger than the final radii.
ARM_RADII = (0.054, 0.043, 0.038)  # inside the shoulder, elbow, wrist
LEG_RADII = (0.075, 0.054, 0.047)  # inside the hip, knee, ankle
ARM_STOCKING_START = 0.7  # the dark zone starts at 70% of the shoulder-wrist path (mid-forearm)
LEG_STOCKING_START = 0.62  # and at 62% of the hip-ankle path (mid-shin)

FOX_BONES = mirrored_bones([
    ("Bone_Hips", None, (0, 0.30, 0), (0, 0.38, 0)),
    ("Bone_Spine", "Bone_Hips", (0, 0.38, 0), (0, 0.455, 0)),
    ("Bone_Chest", "Bone_Spine", (0, 0.455, 0), (0, 0.53, 0)),
    ("Bone_Neck", "Bone_Chest", (0, 0.53, 0.005), (0, 0.615, 0.01)),
    ("Bone_Head", "Bone_Neck", (0, 0.615, 0.01), (0, 0.90, 0.01)),
    ("Bone_Tail_1", "Bone_Hips", (0, 0.27, -0.1), (0.03, 0.33, -0.21)),
    ("Bone_Tail_2", "Bone_Tail_1", (0.03, 0.33, -0.21), (0.09, 0.42, -0.27)),
    ("Bone_Tail_3", "Bone_Tail_2", (0.09, 0.42, -0.27), (0.17, 0.6, -0.26)),
    ("Bone_Shoulder_S", "Bone_Chest", (-0.04, 0.50, 0.0), (-0.11, 0.50, 0.0)),
    ("Bone_UpperArm_S", "Bone_Shoulder_S", (-0.118, 0.50, 0.0), (-0.183, 0.435, 0.005)),
    ("Bone_LowerArm_S", "Bone_UpperArm_S", (-0.183, 0.435, 0.005), (-0.245, 0.375, 0.01)),
    ("Bone_Hand_S", "Bone_LowerArm_S", (-0.245, 0.375, 0.01), (-0.275, 0.345, 0.015)),
    ("Bone_UpperLeg_S", "Bone_Hips", (-0.075, 0.29, 0.0), (-0.075, 0.15, 0.0)),
    ("Bone_LowerLeg_S", "Bone_UpperLeg_S", (-0.075, 0.15, 0.0), (-0.075, 0.055, 0.0)),
    ("Bone_Foot_S", "Bone_LowerLeg_S", (-0.075, 0.055, 0.0), (-0.075, 0.02, 0.09)),
])

FOX_CHAINS = {
    "body": ("y", [0.30, 0.405, 0.51]),
    "arm": ("y", [0.47, 0.41, 0.36]),
    "leg": ("y", [0.22, 0.11, 0.035]),
    "tail": ("y", [0.29, 0.38, 0.52]),
}

CHEEK_TUFTS = ("CheekTuftA", "CheekTuftB", "CheekTuftC")
HEAD_TUFTS = ("HeadTuftA", "HeadTuftB", "HeadTuftC")
CHEST_TUFTS = ("ChestTuftA", "ChestTuftB", "ChestTuftC", "ChestTuftD", "ChestTuftE")
TAIL_PARTS = ("Tail", "TailMidA", "TailMidB", "TailTuftA")
TAIL_TIP_PARTS = ("TailTip", "TailTipPoint")


def soft_region_weight(point):
    """Weight of the stronger smoothing: limbs, torso and tail get it, the head and ears keep their details."""
    x, y, z = point
    below_neck = min(1.0, max(0.0, (0.6 - y) / 0.06))
    behind_head = min(1.0, max(0.0, (-0.14 - z) / 0.02))
    return max(below_neck, behind_head)


def fox_skin_config():
    """Skin parts of the professional fox and the contract node each one ends up in."""
    config = default_skin_config()
    node_of_base = {
        "Body": "Body", "Chest": "Body", "Neck": "Neck", "NeckFront": "Neck",
        "Head": "Head", "Muzzle": "Head", "FaceMask": "Head", "Brow": "Head",
        "Ear": "Ear", "EarInner": "Ear", "EarTip": "Ear", "EarFluff": "Ear",
        "PawArm": "Arm", "PawLeg": "Leg",
    }
    for name in sweep_part_names("ArmSeg", LIMB_SWEEP_COUNT):
        node_of_base[name] = "Arm"
    for name in sweep_part_names("LegSeg", LIMB_SWEEP_COUNT):
        node_of_base[name] = "Leg"
    for name in CHEEK_TUFTS + HEAD_TUFTS:
        node_of_base[name] = "Head"
    for name in CHEST_TUFTS:
        node_of_base[name] = "Body"
    for name in TAIL_PARTS + TAIL_TIP_PARTS:
        node_of_base[name] = "Tail"
    config.update({
        "skin_base_names": tuple(node_of_base.keys()),
        "node_of_base": node_of_base,
        "head_bound_parts": ("Head", "Nose", "Eye", "Pupil", "EyeShine", "EyeShineSmall", "Lash", "Eyelid",
                             "Mouth", "MouthLine", "Tongue", "Ear"),
        "voxel_size": 0.0065,
        "target_triangles": 19000,
        "smooth_iterations": 5,
        "smooth_lambda": 0.55,
        "soft_region": soft_region_weight,
        "soft_iterations": 20,
        "soft_lambda": 0.6,
        "post_smooth_factor": 0.5,
        "post_smooth_iterations": 20,
        "label_smoothing_passes": 8,
        "zone_border_relax_passes": 12,
        "uv_scale": 2.6,
    })
    return config


# ---------------------------------------------------------------------------------------------------
# Face overlays: lash line, eyelids (blink), mouth lines
# ---------------------------------------------------------------------------------------------------

def side_x(side, x):
    """x of a left-side value on the given side. The fox faces +Z, so its left (L) is at +x, matching the
    `_L` bones produced by `mirrored_bones`."""
    return x if side == "L" else -x


def side_sign(side):
    return 1 if side == "L" else -1


def eye_frame(side):
    """Matrix from eye-local coordinates (x right, y up, z out of the eye) to glTF space."""
    center = Vector((side_x(side, EYE_CENTER[0]), EYE_CENTER[1], EYE_CENTER[2]))
    rotation = Euler((0.0, math.radians(EYE_YAW * side_sign(side)), 0.0), "XYZ").to_matrix().to_4x4()
    return Matrix.Translation(center) @ rotation


def mesh_object(name, material, parent, vertices, faces):
    """Mesh from glTF-space vertices; smooth shaded.

    It gets a front-projected UV map: without UVs the glTF exporter writes a second, untextured copy of
    a textured material (for example `mat_body` on the eyelids), which breaks the unique material names.
    """
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([to_blender(*vertex) for vertex in vertices], [], faces)
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for loop in mesh.loops:
        x, y, _z = vertices[loop.vertex_index]
        uv_layer.data[loop.index].uv = (x * 2.6, y * 2.6)
    mesh.update()
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    mesh.materials.append(material)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


def tube_along(points, radii, ring=8):
    """Vertices and quads of a tube through `points` (glTF) with a radius per point; ends are closed."""
    vertices, faces = [], []
    for index, point in enumerate(points):
        previous = Vector(points[max(0, index - 1)])
        following = Vector(points[min(len(points) - 1, index + 1)])
        tangent = (following - previous).normalized()
        helper = Vector((0, 0, 1)) if abs(tangent.z) < 0.9 else Vector((0, 1, 0))
        normal = tangent.cross(helper).normalized()
        binormal = tangent.cross(normal).normalized()
        for step in range(ring):
            angle = 2 * math.pi * step / ring
            offset = (normal * math.cos(angle) + binormal * math.sin(angle)) * radii[index]
            vertices.append(tuple(Vector(point) + offset))
    for index in range(len(points) - 1):
        for step in range(ring):
            a = index * ring + step
            b = index * ring + (step + 1) % ring
            faces.append((a, b, b + ring, a + ring))
    vertices.append(tuple(points[0]))
    vertices.append(tuple(points[-1]))
    first, last = len(vertices) - 2, len(vertices) - 1
    for step in range(ring):
        faces.append((first, (step + 1) % ring, step))
        base = (len(points) - 1) * ring
        faces.append((last, base + step, base + (step + 1) % ring))
    return vertices, faces


def lash_points(side, closed=0.0):
    """Upper eye outline (eye-local ellipse) from the inner to the outer corner, with an outer flick."""
    frame = eye_frame(side)
    rx, ry, rz = EYE_RADII[0] * 1.06, EYE_RADII[1] * 1.04, EYE_RADII[2]
    outer = side_sign(side)  # the outer corner points away from the face center
    points, radii = [], []
    count = 13
    for index in range(count):
        t = math.radians(15 + 150 * index / (count - 1))
        x = rx * math.cos(t) * -outer
        y = ry * math.sin(t)
        if closed > 0.0:
            y = y * (1.0 - closed) + (-ry * 0.95) * closed * (math.sin(t) ** 0.5)
        z = rz * 0.7
        points.append(tuple(frame @ Vector((x, y, z))))
        radii.append(0.0045 * (0.45 + 0.55 * math.sin(t)) + 0.0025 * (index / (count - 1)))
    # Small flick at the outer corner (towards the sheet's lash line).
    corner = Vector(points[-1])
    flick = frame @ Vector((rx * 1.25 * outer, ry * 0.35 - (ry * 1.2 * closed), rz * 0.5))
    points.append(tuple(corner.lerp(flick, 0.6)))
    radii.append(0.0035)
    points.append(tuple(flick))
    radii.append(0.0012)
    return points, radii


def add_lash(side, materials, parent, eye_morph):
    points, radii = lash_points(side)
    vertices, faces = tube_along(points, radii)
    obj = mesh_object("Lash_" + side, materials["mat_nose"], parent, vertices, faces)
    closed_points, closed_radii = lash_points(side, closed=1.0)
    closed_vertices, _ = tube_along(closed_points, closed_radii)
    obj.shape_key_add(name="Basis")
    blink = obj.shape_key_add(name="blink")
    blink.value = 0.0
    for index, vertex in enumerate(closed_vertices):
        blink.data[index].co = to_blender(*vertex)
    add_shape_key(obj, obj.data, eye_morph["name"], eye_morph["factor"], tuple(eye_frame(side).translation))
    return obj


def add_eyelid(side, materials, parent, eye_morph):
    """Upper lid cap over the eye. At rest it is folded into the lash line; `blink` lowers it over the eye."""
    frame = eye_frame(side)
    # The lid must pass in front of the pupils and catchlights (up to ~1.2x the eye depth) when closed.
    rx, ry, rz = EYE_RADII[0] * 1.08, EYE_RADII[1] * 1.06, EYE_RADII[2] * 1.38
    columns, rows = 16, 8
    open_vertices, closed_vertices, faces = [], [], []
    for row in range(rows + 1):
        latitude = math.pi / 2 * (1 - row / rows) - math.pi / 2 * 0.95 * (row / rows)  # top -> bottom
        for column in range(columns + 1):
            longitude = math.pi * column / columns  # inner -> outer corner, front half
            x = rx * math.cos(longitude) * math.cos(latitude)
            y = ry * math.sin(latitude)
            z = rz * math.sin(longitude) * math.cos(latitude) * 0.9 + rz * 0.05
            closed_vertices.append(tuple(frame @ Vector((x, y, z))))
            top_y = ry * math.sqrt(max(0.0, 1.0 - (x / rx) ** 2))
            open_vertices.append(tuple(frame @ Vector((x * 0.98, top_y, rz * 0.55))))
    for row in range(rows):
        for column in range(columns):
            a = row * (columns + 1) + column
            faces.append((a, a + 1, a + columns + 2, a + columns + 1))
    obj = mesh_object("Eyelid_" + side, materials["mat_body"], parent, open_vertices, faces)
    obj.shape_key_add(name="Basis")
    blink = obj.shape_key_add(name="blink")
    blink.value = 0.0
    for index, vertex in enumerate(closed_vertices):
        blink.data[index].co = to_blender(*vertex)
    add_shape_key(obj, obj.data, eye_morph["name"], eye_morph["factor"], tuple(frame.translation))
    return obj


def add_mouth_lines(materials, parent):
    """Dark lines from the nose to the corners of the open smile."""
    for side in ("L", "R"):
        points = []
        for index in range(7):
            t = index / 6
            x = side_x(side, 0.004 + 0.034 * t)
            y = 0.658 - 0.03 * math.sin(t * math.pi * 0.62) - 0.004 * t
            z = 0.168 - 0.014 * t * t
            points.append((x, y, z))
        radii = [0.0028 * (1.0 - 0.45 * index / 6) for index in range(7)]
        vertices, faces = tube_along(points, radii, ring=6)
        mesh_object("MouthLine_" + side, materials["mat_nose"], parent, vertices, faces)


# ---------------------------------------------------------------------------------------------------
# Body
# ---------------------------------------------------------------------------------------------------

def build_professional_fox(materials, rig=True):
    """Builds the fox under a `Pet` root; returns (root, armature or None)."""
    root = bpy.data.objects.new("Pet", None)
    bpy.context.scene.collection.objects.link(root)
    eye_morph = {"name": "eyeSize_large", "factor": 0.32}
    ear_morph = {"name": "earSize_large", "factor": 0.32}
    rng = random.Random(404)

    # Head: round skull, cream face mask and short muzzle, cheek fluff, forehead tufts.
    add_shape("Head", materials["mat_body"], SKULL_RADII, SKULL_CENTER, root, segments=(40, 28))
    add_shape("FaceMask", materials["mat_muzzle"], (0.142, 0.064, 0.1), (0, 0.641, 0.062), root, segments=(28, 18))
    add_shape("Muzzle", materials["mat_muzzle"], (0.072, 0.052, 0.062), (0, 0.648, 0.108), root,
              taper=0.25, taper_axis="z", segments=(26, 18))
    add_shape("Brow", materials["mat_body"], (0.125, 0.05, 0.06), (0, 0.775, 0.085), root, segments=(24, 14))
    for index, name in enumerate(HEAD_TUFTS):
        x = (index - 1) * 0.03
        add_shape(name, materials["mat_body"], (0.036, 0.066, 0.028), (x * 1.1, 0.796, 0.098 - abs(x) * 0.4),
                  root, (-30, 0, -(index - 1) * 26), taper=0.9, segments=(14, 10))
    for side in ("L", "R"):
        sign = side_sign(side)
        for index, name in enumerate(CHEEK_TUFTS):
            # Soft fluff fanning outward and down from the cheeks (the sheet's wide cream cheeks).
            y = 0.664 - index * 0.022
            add_shape(name + "_" + side, materials["mat_muzzle"], (0.05, 0.058 - index * 0.006, 0.045),
                      (side_x(side, 0.142 + index * 0.004), y, 0.045 - index * 0.014), root,
                      (0, 0, -(96 + index * 14) * sign), taper=0.62, segments=(18, 12))

        # Eyes: big teal iris, large pupil, two catchlights, lash line and eyelid.
        center = (side_x(side, EYE_CENTER[0]), EYE_CENTER[1], EYE_CENTER[2])
        yaw = (0, EYE_YAW * sign, 0)
        add_shape("Eye_" + side, materials["mat_eye"], EYE_RADII, center, root, yaw, morph=eye_morph,
                  segments=(24, 16))
        frame = eye_frame(side)

        def on_eye(x, y, z):
            return tuple(frame @ Vector((x, y, z)))

        add_shape("Pupil_" + side, materials["mat_nose"], (0.026, 0.034, 0.01),
                  on_eye(side_x(side, -0.004), -0.004, EYE_RADII[2] * 0.62), root, yaw, morph=eye_morph,
                  morph_center=center, segments=(18, 12))
        add_shape("EyeShine_" + side, materials["mat_eye_shine"], (0.0125, 0.015, 0.005),
                  on_eye(-0.012, 0.018, EYE_RADII[2] * 0.84), root, yaw, morph=eye_morph,
                  morph_center=center, segments=(12, 8))
        add_shape("EyeShineSmall_" + side, materials["mat_eye_shine"], (0.006, 0.007, 0.004),
                  on_eye(0.014, -0.02, EYE_RADII[2] * 0.78), root, yaw, morph=eye_morph,
                  morph_center=center, segments=(10, 6))
        add_lash(side, materials, root, eye_morph)
        add_eyelid(side, materials, root, eye_morph)

        # Ears: big, upright and slightly outward; dark backs and tips, pink inner ear, cream fluff.
        ear_center = (side_x(side, EAR_CENTER[0]), EAR_CENTER[1], EAR_CENTER[2])
        tilt = (EAR_TILT[0], 0, -EAR_TILT[2] * sign)
        add_shape("Ear_" + side, materials["mat_body"], EAR_RADII, ear_center, root, tilt, taper=0.82,
                  segments=(26, 18))
        add_shape("EarTip_" + side, materials["mat_ear_tip"], (0.092, 0.08, 0.032),
                  (side_x(side, EAR_CENTER[0] + 0.014), EAR_CENTER[1] + 0.05, EAR_CENTER[2] - 0.01), root,
                  tilt, taper=0.82, segments=(22, 14))
        add_shape("EarInner_" + side, materials["mat_inner_ear"], (0.066, 0.094, 0.018),
                  (side_x(side, EAR_CENTER[0] + 0.004), EAR_CENTER[1] - 0.01, EAR_CENTER[2] + 0.019), root,
                  tilt, taper=0.8, segments=(20, 14))
        add_shape("EarFluff_" + side, materials["mat_muzzle"], (0.02, 0.034, 0.015),
                  (side_x(side, EAR_CENTER[0] - 0.022), EAR_CENTER[1] - 0.072, EAR_CENTER[2] + 0.026), root,
                  (EAR_TILT[0], 0, -(EAR_TILT[2] - 20) * sign), taper=0.75, segments=(14, 10))

        # Arms in the A-pose: one tapered limb from inside the shoulder to the wrist (user feedback: no
        # visible round segments), dark from mid-forearm down, and a rounded paw.
        shoulder = Vector((side_x(side, SHOULDER[0]), SHOULDER[1], SHOULDER[2]))
        wrist = Vector((side_x(side, WRIST[0]), WRIST[1], WRIST[2]))
        elbow = shoulder.lerp(wrist, 0.52) + Vector((0, 0, -0.006))
        arm_path = [tuple(shoulder + Vector((side_x(side, -0.022), 0.006, 0.0))), tuple(elbow), tuple(wrist)]
        add_sweep("ArmSeg", side, arm_path, ARM_RADII,
                  lambda t: materials["mat_paws"] if t >= ARM_STOCKING_START else materials["mat_body"],
                  root, count=LIMB_SWEEP_COUNT)
        add_shape("PawArm_" + side, materials["mat_paws"], (0.039, 0.046, 0.042),
                  tuple(wrist + Vector((side_x(side, 0.017), -0.018, 0.005))), root, (0, 0, 45 * sign),
                  segments=(18, 12))

        # Legs: plump thigh blending into the torso, tapering to a slim dark lower leg, big round paw.
        leg_path = [(side_x(side, 0.07), 0.31, 0.0), (side_x(side, 0.073), 0.155, 0.012),
                    (side_x(side, 0.075), 0.055, 0.004)]
        add_sweep("LegSeg", side, leg_path, LEG_RADII,
                  lambda t: materials["mat_paws"] if t >= LEG_STOCKING_START else materials["mat_body"],
                  root, count=LIMB_SWEEP_COUNT)
        add_shape("PawLeg_" + side, materials["mat_paws"], (0.056, 0.036, 0.08),
                  (side_x(side, 0.075), 0.032, 0.03), root, segments=(20, 12))

    # Neck: short and slimmer than the head, with the cream fur running from the chin down to the chest.
    add_shape("Neck", materials["mat_body"], (0.056, 0.065, 0.054), (0, 0.565, 0.0), root, segments=(20, 14))
    add_shape("NeckFront", materials["mat_chest"], (0.06, 0.072, 0.032), (0, 0.54, 0.036), root, taper=0.55,
              segments=(18, 14))
    # Torso: small pear shape, cream chest and belly, fluffy chest ruff.
    add_shape("Body", materials["mat_body"], (0.118, 0.138, 0.108), (0, 0.403, -0.005), root, taper=0.28,
              segments=(32, 22))
    add_shape("Chest", materials["mat_chest"], (0.07, 0.11, 0.062), (0, 0.415, 0.06), root, taper=0.15,
              segments=(24, 18))
    for index, name in enumerate(CHEST_TUFTS):
        x = (index - 2) * 0.02
        add_shape(name, materials["mat_chest"], (0.028, 0.045, 0.022),
                  (x, 0.495 - abs(index - 2) * 0.02, 0.086 - abs(index - 2) * 0.012), root,
                  (20, 0, 180 + (index - 2) * 14), taper=0.85, segments=(14, 10))

    # Tail: very big and fluffy, curving up behind, with a long cream tip and side tufts.
    # Each volume overlaps the next by more than half its radius, so the remeshed tail stays one piece.
    tail_chain = [
        ("Tail", "mat_body", (0.068, 0.072, 0.09), (0.0, 0.272, -0.122), (-30, 0, 0), 0.0),
        ("TailMidA", "mat_body", (0.1, 0.104, 0.104), (0.035, 0.33, -0.2), (-25, 0, -18), 0.0),
        ("TailMidB", "mat_body", (0.124, 0.126, 0.118), (0.085, 0.4, -0.25), (-15, 0, -28), 0.0),
        ("TailTuftA", "mat_body", (0.122, 0.124, 0.115), (0.132, 0.468, -0.262), (-8, 0, -34), 0.0),
        ("TailTip", "mat_tail_tip", (0.104, 0.112, 0.1), (0.172, 0.54, -0.258), (0, 0, -36), 0.35),
        ("TailTipPoint", "mat_tail_tip", (0.058, 0.072, 0.055), (0.205, 0.612, -0.25), (0, 0, -40), 0.8),
    ]
    for name, material, radii, center, rotation, taper in tail_chain:
        add_shape(name, materials[material], radii, center, root, rotation, taper=taper, segments=(26, 18))

    # Face overlays: nose, open smile, tongue, mouth lines.
    add_shape("Nose", materials["mat_nose"], (0.024, 0.017, 0.017), (0, 0.672, 0.168), root, taper=-0.2,
              segments=(18, 12))
    add_shape("Mouth", materials["mat_mouth"], (0.034, 0.02, 0.022), (0, 0.628, 0.148), root, (12, 0, 0),
              segments=(18, 12))
    add_shape("Tongue", materials["mat_tongue"], (0.022, 0.01, 0.016), (0, 0.621, 0.16), root, (18, 0, 0),
              segments=(14, 10))
    add_mouth_lines(materials, root)

    add_slots(root, {"Slot_Head": (0, 0.86, 0.0), "Slot_Neck": (0, 0.555, 0.06), "Slot_Back": (0, 0.43, -0.12)})
    armature = build_seamless_skin(root, materials, FOX_BONES, FOX_CHAINS, rig, ear_morph, fox_skin_config())
    ground_model(root)
    return root, armature


def ground_model(root):
    """Moves the meshes so the lowest vertex is at y = 0 (smoothing lifts the paw soles slightly)."""
    lowest = min(
        (obj.matrix_world @ vertex.co).z
        for obj in root.children if obj.type == "MESH"
        for vertex in obj.data.vertices
    )
    if abs(lowest) < 1e-5:
        return
    for obj in root.children:
        if obj.type != "MESH":
            continue
        for vertex in obj.data.vertices:
            vertex.co.z -= lowest
        if obj.data.shape_keys is not None:
            for block in obj.data.shape_keys.key_blocks:
                for point in block.data:
                    point.co.z -= lowest


# ---------------------------------------------------------------------------------------------------
# Poses
# ---------------------------------------------------------------------------------------------------

DISPLAY_POSE_DIRECTIONS = {
    # Bone -> target direction (glTF, left side; the right side is mirrored). Arms relaxed along the body
    # with the paws slightly forward, a light knee bend, the tail curving to one side.
    "Bone_UpperArm_L": (0.2, -1.0, 0.12),
    "Bone_LowerArm_L": (0.08, -1.0, 0.45),
    "Bone_Hand_L": (0.05, -1.0, 0.55),
}
DISPLAY_POSE_ROTATIONS = {
    # Bone -> (glTF axis, degrees) applied on top of the rest pose.
    "Bone_Chest": ((1, 0, 0), -3),
    "Bone_Neck": ((1, 0, 0), 3),
    "Bone_Head": ((0, 0, 1), -6),
    "Bone_Hips": ((0, 0, 1), 2),
    "Bone_Tail_2": ((0, 1, 0), 14),
    "Bone_Tail_3": ((0, 1, 0), 18),
}

DEFORMATION_POSE_ROTATIONS = {
    # Exercise-like test pose: arm raised, knee bent, tail bent, head turned (preview only).
    "Bone_UpperArm_L": ((0, 0, 1), 95),
    "Bone_UpperLeg_R": ((1, 0, 0), -55),
    "Bone_LowerLeg_R": ((1, 0, 0), 75),
    "Bone_Tail_2": ((1, 0, 0), -25),
    "Bone_Head": ((0, 1, 0), 18),
}


def gltf_vector_to_blender(vector):
    return Vector(to_blender(*vector))


def rotate_pose_bone(armature, name, axis_gltf, degrees):
    """Rotates a pose bone around its head by a world (glTF) axis, on top of its current pose."""
    pose_bone = armature.pose.bones[name]
    head = pose_bone.head.copy()
    rotation = Matrix.Rotation(math.radians(degrees), 4, gltf_vector_to_blender(axis_gltf).normalized())
    pose_bone.matrix = Matrix.Translation(head) @ rotation @ Matrix.Translation(-head) @ pose_bone.matrix
    bpy.context.view_layer.update()


def aim_pose_bone(armature, name, direction_gltf):
    """Rotates a pose bone around its head so it points along `direction_gltf`."""
    pose_bone = armature.pose.bones[name]
    current = (pose_bone.tail - pose_bone.head).normalized()
    target = gltf_vector_to_blender(direction_gltf).normalized()
    rotation = current.rotation_difference(target).to_matrix().to_4x4()
    head = pose_bone.head.copy()
    pose_bone.matrix = Matrix.Translation(head) @ rotation @ Matrix.Translation(-head) @ pose_bone.matrix
    bpy.context.view_layer.update()


def mirrored_name(name):
    return name[:-2] + "_R" if name.endswith("_L") else name


def mirrored_direction(direction):
    return (-direction[0], direction[1], direction[2])


def reset_pose(armature):
    for pose_bone in armature.pose.bones:
        pose_bone.matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.update()


def apply_display_pose(armature):
    reset_pose(armature)
    for name, (axis, degrees) in DISPLAY_POSE_ROTATIONS.items():
        rotate_pose_bone(armature, name, axis, degrees)
    for name in ("Bone_UpperArm_L", "Bone_LowerArm_L", "Bone_Hand_L"):
        aim_pose_bone(armature, name, DISPLAY_POSE_DIRECTIONS[name])
        aim_pose_bone(armature, mirrored_name(name), mirrored_direction(DISPLAY_POSE_DIRECTIONS[name]))


def apply_deformation_pose(armature):
    reset_pose(armature)
    for name, (axis, degrees) in DEFORMATION_POSE_ROTATIONS.items():
        rotate_pose_bone(armature, name, axis, degrees)


def bake_display_pose_action(armature):
    """Stores the display pose as a single-keyframe action named Pose_Display (exported as a glTF clip)."""
    apply_display_pose(armature)
    armature.animation_data_create()
    action = bpy.data.actions.new("Pose_Display")
    armature.animation_data.action = action
    for pose_bone in armature.pose.bones:
        pose_bone.rotation_mode = "QUATERNION"
        pose_bone.keyframe_insert("location", frame=1)
        pose_bone.keyframe_insert("rotation_quaternion", frame=1)
        pose_bone.keyframe_insert("scale", frame=1)
    bpy.context.scene.frame_start = 1
    bpy.context.scene.frame_end = 1
    return action


def set_blink(value):
    for obj in bpy.data.objects:
        if obj.type == "MESH" and obj.data.shape_keys is not None and "blink" in obj.data.shape_keys.key_blocks:
            obj.data.shape_keys.key_blocks["blink"].value = value


# ---------------------------------------------------------------------------------------------------
# Renders and comparison sheets
# ---------------------------------------------------------------------------------------------------

def prepare_render_scene():
    scene = bpy.context.scene
    tint_body_for_preview(srgb_hex_to_linear(BODY_PREVIEW_COLOR))
    eye = bpy.data.materials["mat_eye"].node_tree.nodes["Principled BSDF"]
    eye.inputs["Base Color"].default_value = srgb_hex_to_linear(EYE_DEFAULT_COLOR)
    camera = setup_preview_scene(resolution=(720, 860), samples=48, background=(0.94, 0.93, 0.91, 1.0), lens=60)
    scene.view_settings.view_transform = "Standard"  # same transfer as the app (sRGB), no filmic desaturation
    fill_data = bpy.data.lights.new("fill", "AREA")
    fill_data.energy = 60.0
    fill_data.size = 2.0
    fill = bpy.data.objects.new("fill", fill_data)
    fill.location = (-2.0, -2.5, 1.6)
    fill.rotation_euler = (math.radians(60), 0, math.radians(-40))
    scene.collection.objects.link(fill)
    return camera


def render_turnaround(camera, directory, prefix, views):
    paths = {}
    for label, angle in views:
        path = os.path.join(directory, "%s_%s.png" % (prefix, label))
        render_view(camera, path, angle, distance=2.15, height=0.6, target_height=0.5)
        paths[label] = path
    return paths


def render_face(camera, directory, name):
    path = os.path.join(directory, name)
    camera.data.lens = 120
    render_view(camera, path, 0, distance=1.75, height=0.76, target_height=0.74)
    camera.data.lens = 60
    return path


def load_pixels(path):
    image = bpy.data.images.load(path, check_existing=False)
    width, height = image.size
    pixels = numpy.empty(width * height * 4, dtype=numpy.float32)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    return pixels.reshape((height, width, 4))  # rows bottom -> top


def crop_top_left(pixels, left, top, width, height):
    """Crop with image coordinates measured from the top-left corner."""
    rows = pixels.shape[0]
    return pixels[rows - top - height:rows - top, left:left + width]


def resize_nearest(pixels, target_height):
    height, width = pixels.shape[:2]
    target_width = max(1, int(round(width * target_height / height)))
    rows = (numpy.arange(target_height) * height / target_height).astype(int)
    columns = (numpy.arange(target_width) * width / target_width).astype(int)
    return pixels[rows][:, columns]


def save_side_by_side(panels, path, panel_height=560, gap=12):
    """Saves panels (arrays, rows bottom -> top) next to each other on a light background, at most 1024 px wide."""
    resized = [resize_nearest(panel, panel_height) for panel in panels]
    width = sum(panel.shape[1] for panel in resized) + gap * (len(resized) + 1)
    sheet = numpy.ones((panel_height + 2 * gap, width, 4), dtype=numpy.float32)
    sheet[:, :, :3] = 0.97
    x = gap
    for panel in resized:
        sheet[gap:gap + panel_height, x:x + panel.shape[1], :3] = panel[:, :, :3]
        x += panel.shape[1] + gap
    if width > 1024:
        sheet = resize_nearest(sheet, int(sheet.shape[0] * 1024 / width))
    image = bpy.data.images.new(os.path.basename(path), sheet.shape[1], sheet.shape[0], alpha=True)
    image.pixels.foreach_set(sheet.ravel())
    image.filepath_raw = path
    image.file_format = "PNG"
    image.save()
    bpy.data.images.remove(image)
    print("Comparison", path)


# Regions of the reference sheet (1122 x 1402 px), measured from its top-left corner.
REFERENCE_REGIONS = {
    "front": (465, 52, 140, 268),
    "side": (618, 52, 150, 268),
    "back": (782, 52, 150, 268),
    "hero_face": (95, 120, 360, 330),
    "happy": (448, 700, 155, 150),
}


def render_reference_comparisons(directory, renders, face_path):
    if not os.path.exists(REFERENCE_SHEET):
        print("Reference sheet not found, comparisons skipped:", REFERENCE_SHEET)
        return
    sheet = load_pixels(REFERENCE_SHEET)
    reference = {key: crop_top_left(sheet, *region) for key, region in REFERENCE_REGIONS.items()}
    save_side_by_side(
        [reference["front"], load_pixels(renders["front"]), reference["side"], load_pixels(renders["side"])],
        os.path.join(directory, "compare_reference_turnaround.png"))
    save_side_by_side(
        [reference["back"], load_pixels(renders["back"]), load_pixels(renders["three_quarter"])],
        os.path.join(directory, "compare_reference_back.png"))
    save_side_by_side(
        [reference["hero_face"], reference["happy"], load_pixels(face_path)],
        os.path.join(directory, "compare_reference_face.png"))


TURNAROUND = [("front", 0), ("three_quarter", 35), ("side", 90), ("back", 180)]


def render_design_mockup(directory, armature):
    ensure_directory(directory)
    camera = prepare_render_scene()
    if armature is not None:
        apply_display_pose(armature)
    renders = render_turnaround(camera, directory, "fox", TURNAROUND)
    face = render_face(camera, directory, "fox_face.png")
    render_reference_comparisons(directory, renders, face)


def render_evidence(directory, armature):
    """Display-pose views, bind pose, deformation pose and blink, plus the reference comparisons."""
    ensure_directory(directory)
    # The baked Pose_Display action would override every other pose at render time.
    if armature.animation_data is not None:
        armature.animation_data.action = None
    camera = prepare_render_scene()
    apply_display_pose(armature)
    renders = render_turnaround(camera, directory, "fox", TURNAROUND)
    face = render_face(camera, directory, "fox_face.png")
    set_blink(1.0)
    render_face(camera, directory, "fox_blink.png")
    set_blink(0.0)
    reset_pose(armature)
    render_turnaround(camera, directory, "fox_bind", [("front", 0)])
    apply_deformation_pose(armature)
    render_turnaround(camera, directory, "fox_deformation", [("front", 0), ("side", 70)])
    apply_display_pose(armature)
    render_reference_comparisons(directory, renders, face)
    return renders


def render_provisional_comparison(directory, provisional_glb, professional_front):
    """Renders the provisional fox with the same camera and lights and saves the side-by-side sheet."""
    reset_scene()
    bpy.ops.import_scene.gltf(filepath=provisional_glb)
    # The provisional fox is 1.85 m tall; scale it to 1.0 m so both use the same camera.
    root = bpy.data.objects.get("Pet")
    tallest = max((obj.matrix_world @ Vector(corner)).z for obj in bpy.data.objects if obj.type == "MESH"
                  for corner in obj.bound_box)
    root.scale = (1.0 / tallest,) * 3
    bpy.context.view_layer.update()
    camera = prepare_render_scene()
    path = os.path.join(directory, "provisional_front.png")
    render_view(camera, path, 0, distance=2.15, height=0.6, target_height=0.5)
    save_side_by_side([load_pixels(path), load_pixels(professional_front)],
                      os.path.join(directory, "compare_provisional_vs_professional.png"))


# ---------------------------------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------------------------------

def argument(argv, flag):
    return argv[argv.index(flag) + 1] if flag in argv else None


def build_scene():
    reset_scene()
    materials = create_materials(create_fur_image())
    return build_professional_fox(materials, rig=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    mockup_dir = argument(argv, "--design-mockup")
    if mockup_dir is not None:
        _root, armature = build_scene()
        render_design_mockup(os.path.abspath(mockup_dir), armature)
        return

    export_dir = argument(argv, "--export")
    if export_dir is None:
        raise SystemExit("Use --design-mockup <dir> or --export <dir> [--preview <dir>]")
    export_dir = ensure_directory(os.path.abspath(export_dir))
    _root, armature = build_scene()
    bake_display_pose_action(armature)
    reset_pose(armature)  # the bind (rest) pose is exported for the nodes; the clip carries the display pose
    glb_path = os.path.join(export_dir, "pet_fox.glb")
    export_glb(glb_path, animations=True)
    print("Wrote", glb_path)
    blend_dir = ensure_directory(os.path.join(os.path.dirname(os.path.abspath(__file__)), "source"))
    blend_path = os.path.join(blend_dir, "fiduvi_fox.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path, compress=True)
    print("Wrote", blend_path)

    preview_dir = argument(argv, "--preview")
    if preview_dir is not None:
        preview_dir = os.path.abspath(preview_dir)
        renders = render_evidence(preview_dir, armature)
        provisional = argument(argv, "--compare-provisional")
        if provisional is not None:
            render_provisional_comparison(preview_dir, os.path.abspath(provisional), renders["front"])


main()
