"""
Shared Blender helpers for the FIDUVI pet generators (provisional pets and the professional fox).

Everything here is species-agnostic: coordinate conversion, smooth ellipsoid parts, the seamless-skin
pipeline (volume union, voxel remesh, smoothing, decimation, face labels, region meshes with shared
normals and smoothed skin weights), the armature, accessory slots, preview renders and the GLB export.
Species data (proportions, palettes, bones, skin chains) lives in the generator scripts.

Coordinates: helpers take glTF space (Y up, +Z forward) and convert to Blender space (Z up, -Y forward)
with `to_blender`, so the exported file has +Z forward and feet at y = 0.
"""

import math
import os
import re

import bmesh
import bpy
from mathutils import Euler, Vector
from mathutils.bvhtree import BVHTree


def to_blender(x, y, z):
    """glTF space (Y up, +Z forward) -> Blender space (Z up, -Y forward)."""
    return (x, -z, y)


def to_gltf(co):
    """Blender space -> glTF space."""
    return (co.x, co.z, -co.y)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def add_shape_key(obj, mesh, name, factor, center):
    """Scales the vertices around `center` (glTF axes) by `factor`."""
    if mesh.shape_keys is None:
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
    return key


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


SWEEP_SEGMENT_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"


def sweep_part_names(prefix, count):
    """Base names of the volumes of a sweep (`ArmSegA`, `ArmSegB`, ...), for the skin node map."""
    return [prefix + SWEEP_SEGMENT_LETTERS[index] for index in range(count)]


def catmull_rom(values, t):
    """Value at t in [0, 1] of the Catmull-Rom curve through `values` (floats), with clamped ends."""
    position = t * (len(values) - 1)
    span = min(int(position), len(values) - 2)
    local = position - span
    before = values[max(0, span - 1)]
    start, end = values[span], values[span + 1]
    after = values[min(len(values) - 1, span + 2)]
    return 0.5 * (2.0 * start + (end - before) * local
                  + (2.0 * before - 5.0 * start + 4.0 * end - after) * local ** 2
                  + (3.0 * start - before - 3.0 * end + after) * local ** 3)


def add_sweep(prefix, side, path, radii, materials_along, parent, count=12, segments=(16, 10)):
    """A tapered limb: `count` overlapping spheres along a continuous curve through `path` (glTF points)
    with the radius following a continuous curve through `radii` (one per path point), so there is no
    kink at the joints. `materials_along(t)` returns the material for the position t in [0, 1] along the
    path, so color zones (stockings) follow the limb. Overlap is dense (spacing well below the radius),
    so the voxel remesh produces one smooth tapered surface instead of visible round segments. Part names
    are `<prefix><letter>_<side>`.
    """
    created = []
    for index, name in enumerate(sweep_part_names(prefix, count)):
        t = index / (count - 1)
        point = tuple(catmull_rom([position[axis] for position in path], t) for axis in range(3))
        radius = catmull_rom(list(radii), t)
        created.append(add_shape("%s_%s" % (name, side), materials_along(t), (radius, radius, radius),
                                 point, parent, segments=segments))
    return created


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


def part_base(name):
    return re.sub(r"_(L|R|\d+)$", "", name)


def default_skin_config():
    """Skin pipeline settings of the provisional toy pets (PET-003)."""
    return {
        # Ellipsoid parts merged into the seamless skin, and the contract node each one ends up in.
        "skin_base_names": ("Body", "Chest", "Neck", "Head", "Muzzle", "Cheek", "Ear", "EarInner", "ShoulderPad",
                            "Arm", "PawArm", "Leg", "PawLeg", "Tail", "TailTip"),
        "node_of_base": {
            "Body": "Body", "Chest": "Body", "Neck": "Neck", "Head": "Head", "Muzzle": "Head", "Cheek": "Head",
            "Ear": "Ear", "EarInner": "Ear", "ShoulderPad": "Arm", "Arm": "Arm", "PawArm": "Arm",
            "Leg": "Leg", "PawLeg": "Leg", "Tail": "Tail", "TailTip": "Tail",
        },
        "sided_nodes": ("Ear", "Arm", "Leg"),
        # Overlay meshes bound rigidly to the head bone.
        "head_bound_parts": ("Head", "Nose", "Eye", "Pupil", "EyeShine", "EyeShineSmall", "MouthSmile", "Cheek",
                             "Crest", "Ear"),
        "voxel_size": 0.012,
        "target_triangles": 16000,
        "smooth_iterations": 6,
        "smooth_lambda": 0.6,
        "weight_smoothing_passes": 6,
        "label_smoothing_passes": 4,
        "max_influences": 4,
        "uv_scale": 1.4,
    }


def node_name_of(part_name, config):
    base = part_base(part_name)
    node = config["node_of_base"][base]
    if node in config["sided_nodes"]:
        return node + "_" + part_name[-1]
    return node


def skin_rule(name, chains, config):
    """How a mesh is bound: ('rigid', bone) or ('chain', bones, axis, centers)."""
    side = name[-1] if name[-2:] in ("_L", "_R") else None
    base = re.sub(r"_(L|R|\d+)$", "", name).rstrip("0123456789")
    if base == "Body":
        return ("chain", ["Bone_Hips", "Bone_Spine", "Bone_Chest"], chains["body"][0], chains["body"][1])
    if base == "Neck":
        return ("rigid", "Bone_Neck")
    if base in config["head_bound_parts"]:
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


def chain_coordinate(point, axis):
    """Coordinate of a glTF point along a skin chain axis ('y', 'z', or a direction vector)."""
    if axis == "y":
        return point[1]
    if axis == "z":
        return point[2]
    return point[0] * axis[0] + point[1] * axis[1] + point[2] * axis[2]


def apply_skin(obj, armature, chains, config):
    rule = skin_rule(obj.name, chains, config)
    groups = {}
    for vertex in obj.data.vertices:
        if rule[0] == "rigid":
            weights = {rule[1]: 1.0}
        else:
            weights = blend_weights(chain_coordinate(to_gltf(vertex.co), rule[2]), rule[1], rule[3])
        for bone_name, weight in weights.items():
            if bone_name not in groups:
                groups[bone_name] = obj.vertex_groups.new(name=bone_name)
            groups[bone_name].add([vertex.index], weight, "REPLACE")
    modifier = obj.modifiers.new("Armature", "ARMATURE")
    modifier.object = armature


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


def smooth_skin(union, config):
    """Voxel remesh (union of the volumes), Laplacian smooth and decimate; returns a new mesh."""
    bpy.context.view_layer.objects.active = union
    union.select_set(True)
    union.data.remesh_voxel_size = config["voxel_size"]
    bpy.ops.object.voxel_remesh()
    smooth = union.modifiers.new("smooth", "LAPLACIANSMOOTH")
    smooth.lambda_factor = config["smooth_lambda"]
    smooth.iterations = config["smooth_iterations"]
    smooth.use_volume_preserve = True
    soft_region = config.get("soft_region")
    if soft_region is not None:
        # A stronger pass only where `soft_region` (glTF point -> weight 0-1) asks for it.
        group = union.vertex_groups.new(name="soft_region")
        for vertex in union.data.vertices:
            group.add([vertex.index], soft_region(to_gltf(vertex.co)), "REPLACE")
        soft_smooth = union.modifiers.new("soft_smooth", "LAPLACIANSMOOTH")
        soft_smooth.lambda_factor = config["soft_lambda"]
        soft_smooth.iterations = config["soft_iterations"]
        soft_smooth.use_volume_preserve = True
        soft_smooth.vertex_group = group.name
    depsgraph = bpy.context.evaluated_depsgraph_get()
    smoothed = bpy.data.meshes.new_from_object(union.evaluated_get(depsgraph))
    for modifier in list(union.modifiers):
        union.modifiers.remove(modifier)

    builder = bmesh.new()
    builder.from_mesh(smoothed)
    bmesh.ops.triangulate(builder, faces=builder.faces[:])
    builder.to_mesh(smoothed)
    builder.free()
    holder = bpy.data.objects.new("SkinSmoothed", smoothed)
    bpy.context.scene.collection.objects.link(holder)
    ratio = min(1.0, config["target_triangles"] / max(1, len(smoothed.polygons)))
    decimate = holder.modifiers.new("decimate", "DECIMATE")
    decimate.decimate_type = "COLLAPSE"
    decimate.ratio = ratio
    decimate.use_collapse_triangulate = True
    depsgraph = bpy.context.evaluated_depsgraph_get()
    final_mesh = bpy.data.meshes.new_from_object(holder.evaluated_get(depsgraph))
    bpy.data.objects.remove(holder)
    bpy.data.objects.remove(union)
    if soft_region is not None:
        return smooth_decimated_region(final_mesh, soft_region, config)
    return final_mesh


def smooth_decimated_region(mesh, soft_region, config):
    """Removes the small waves and dents that decimation leaves in the soft region; returns a new mesh."""
    holder = bpy.data.objects.new("SkinDecimated", mesh)
    bpy.context.scene.collection.objects.link(holder)
    group = holder.vertex_groups.new(name="soft_region")
    for vertex in mesh.vertices:
        group.add([vertex.index], soft_region(to_gltf(vertex.co)), "REPLACE")
    smooth = holder.modifiers.new("post_smooth", "SMOOTH")
    smooth.factor = config["post_smooth_factor"]
    smooth.iterations = config["post_smooth_iterations"]
    smooth.vertex_group = group.name
    depsgraph = bpy.context.evaluated_depsgraph_get()
    smoothed = bpy.data.meshes.new_from_object(holder.evaluated_get(depsgraph))
    bpy.data.objects.remove(holder)
    bpy.data.meshes.remove(mesh)
    return smoothed


def label_vertices(mesh, sources, config):
    """For each vertex, the source part whose surface is nearest (smallest implicit value)."""
    specs = [(obj.name, prepare_spec(obj), obj.data.materials[0].name) for obj in sources]
    labels = []
    for vertex in mesh.vertices:
        point = to_gltf(vertex.co)
        best = min(specs, key=lambda item: implicit_value(item[1], point))
        labels.append((node_name_of(best[0], config), best[2]))
    return labels


def face_labels(mesh, vertex_labels):
    result = []
    for polygon in mesh.polygons:
        votes = {}
        for index in polygon.vertices:
            votes[vertex_labels[index]] = votes.get(vertex_labels[index], 0) + 1
        result.append(max(votes.items(), key=lambda item: item[1])[0])
    return result


def smooth_face_labels(mesh, labels, config):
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
    for _ in range(config["label_smoothing_passes"]):
        updated = []
        for index, own in enumerate(current):
            votes = {own: 1.5}  # a face keeps its label unless most neighbours disagree
            for other in neighbours[index]:
                votes[current[other]] = votes.get(current[other], 0.0) + 1.0
            updated.append(max(votes.items(), key=lambda item: item[1])[0])
        current = updated
    return current


def relax_zone_borders(mesh, labels_by_face, config):
    """Turns the triangle zigzag of the material borders into smooth curves, keeping the surface.

    Border vertices move towards the mean of their two border neighbours and the vertices next to the
    border follow, so no triangle collapses; every vertex is projected back onto the original surface.
    Vertices where three or more zones meet stay fixed.
    """
    surface = BVHTree.FromPolygons([vertex.co.copy() for vertex in mesh.vertices],
                                   [tuple(polygon.vertices) for polygon in mesh.polygons])
    materials_of_edge = {}
    for polygon, (_node, material) in zip(mesh.polygons, labels_by_face):
        for key in polygon.edge_keys:
            materials_of_edge.setdefault(key, set()).add(material)
    neighbours = [[] for _ in mesh.vertices]
    border_neighbours = [[] for _ in mesh.vertices]
    for key, materials in materials_of_edge.items():
        neighbours[key[0]].append(key[1])
        neighbours[key[1]].append(key[0])
        if len(materials) > 1:
            border_neighbours[key[0]].append(key[1])
            border_neighbours[key[1]].append(key[0])
    border = [index for index, others in enumerate(border_neighbours) if len(others) == 2]
    border_set = {index for index, others in enumerate(border_neighbours) if others}
    ring = {other for index in border_set for other in neighbours[index]} - border_set

    def move_towards_mean(indices, others_of, amount):
        targets = {}
        for index in indices:
            others = others_of[index]
            mean = sum((mesh.vertices[other].co for other in others), Vector()) / len(others)
            moved = mesh.vertices[index].co.lerp(mean, amount)
            targets[index] = surface.find_nearest(moved)[0]
        for index, position in targets.items():
            mesh.vertices[index].co = position

    for _ in range(config["zone_border_relax_passes"]):
        move_towards_mean(border, border_neighbours, 0.6)
        move_towards_mean(ring, neighbours, 0.5)
    mesh.update()


def region_weights(mesh, vertex_labels, chains, config):
    """Skin weights per merged vertex: the rule of its node, smoothed over the surface edges."""
    weights = []
    for vertex, (node, _material) in zip(mesh.vertices, vertex_labels):
        rule = skin_rule(node, chains, config)
        if rule[0] == "rigid":
            weights.append({rule[1]: 1.0})
        else:
            weights.append(blend_weights(chain_coordinate(to_gltf(vertex.co), rule[2]), rule[1], rule[3]))
    neighbours = [[] for _ in mesh.vertices]
    for edge in mesh.edges:
        neighbours[edge.vertices[0]].append(edge.vertices[1])
        neighbours[edge.vertices[1]].append(edge.vertices[0])
    for _ in range(config["weight_smoothing_passes"]):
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
        top = sorted(own.items(), key=lambda item: item[1], reverse=True)[:config["max_influences"]]
        total = sum(value for _bone, value in top)
        limited.append({bone: value / total for bone, value in top})
    return limited


def box_projected_uv(normal, point, scale):
    """UV by the dominant axis of the face normal, so the neutral detail texture does not stretch."""
    ax, ay, az = abs(normal.x), abs(normal.y), abs(normal.z)
    if az >= ax and az >= ay:
        return (point[0] * scale, point[1] * scale)
    if ax >= ay:
        return (point[2] * scale, point[1] * scale)
    return (point[0] * scale, point[2] * scale)


def build_region_meshes(root, mesh, labels_by_face, weights, materials, ear_morph, config):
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
                loop[uv_layer].uv = box_projected_uv(normal, to_gltf(mesh.vertices[original].co), config["uv_scale"])
        builder.verts.ensure_lookup_table()
        builder.to_mesh(new_mesh)
        builder.free()

        order = list(original_of)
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


def build_seamless_skin(root, materials, bones, chains, rig, ear_morph, config=None):
    """Replaces the overlapping skin ellipsoids with one smooth surface split per contract node."""
    config = config or default_skin_config()
    sources = [obj for obj in root.children
               if obj.type == "MESH" and part_base(obj.name) in config["skin_base_names"]]
    ear_centers = {}
    for obj in sources:
        if part_base(obj.name) == "Ear":
            center = list(obj["center"])
            radii = list(obj["radii"])
            ear_centers[node_name_of(obj.name, config)] = (center[0], center[1] - radii[1] * 0.6, center[2])
    merged = smooth_skin(merge_skin_sources(sources), config)
    vertex_labels = label_vertices(merged, sources, config)
    labels_by_face = smooth_face_labels(merged, face_labels(merged, vertex_labels), config)
    if config.get("zone_border_relax_passes"):
        relax_zone_borders(merged, labels_by_face, config)
    weights = region_weights(merged, vertex_labels, chains, config) if rig else None
    if ear_morph is not None:
        ear_morph = dict(ear_morph, centers=ear_centers)
    # The source parts are removed first: the new meshes reuse their names (Body, Head, Arm_L...).
    for obj in sources:
        source_mesh = obj.data
        bpy.data.objects.remove(obj)
        bpy.data.meshes.remove(source_mesh)
    build_region_meshes(root, merged, labels_by_face, weights, materials, ear_morph, config)
    bpy.data.meshes.remove(merged)
    armature = None
    if rig:
        armature = create_armature(root, bones)
        for child in list(root.children):
            if child.type != "MESH":
                continue
            if child.get("preskinned"):
                modifier = child.modifiers.new("Armature", "ARMATURE")
                modifier.object = armature
            else:
                apply_skin(child, armature, chains, config)
    return armature


def add_slots(root, slots):
    """Empty nodes where accessories will be attached later (hat, scarf, backpack)."""
    for name, position in slots.items():
        slot = bpy.data.objects.new(name, None)
        slot.empty_display_type = "PLAIN_AXES"
        slot.empty_display_size = 0.05
        slot.location = to_blender(*position)
        bpy.context.scene.collection.objects.link(slot)
        slot.parent = root


def tint_body_for_preview(tint_color):
    """The exported mat_body is white (the app tints it); multiply its texture by a color for renders only."""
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


def setup_preview_scene(resolution=(640, 760), samples=24, background=(0.85, 0.88, 0.92, 1.0), lens=50):
    """World color, one sun and a camera with Cycles settings; returns the camera."""
    scene = bpy.context.scene
    world = bpy.data.worlds.new("preview_world")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = background
    scene.world = world

    sun_data = bpy.data.lights.new("sun", "SUN")
    sun_data.energy = 3.0
    sun = bpy.data.objects.new("sun", sun_data)
    sun.rotation_euler = (math.radians(55), 0, math.radians(-35))
    scene.collection.objects.link(sun)

    camera_data = bpy.data.cameras.new("camera")
    camera_data.lens = lens
    camera = bpy.data.objects.new("camera", camera_data)
    scene.collection.objects.link(camera)
    scene.camera = camera

    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.device = "CPU"
    scene.render.resolution_x = resolution[0]
    scene.render.resolution_y = resolution[1]
    scene.render.image_settings.file_format = "PNG"
    return camera


def render_view(camera, path, angle_deg, distance=5.2, height=1.0, target_height=None):
    """Renders the scene from `angle_deg` around the vertical axis (0 = front)."""
    scene = bpy.context.scene
    theta = math.radians(angle_deg)
    camera.location = (distance * math.sin(theta), -distance * math.cos(theta), height)
    pitch = 90.0 if target_height is None else 90.0 - math.degrees(math.atan2(height - target_height, distance))
    camera.rotation_euler = (math.radians(pitch), 0, theta)
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("Preview", path)


def export_glb(path, animations=False):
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
        export_animations=animations,
    )


def ensure_directory(path):
    os.makedirs(path, exist_ok=True)
    return path
