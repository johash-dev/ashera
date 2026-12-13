"""Builds the all-black Razer Iskur gaming chair in Blender and exports public/models/gaming-chair.glb.

Run it inside Blender (the Blender MCP, or Scripting > Run Script). It is repeatable: it clears its own
"GamingChair" collection first and leaves everything else in the scene alone.

Proportions follow Razer's published Iskur V2 figures (metres): seat 0.53 wide and 0.45 deep, seat top about
0.5 high, backrest 0.855 long, base 0.69 across, 60 mm casters. The model's origin is the middle of its
footprint on the floor and its front faces +Y in Blender, which the glTF export turns into -Z: north in the app.

Signature traits modelled: racing-bucket seat with raised side bolsters, tall backrest with wide shoulder wings,
built-in lumbar bulge, strap-on head cushion, 4D armrests, black five-star base on casters. All one black
leather material, so the chair is one draw call.
"""

import math
import os

import bmesh
import bpy
from mathutils import Matrix, Vector

TILT = math.radians(10)  # how far the backrest leans back
SEAT_TOP = 0.50
PIVOT = Vector((0, -0.215, SEAT_TOP - 0.02))  # where the backrest meets the seat, at its back

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(REPO, "public", "models", "gaming-chair.glb")


def clear(name):
    collection = bpy.data.collections.get(name)
    if collection:
        for ob in list(collection.objects):
            bpy.data.objects.remove(ob, do_unlink=True)
    else:
        collection = bpy.data.collections.new(name)
    if collection.name not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(collection)
    return collection


def leather():
    """Black EPU leather: slightly glossy, with a faint sheen."""
    mat = bpy.data.materials.get("ChairLeather") or bpy.data.materials.new("ChairLeather")
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    out, bsdf = nodes.new("ShaderNodeOutputMaterial"), nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (0.012, 0.012, 0.014, 1)
    bsdf.inputs["Roughness"].default_value = 0.5
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def part(collection, name, kind, loc, dims, rot=(0, 0, 0), bevel=0.01):
    """A rounded block (or cylinder) of `dims` centred at `loc`: bevelled, then subdivided once."""
    bm = bmesh.new()
    if kind == "cylinder":
        bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=0.5, radius2=0.5, depth=1)
    else:
        bmesh.ops.create_cube(bm, size=1)
    bm.to_mesh(mesh := bpy.data.meshes.new(name))
    bm.free()
    ob = bpy.data.objects.new(name, mesh)
    ob.scale = dims
    ob.location = loc
    ob.rotation_euler = rot
    collection.objects.link(ob)
    bpy.context.view_layer.update()
    # Bake the scale in so the bevel is a true width in metres.
    mesh.transform(Matrix.Diagonal((*dims, 1)))
    ob.scale = (1, 1, 1)
    mod = ob.modifiers.new("Bevel", "BEVEL")
    mod.width, mod.segments, mod.limit_method = bevel, 3 if kind == "box" else 1, "ANGLE"
    if kind == "box":  # cylinders stay as bevelled prisms to keep the file small
        sub = ob.modifiers.new("Subsurf", "SUBSURF")
        sub.levels = sub.render_levels = 1
    mesh.materials.append(bpy.data.materials["ChairLeather"])
    return ob


def on_back(local, dims, bevel=0.012, rot=(0, 0, 0), collection=None, name="Back"):
    """A part placed in the backrest's own leaning frame (z along the back, y towards the front)."""
    tilt = Matrix.Rotation(TILT, 3, "X")
    loc = PIVOT + tilt @ Vector(local)
    euler = (tilt @ Matrix.Rotation(rot[2], 3, "Z") @ Matrix.Rotation(rot[0], 3, "X")).to_euler()
    return part(collection, name, "box", loc, dims, euler, bevel)


def build():
    c = clear("GamingChair")

    # --- Base: five tapering legs, casters, gas-lift column and the seat mechanism ---
    reach, caster_r = 0.315, 0.03
    for i in range(5):
        a = math.radians(-90 + 72 * i)  # one leg straight back
        d = Vector((math.cos(a), math.sin(a), 0))
        part(c, f"Leg{i}", "box", d * reach / 2 + Vector((0, 0, 0.105)), (reach, 0.058, 0.04), (0, 0, a), 0.012)
        tip = d * reach
        part(c, f"Fork{i}", "cylinder", (tip.x, tip.y, 0.088), (0.034, 0.034, 0.05), bevel=0.004)
        part(c, f"Caster{i}", "cylinder", (tip.x, tip.y, caster_r), (0.05, 0.05, 2 * caster_r), (0, math.pi / 2, a + math.pi / 2), 0.008)
    part(c, "Hub", "cylinder", (0, 0, 0.115), (0.11, 0.11, 0.05), bevel=0.01)
    part(c, "Column", "cylinder", (0, 0, 0.26), (0.07, 0.07, 0.26), bevel=0.004)
    part(c, "Sleeve", "cylinder", (0, 0, 0.36), (0.105, 0.105, 0.12), bevel=0.012)
    part(c, "Mechanism", "box", (0, 0.0, 0.425), (0.30, 0.30, 0.05), bevel=0.012)

    # --- Seat: a cushion with raised side bolsters, a bulged front edge and a dished middle ---
    part(c, "SeatCushion", "box", (0, 0.015, 0.47), (0.40, 0.46, 0.085), bevel=0.02)
    for s in (-1, 1):
        part(c, "SeatBolster", "box", (s * 0.225, 0.0, 0.51), (0.10, 0.47, 0.15), bevel=0.04)
    part(c, "SeatFront", "box", (0, 0.2, 0.488), (0.36, 0.07, 0.07), bevel=0.025)

    # --- Backrest: lumbar section, wide shoulder wings, built-in lumbar bulge and the head cushion ---
    on_back((0, 0.0, 0.22), (0.34, 0.10, 0.44), 0.03, collection=c, name="BackCore")
    for s in (-1, 1):
        on_back((s * 0.2, 0.05, 0.21), (0.09, 0.15, 0.42), 0.035, collection=c, name="BackBolster")
        on_back((s * 0.245, 0.06, 0.60), (0.095, 0.19, 0.46), 0.04, collection=c, name="ShoulderWing")
    on_back((0, 0.0, 0.62), (0.46, 0.11, 0.46), 0.04, collection=c, name="BackUpper")
    on_back((0, 0.075, 0.24), (0.30, 0.065, 0.20), 0.03, collection=c, name="Lumbar")
    on_back((0, 0.0, 0.835), (0.36, 0.10, 0.06), 0.03, collection=c, name="BackTop")
    on_back((0, 0.095, 0.71), (0.26, 0.10, 0.15), 0.04, collection=c, name="HeadCushion")

    # --- Armrests: bracket under the seat, post, pad ---
    for s in (-1, 1):
        part(c, "ArmBracket", "box", (s * 0.255, 0.0, 0.425), (0.10, 0.12, 0.03), bevel=0.008)
        part(c, "ArmPost", "box", (s * 0.30, 0.0, 0.58), (0.045, 0.07, 0.3), bevel=0.012)
        part(c, "ArmPad", "box", (s * 0.30, 0.02, 0.745), (0.08, 0.28, 0.045), bevel=0.018)
    bpy.context.view_layer.update()
    return c


def export(collection):
    """Joins the parts (modifiers applied) into one object, centres its footprint, and writes the GLB."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new()
    for ob in collection.objects:
        baked = bpy.data.meshes.new_from_object(ob.evaluated_get(depsgraph))
        baked.transform(ob.matrix_world)
        bm.from_mesh(baked)
        bpy.data.meshes.remove(baked)
    joined = bpy.data.meshes.new("GamingChairJoinedMesh")
    bm.to_mesh(joined)
    bm.free()
    xs = [v.co.x for v in joined.vertices]
    ys = [v.co.y for v in joined.vertices]
    zs = [v.co.z for v in joined.vertices]
    joined.transform(
        Matrix.Translation(Vector((-(min(xs) + max(xs)) / 2, -(min(ys) + max(ys)) / 2, -min(zs))))
    )
    joined.materials.append(bpy.data.materials["ChairLeather"])
    for poly in joined.polygons:
        poly.use_smooth = True
    # A blank UV layer, all one point so no vertex is split. Without UVs, or with every UV at glTF (0, 1),
    # CI's software renderer (SwiftShader on Linux) drew no frame; at glTF (0, 0) it renders normally.
    # Found by experiment (docs/log.md); why is not known. Blender (0, 1) exports as glTF (0, 0).
    layer = joined.uv_layers.new(name="UVMap")
    layer.data.foreach_set("uv", [0.0, 1.0] * len(layer.data))
    final = bpy.data.objects.new("GamingChair", joined)
    bpy.context.scene.collection.objects.link(final)
    bpy.ops.object.select_all(action="DESELECT")
    final.select_set(True)
    bpy.context.view_layer.objects.active = final
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT, export_format="GLB", use_selection=True, export_yup=True, export_apply=False
    )
    result = {
        "file": OUT,
        "bytes": os.path.getsize(OUT),
        "size_m": [round(d, 3) for d in final.dimensions],
        "size_in": [round(d / 0.0254, 1) for d in final.dimensions],
        "tris": sum(len(p.vertices) - 2 for p in joined.polygons),
    }
    bpy.data.objects.remove(final, do_unlink=True)
    return result


leather()
chair_collection = build()
EXPORT_RESULT = export(chair_collection)
