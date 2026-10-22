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

Coordinates: this script works in glTF space (Y up, +Z forward) and converts to Blender space
(Z up, -Y forward) in `to_blender`, so the exported file has +Z forward and feet at y = 0.
"""

import math
import os
import random
import re
import sys

import bmesh
import bpy
from mathutils import Euler, Vector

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


def to_blender(x, y, z):
    """glTF space (Y up, +Z forward) -> Blender space (Z up, -Y forward)."""
    return (x, -z, y)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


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


def add_shape_key(obj, mesh, name, factor, center):
    """Scales the vertices around `center` (glTF axes) by `factor`."""
    obj.shape_key_add(name="Basis")
    key = obj.shape_key_add(name=name)
    key.value = 0.0  # the default state is "normal"/"small"; the app sets the influence
    center_blender = to_blender(*center)
    for index, vertex in enumerate(mesh.vertices):
        key.data[index].co = (
            vertex.co.x + (vertex.co.x - center_blender[0]) * factor,
            vertex.co.y + (vertex.co.y - center_blender[1]) * factor,
            vertex.co.z + (vertex.co.z - center_blender[2]) * factor,
        )


def add_shape(name, material, radii, center, parent, rotation_deg=(0, 0, 0), taper=0.0, morph=None,
              segments=(20, 14), taper_axis="y", morph_center=None):
    """Smooth ellipsoid with radii (glTF axes) centered at `center`, rotated about its own center.

    `taper` narrows the shape towards its top (glTF +Y, or +Z with taper_axis="z") so ears, the
    muzzle and the tail tip get a point. `segments` is (around, rings); small parts use fewer.
    The node stays at the origin. Shape keys scale the vertices around the shape center.
    """
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    obj["radii"] = list(radii)
    obj["center"] = list(center)
    obj["rotation"] = list(rotation_deg)
    obj["taper"] = taper
    obj["taper_axis"] = taper_axis

    builder = bmesh.new()
    builder.loops.layers.uv.new("UVMap")  # before the primitive, otherwise no UVs are exported
    bmesh.ops.create_uvsphere(builder, u_segments=segments[0], v_segments=segments[1], radius=1.0, calc_uvs=True)
    rotation = Euler([math.radians(angle) for angle in rotation_deg], "XYZ")
    for vertex in builder.verts:
        along = vertex.co.z if taper_axis == "y" else vertex.co.y
        narrowing = 1.0 - taper * max(0.0, (along + 1.0) / 2.0) ** 1.3
        local = Vector((
            vertex.co.x * radii[0] * narrowing,
            vertex.co.z * radii[1] * (narrowing if taper_axis == "z" else 1.0),
            vertex.co.y * radii[2] * (narrowing if taper_axis == "y" else 1.0),
        ))
        local.rotate(rotation)
        vertex.co = to_blender(local.x + center[0], local.y + center[1], local.z + center[2])
    builder.to_mesh(mesh)
    builder.free()
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    mesh.materials.append(material)

    if morph is not None:
        add_shape_key(obj, mesh, morph["name"], morph["factor"], morph_center or center)
    return obj


def mirrored(side, x):
    return -x if side == "L" else x


def mirrored_bones(spec):
    """Expands bones written once with `_S` ("both sides") into `_L` and `_R` bones."""
    bones = []
    for name, parent, head, tail in spec:
        if name.endswith("_S"):
            base = name[:-2]
            for side in ("L", "R"):
                def mirror(point, side=side):
                    return (mirrored(side, point[0]), point[1], point[2])
                if parent is None:
                    parent_name = None
                elif parent.endswith("_S"):
                    parent_name = parent[:-2] + "_" + side
                else:
                    parent_name = parent
                bones.append((base + "_" + side, parent_name, mirror(head), mirror(tail)))
        else:
            bones.append((name, parent, head, tail))
    return bones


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


def create_armature(root, bones):
    scene = bpy.context.scene
    armature_data = bpy.data.armatures.new("Armature")
    armature = bpy.data.objects.new("Armature", armature_data)
    scene.collection.objects.link(armature)
    armature.parent = root
    bpy.context.view_layer.objects.active = armature
    armature.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    created = {}
    for name, parent, head, tail in bones:
        bone = armature_data.edit_bones.new(name)
        bone.head = to_blender(*head)
        bone.tail = to_blender(*tail)
        if parent is not None:
            bone.parent = created[parent]
        created[name] = bone
    bpy.ops.object.mode_set(mode="OBJECT")
    return armature


def blend_weights(value, bones, centers):
    """Smooth linear blend between neighbouring bones along one axis (at most 2 influences)."""
    direction = 1.0 if centers[-1] > centers[0] else -1.0
    v = value * direction
    c = [center * direction for center in centers]
    if v <= c[0]:
        return {bones[0]: 1.0}
    if v >= c[-1]:
        return {bones[-1]: 1.0}
    for index in range(len(c) - 1):
        if c[index] <= v <= c[index + 1]:
            t = (v - c[index]) / (c[index + 1] - c[index])
            t = t * t * (3.0 - 2.0 * t)
            return {bones[index]: 1.0 - t, bones[index + 1]: t}
    return {bones[-1]: 1.0}


HEAD_BOUND_PARTS = ("Head", "Nose", "Eye", "Pupil", "EyeShine", "EyeShineSmall", "MouthSmile", "Cheek", "Crest", "Ear")


def skin_rule(name, chains):
    """How a mesh is bound: ('rigid', bone) or ('chain', bones, axis, centers)."""
    side = name[-1] if name[-2:] in ("_L", "_R") else None
    base = re.sub(r"_(L|R|\d+)$", "", name).rstrip("0123456789")
    if base == "Body":
        return ("chain", ["Bone_Hips", "Bone_Spine", "Bone_Chest"], chains["body"][0], chains["body"][1])
    if base == "Neck":
        return ("rigid", "Bone_Neck")
    if base in HEAD_BOUND_PARTS:
        return ("rigid", "Bone_Head")
    if base == "Arm":
        bones = ["Bone_UpperArm_" + side, "Bone_LowerArm_" + side, "Bone_Hand_" + side]
        return ("chain", bones, chains["arm"][0], chains["arm"][1])
    if base == "Leg":
        bones = ["Bone_UpperLeg_" + side, "Bone_LowerLeg_" + side, "Bone_Foot_" + side]
        return ("chain", bones, chains["leg"][0], chains["leg"][1])
    if base == "Tail":
        return ("chain", ["Bone_Tail_1", "Bone_Tail_2", "Bone_Tail_3"], chains["tail"][0], chains["tail"][1])
    raise ValueError("No skin rule for mesh " + name)


def apply_skin(obj, armature, chains):
    rule = skin_rule(obj.name, chains)
    groups = {}
    for vertex in obj.data.vertices:
        if rule[0] == "rigid":
            weights = {rule[1]: 1.0}
        else:
            value = vertex.co.z if rule[2] == "y" else -vertex.co.y  # Blender -> glTF axes
            weights = blend_weights(value, rule[1], rule[3])
        for bone_name, weight in weights.items():
            if bone_name not in groups:
                groups[bone_name] = obj.vertex_groups.new(name=bone_name)
            groups[bone_name].add([vertex.index], weight, "REPLACE")
    modifier = obj.modifiers.new("Armature", "ARMATURE")
    modifier.object = armature


SKIN_BASE_NAMES = ("Body", "Chest", "Neck", "Head", "Muzzle", "Cheek", "Ear", "EarInner", "ShoulderPad",
                   "Arm", "PawArm", "Leg", "PawLeg", "Tail", "TailTip")
# Contract node (mesh) that each skin part ends up in.
NODE_OF_BASE = {
    "Body": "Body", "Chest": "Body", "Neck": "Neck", "Head": "Head", "Muzzle": "Head", "Cheek": "Head",
    "Ear": "Ear", "EarInner": "Ear", "ShoulderPad": "Arm", "Arm": "Arm", "PawArm": "Arm",
    "Leg": "Leg", "PawLeg": "Leg", "Tail": "Tail", "TailTip": "Tail",
}
SIDED_NODES = ("Ear", "Arm", "Leg")
VOXEL_SIZE = 0.012
TARGET_SKIN_TRIANGLES = 16000
WEIGHT_SMOOTHING_PASSES = 6
MAX_INFLUENCES = 4


def part_base(name):
    return re.sub(r"_(L|R|\d+)$", "", name)


def node_name_of(part_name):
    base = part_base(part_name)
    node = NODE_OF_BASE[base]
    if node in SIDED_NODES:
        return node + "_" + part_name[-1]
    return node


def prepare_spec(obj):
    """Ellipsoid parameters of a skin part, with the inverse rotation precomputed."""
    rotation = Euler([math.radians(angle) for angle in obj["rotation"]], "XYZ")
    return {
        "radii": list(obj["radii"]),
        "center": Vector(list(obj["center"])),
        "inverse": rotation.to_matrix().inverted(),
        "taper": obj["taper"],
        "taper_axis": obj["taper_axis"],
    }


def implicit_value(spec, point):
    """Normalized distance of a glTF-space `point` to the surface of an ellipsoid part (1 = on the surface)."""
    local = spec["inverse"] @ (Vector(point) - spec["center"])
    radii = spec["radii"]
    along_axis = 1 if spec["taper_axis"] == "y" else 2
    along = local[along_axis] / radii[along_axis]
    narrowing = max(0.05, 1.0 - spec["taper"] * max(0.0, (along + 1.0) / 2.0) ** 1.3)
    x = local.x / (radii[0] * narrowing)
    y = local.y / (radii[1] * (narrowing if spec["taper_axis"] == "z" else 1.0))
    z = local.z / (radii[2] * (narrowing if spec["taper_axis"] == "y" else 1.0))
    return math.sqrt(x * x + y * y + z * z)


def to_gltf(co):
    """Blender space -> glTF space."""
    return (co.x, co.z, -co.y)


def merge_skin_sources(sources):
    builder = bmesh.new()
    for obj in sources:
        builder.from_mesh(obj.data)
    mesh = bpy.data.meshes.new("SkinUnion")
    builder.to_mesh(mesh)
    builder.free()
    union = bpy.data.objects.new("SkinUnion", mesh)
    bpy.context.scene.collection.objects.link(union)
    return union


def smooth_skin(union):
    """Voxel remesh (union of the volumes), Laplacian smooth and decimate; returns a new mesh."""
    bpy.context.view_layer.objects.active = union
    union.select_set(True)
    union.data.remesh_voxel_size = VOXEL_SIZE
    bpy.ops.object.voxel_remesh()
    smooth = union.modifiers.new("smooth", "LAPLACIANSMOOTH")
    smooth.lambda_factor = 0.6
    smooth.iterations = 6
    smooth.use_volume_preserve = True
    depsgraph = bpy.context.evaluated_depsgraph_get()
    smoothed = bpy.data.meshes.new_from_object(union.evaluated_get(depsgraph))
    union.modifiers.remove(smooth)

    builder = bmesh.new()
    builder.from_mesh(smoothed)
    bmesh.ops.triangulate(builder, faces=builder.faces[:])
    builder.to_mesh(smoothed)
    builder.free()
    holder = bpy.data.objects.new("SkinSmoothed", smoothed)
    bpy.context.scene.collection.objects.link(holder)
    ratio = min(1.0, TARGET_SKIN_TRIANGLES / max(1, len(smoothed.polygons)))
    decimate = holder.modifiers.new("decimate", "DECIMATE")
    decimate.decimate_type = "COLLAPSE"
    decimate.ratio = ratio
    decimate.use_collapse_triangulate = True
    depsgraph = bpy.context.evaluated_depsgraph_get()
    final_mesh = bpy.data.meshes.new_from_object(holder.evaluated_get(depsgraph))
    bpy.data.objects.remove(holder)
    bpy.data.objects.remove(union)
    return final_mesh


def label_vertices(mesh, sources):
    """For each vertex, the source part whose surface is nearest (smallest implicit value)."""
    specs = [(obj.name, prepare_spec(obj), obj.data.materials[0].name) for obj in sources]
    labels = []
    for vertex in mesh.vertices:
        point = to_gltf(vertex.co)
        best = min(specs, key=lambda item: implicit_value(item[1], point))
        labels.append((node_name_of(best[0]), best[2]))
    return labels


def face_labels(mesh, vertex_labels):
    result = []
    for polygon in mesh.polygons:
        votes = {}
        for index in polygon.vertices:
            votes[vertex_labels[index]] = votes.get(vertex_labels[index], 0) + 1
        result.append(max(votes.items(), key=lambda item: item[1])[0])
    return result


LABEL_SMOOTHING_PASSES = 4


def smooth_face_labels(mesh, labels):
    """Majority filter over edge-adjacent faces: removes the jagged edge of the color zones."""
    faces_of_edge = {}
    for polygon in mesh.polygons:
        for key in polygon.edge_keys:
            faces_of_edge.setdefault(key, []).append(polygon.index)
    neighbours = [[] for _ in mesh.polygons]
    for faces in faces_of_edge.values():
        for face in faces:
            neighbours[face].extend(other for other in faces if other != face)
    current = list(labels)
    for _ in range(LABEL_SMOOTHING_PASSES):
        updated = []
        for index, own in enumerate(current):
            votes = {own: 1.5}  # a face keeps its label unless most neighbours disagree
            for other in neighbours[index]:
                votes[current[other]] = votes.get(current[other], 0.0) + 1.0
            updated.append(max(votes.items(), key=lambda item: item[1])[0])
        current = updated
    return current


def region_weights(mesh, vertex_labels, bones_chains):
    """Skin weights per merged vertex: the rule of its node, smoothed over the surface edges."""
    chains = bones_chains
    weights = []
    for vertex, (node, _material) in zip(mesh.vertices, vertex_labels):
        rule = skin_rule(node, chains)
        if rule[0] == "rigid":
            weights.append({rule[1]: 1.0})
        else:
            point = to_gltf(vertex.co)
            weights.append(blend_weights(point[1] if rule[2] == "y" else point[2], rule[1], rule[3]))
    neighbours = [[] for _ in mesh.vertices]
    for edge in mesh.edges:
        neighbours[edge.vertices[0]].append(edge.vertices[1])
        neighbours[edge.vertices[1]].append(edge.vertices[0])
    for _ in range(WEIGHT_SMOOTHING_PASSES):
        smoothed = []
        for index, own in enumerate(weights):
            mixed = {bone: value * 0.5 for bone, value in own.items()}
            if neighbours[index]:
                share = 0.5 / len(neighbours[index])
                for other in neighbours[index]:
                    for bone, value in weights[other].items():
                        mixed[bone] = mixed.get(bone, 0.0) + value * share
            smoothed.append(mixed)
        weights = smoothed
    limited = []
    for own in weights:
        top = sorted(own.items(), key=lambda item: item[1], reverse=True)[:MAX_INFLUENCES]
        total = sum(value for _bone, value in top)
        limited.append({bone: value / total for bone, value in top})
    return limited


def box_projected_uv(normal, point):
    """UV by the dominant axis of the face normal, so the neutral detail texture does not stretch."""
    ax, ay, az = abs(normal.x), abs(normal.y), abs(normal.z)
    scale = 1.4
    if az >= ax and az >= ay:
        return (point[0] * scale, point[1] * scale)
    if ax >= ay:
        return (point[2] * scale, point[1] * scale)
    return (point[0] * scale, point[2] * scale)


def build_region_meshes(root, mesh, labels_by_face, vertex_labels, weights, materials, ear_morph):
    """Splits the merged surface into one mesh per contract node, with the normals of the merged surface."""
    vertex_normals = [normal.vector.copy() for normal in mesh.vertex_normals]
    by_node = {}
    for polygon, (node, material) in zip(mesh.polygons, labels_by_face):
        by_node.setdefault(node, []).append((polygon, material))

    created = {}
    for node, entries in by_node.items():
        new_mesh = bpy.data.meshes.new(node)
        obj = bpy.data.objects.new(node, new_mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.parent = root
        material_names = sorted({material for _polygon, material in entries})
        for material_name in material_names:
            new_mesh.materials.append(materials[material_name])

        builder = bmesh.new()
        uv_layer = builder.loops.layers.uv.new("UVMap")
        index_map = {}
        original_of = []
        for polygon, material_name in entries:
            verts = []
            for original in polygon.vertices:
                if original not in index_map:
                    index_map[original] = builder.verts.new(mesh.vertices[original].co)
                    original_of.append(original)
                verts.append(index_map[original])
            try:
                face = builder.faces.new(verts)
            except ValueError:
                continue
            face.material_index = material_names.index(material_name)
            face.smooth = True
            normal = Vector(to_gltf(polygon.normal))
            for loop, original in zip(face.loops, polygon.vertices):
                loop[uv_layer].uv = box_projected_uv(normal, to_gltf(mesh.vertices[original].co))
        builder.verts.ensure_lookup_table()
        builder.to_mesh(new_mesh)
        builder.free()

        order = [original for original in original_of]
        new_mesh.normals_split_custom_set_from_vertices([vertex_normals[original] for original in order])
        if weights is not None:
            groups = {}
            for new_index, original in enumerate(order):
                for bone_name, weight in weights[original].items():
                    if bone_name not in groups:
                        groups[bone_name] = obj.vertex_groups.new(name=bone_name)
                    groups[bone_name].add([new_index], weight, "REPLACE")
            obj["preskinned"] = True
        if node.startswith("Ear_") and ear_morph is not None:
            add_shape_key(obj, new_mesh, ear_morph["name"], ear_morph["factor"], ear_morph["centers"][node])
        created[node] = obj
    return created


def build_seamless_skin(root, materials, bones, chains, rig, ear_morph):
    """Replaces the overlapping skin ellipsoids with one smooth surface split per contract node."""
    sources = [obj for obj in root.children if obj.type == "MESH" and part_base(obj.name) in SKIN_BASE_NAMES]
    ear_centers = {}
    for obj in sources:
        if part_base(obj.name) == "Ear":
            center = list(obj["center"])
            radii = list(obj["radii"])
            ear_centers[node_name_of(obj.name)] = (center[0], center[1] - radii[1] * 0.6, center[2])
    merged = smooth_skin(merge_skin_sources(sources))
    vertex_labels = label_vertices(merged, sources)
    labels_by_face = smooth_face_labels(merged, face_labels(merged, vertex_labels))
    weights = region_weights(merged, vertex_labels, chains) if rig else None
    if ear_morph is not None:
        ear_morph = dict(ear_morph, centers=ear_centers)
    # The source parts are removed first: the new meshes reuse their names (Body, Head, Arm_L...).
    for obj in sources:
        source_mesh = obj.data
        bpy.data.objects.remove(obj)
        bpy.data.meshes.remove(source_mesh)
    build_region_meshes(root, merged, labels_by_face, vertex_labels, weights, materials, ear_morph)
    bpy.data.meshes.remove(merged)
    if rig:
        armature = create_armature(root, bones)
        for child in list(root.children):
            if child.type != "MESH":
                continue
            if child.get("preskinned"):
                modifier = child.modifiers.new("Armature", "ARMATURE")
                modifier.object = armature
            else:
                apply_skin(child, armature, chains)


HEAD_PART_PREFIXES = ("Head", "Muzzle", "Nose", "MouthSmile", "Eye", "Pupil", "EyeShine", "EyeShineSmall",
                      "Cheek", "Ear", "EarInner", "Crest")


def add_slots(root, slots):
    """Empty nodes where accessories will be attached later (hat, scarf, backpack)."""
    for name, position in slots.items():
        slot = bpy.data.objects.new(name, None)
        slot.empty_display_type = "PLAIN_AXES"
        slot.empty_display_size = 0.05
        slot.location = to_blender(*position)
        bpy.context.scene.collection.objects.link(slot)
        slot.parent = root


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
    """Cycles renders of the current scene: front, three-quarter and side, body tinted orange.

    Two more renders (pose_front, pose_side) show the rig: some bones are bent.
    """
    os.makedirs(preview_dir, exist_ok=True)
    scene = bpy.context.scene

    # The exported material is white (the app tints it); tint it here only for the preview.
    body = bpy.data.materials["mat_body"]
    nodes, links = body.node_tree.nodes, body.node_tree.links
    texture = next(node for node in nodes if node.type == "TEX_IMAGE")
    bsdf = nodes["Principled BSDF"]
    tint = nodes.new("ShaderNodeMix")
    tint.data_type = "RGBA"
    tint.blend_type = "MULTIPLY"
    tint.inputs[0].default_value = 1.0
    tint.inputs["B"].default_value = tint_color
    links.new(texture.outputs["Color"], tint.inputs["A"])
    links.new(tint.outputs["Result"], bsdf.inputs["Base Color"])

    world = bpy.data.worlds.new("preview_world")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.85, 0.88, 0.92, 1.0)
    scene.world = world

    sun_data = bpy.data.lights.new("sun", "SUN")
    sun_data.energy = 3.0
    sun = bpy.data.objects.new("sun", sun_data)
    sun.rotation_euler = (math.radians(55), 0, math.radians(-35))
    scene.collection.objects.link(sun)

    camera_data = bpy.data.cameras.new("camera")
    camera_data.lens = 50
    camera = bpy.data.objects.new("camera", camera_data)
    scene.collection.objects.link(camera)
    scene.camera = camera

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.device = "CPU"
    scene.render.resolution_x = 640
    scene.render.resolution_y = 760
    scene.render.image_settings.file_format = "PNG"

    views = views or [("front", 0), ("three_quarter", 40), ("side", 90), ("pose_front", 0), ("pose_side", 90)]
    for label, angle in views:
        if label == "pose_front":
            apply_test_pose()
        theta = math.radians(angle)
        camera.location = (5.2 * math.sin(theta), -5.2 * math.cos(theta), 1.0)
        camera.rotation_euler = (math.radians(90), 0, theta)
        scene.render.filepath = os.path.join(preview_dir, "%s_%s.png" % (prefix, label))
        bpy.ops.render.render(write_still=True)
        print("Preview", scene.render.filepath)


def export(path):
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_morph=True,
        export_materials="EXPORT",
        export_image_format="AUTO",
        export_cameras=False,
        export_lights=False,
        export_animations=False,
    )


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
        export(path)
        print("Wrote", path)
        if preview_dir is not None:
            render_previews(
                os.path.abspath(preview_dir),
                prefix=species_id,
                tint_color=FOX_TINT if species_id == "fox" else WOLF_TINT,
            )


main()
