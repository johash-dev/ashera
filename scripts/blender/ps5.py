"""Builds the PlayStation 5 (original disc edition, upright on its stand) in Blender and exports
public/models/ps5.glb (docs/adr/0005-blender-models.md).

Run it inside Blender (the Blender MCP, or Scripting > Run Script). It is repeatable: it clears its own
"Ps5" collection first and leaves everything else in the scene alone.

Real size: 390 mm tall, 104 mm thick, 260 mm deep, stand included. The model's origin is the middle of its
base on the floor and its front (the disc slot edge) faces +Y in Blender, which the glTF export turns into
-Z: north in the app. One mesh, one material in the app; the colours (white covers, black core and stand,
violet glow) are vertex colours, because glTF drops Blender's material nodes (ADR 0005).
"""

import math
import os

import bmesh
import bpy
from mathutils import Vector

# Metres. x = thickness, y = depth (front +Y), z = up.
HEIGHT, THICK, DEPTH = 0.39, 0.104, 0.26
STAND_H = 0.026  # the black foot
COVER_BOTTOM = 0.03  # where the white covers start
COVER_EDGE_X = 0.013  # a cover's outer face, at its rim
COVER_MID_X = THICK / 2  # a cover's outer face, at its fullest
COVER_THICK = 0.007
RIM_WIDTH = 0.085  # how far in from the rim a cover swells to full
CORNERS = {(1, 1): 0.045, (-1, 1): 0.06, (1, -1): 0.03, (-1, -1): 0.06}  # (front?, top?) -> radius
CORE_HALF_X = 0.011  # inside the covers' rim, so only the slit between them shows

WHITE = (0.80, 0.81, 0.86, 1)  # linear
BLACK = (0.004, 0.004, 0.006, 1)
GLOW = (0.06, 0.05, 0.40, 1)
LOGO = (0.48, 0.49, 0.54, 1)

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(REPO, "public", "models", "ps5.glb")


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


def smoothstep(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def plate_mesh(name, inset=0.0, swells=True):
    """A rounded rectangle in the side view, facing +x: a cover, swelling from its rim to the middle, or flat."""
    half_y = DEPTH / 2 - inset
    half_z = (HEIGHT - COVER_BOTTOM) / 2 - inset
    mid_z = COVER_BOTTOM + half_z
    nu, nv = 24, 36
    bm = bmesh.new()
    grid = [[None] * (nv + 1) for _ in range(nu + 1)]
    for i in range(nu + 1):
        for j in range(nv + 1):
            u, v = -1 + 2 * i / nu, -1 + 2 * j / nv
            py, pz = u * half_y, v * half_z
            r = CORNERS[(1 if py > 0 else -1, 1 if pz > 0 else -1)] - inset
            ay, az = half_y - r, half_z - r
            qy, qz = max(-ay, min(ay, py)), max(-az, min(az, pz))
            dy, dz = py - qy, pz - qz
            length = math.hypot(dy, dz)
            if length > 0:  # square corner -> quarter disc
                m = max(abs(dy), abs(dz))
                dy, dz = dy / length * m, dz / length * m
                inside = r - math.hypot(dy, dz)
            else:
                inside = r
            py, pz = qy + dy, qz + dz
            edge = min(half_y - abs(py), half_z - abs(pz)) if length == 0 else inside
            swell = math.sin(smoothstep(edge / RIM_WIDTH) * math.pi / 2) if swells else 0
            x = COVER_EDGE_X + (COVER_MID_X - COVER_EDGE_X) * swell if swells else CORE_HALF_X
            grid[i][j] = bm.verts.new((x, py, mid_z + pz))
    for i in range(nu):
        for j in range(nv):
            bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bm.faces[0].normal.x < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    # Weld the corner points the square-to-disc map stacked on top of each other.
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    return mesh


def stand_mesh():
    """The black foot: a low oval."""
    bm = bmesh.new()
    result = bmesh.ops.create_cone(bm, cap_ends=True, segments=48, radius1=1, radius2=1, depth=1)
    bmesh.ops.scale(bm, vec=Vector((THICK / 2 - 0.006, 0.075, STAND_H)), verts=result["verts"])
    bmesh.ops.translate(bm, vec=Vector((0, 0, STAND_H / 2)), verts=result["verts"])
    top = [e for e in bm.edges if all(abs(v.co.z - STAND_H) < 1e-6 for v in e.verts)]
    bmesh.ops.bevel(bm, geom=top, offset=0.008, segments=3, affect="EDGES")
    mesh = bpy.data.meshes.new("Ps5StandMesh")
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    return mesh


def slot_object():
    """The disc slot: a thin dark line low on the front edge."""
    mesh = bpy.data.meshes.new("Ps5SlotMesh")
    bm = bmesh.new()
    result = bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector((0.004, 0.002, 0.12)), verts=result["verts"])
    bmesh.ops.translate(bm, vec=Vector((0, DEPTH / 2 - 0.004, 0.17)), verts=result["verts"])
    bm.to_mesh(mesh)
    bm.free()
    return bpy.data.objects.new("Ps5Slot", mesh)


def logo_object():
    """The PlayStation mark: "PS" in raised letters on the +x cover near its top."""
    curve = bpy.data.curves.new("Ps5LogoCurve", "FONT")
    curve.body = "PS"
    curve.size = 0.022
    curve.extrude = 0.0006
    curve.resolution_u = 2
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    ob = bpy.data.objects.new("Ps5Logo", curve)
    ob.rotation_euler = (math.radians(90), 0, math.radians(90))  # letters on the +x face, upright
    ob.location = (COVER_MID_X - 0.0003, -0.02, HEIGHT - 0.085)
    return ob


def build():
    collection = clear("Ps5")
    cover = plate_mesh("Ps5CoverMesh")
    for side, name in ((1, "Ps5CoverEast"), (-1, "Ps5CoverWest")):
        ob = bpy.data.objects.new(name, cover)
        ob.scale.x = side
        mod = ob.modifiers.new("Solidify", "SOLIDIFY")
        mod.thickness = COVER_THICK
        mod.offset = -1
        collection.objects.link(ob)
    core = bpy.data.objects.new("Ps5Core", plate_mesh("Ps5CoreMesh", inset=0.004, swells=False))
    mod = core.modifiers.new("Solidify", "SOLIDIFY")
    mod.thickness, mod.offset = 2 * CORE_HALF_X, -1
    collection.objects.link(core)
    collection.objects.link(bpy.data.objects.new("Ps5Stand", stand_mesh()))
    collection.objects.link(slot_object())
    collection.objects.link(logo_object())
    bpy.context.view_layer.update()
    return collection


def paint(bm, layer, face_colour):
    for face in bm.faces:
        colour = face_colour(face)
        for loop in face.loops:
            loop[layer] = colour


def export(collection):
    """Joins the parts (modifiers applied) into one object with vertex colours and writes the GLB."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    joined_bm = bmesh.new()
    layer = joined_bm.loops.layers.color.new("Color")
    for ob in collection.objects:
        baked = bpy.data.meshes.new_from_object(ob.evaluated_get(depsgraph))
        baked.transform(ob.matrix_world)
        if ob.matrix_world.determinant() < 0:
            baked.flip_normals()
        part = bmesh.new()
        part.from_mesh(baked)
        part_layer = part.loops.layers.color.new("Color")
        bpy.data.meshes.remove(baked)
        if ob.name.startswith("Ps5Cover"):
            paint(part, part_layer, lambda f: WHITE)
        elif ob.name == "Ps5Logo":
            paint(part, part_layer, lambda f: LOGO)
        elif ob.name == "Ps5Core":
            def core_colour(f):
                n = f.normal
                if n.y > 0.7:
                    return WHITE
                if n.y < -0.7:
                    return GLOW
                return BLACK
            paint(part, part_layer, core_colour)
        else:  # the stand and the slot
            paint(part, part_layer, lambda f: BLACK)
        tmp = bpy.data.meshes.new("Ps5PartTmp")
        part.to_mesh(tmp)
        part.free()
        joined_bm.from_mesh(tmp)
        bpy.data.meshes.remove(tmp)
    joined = bpy.data.meshes.new("Ps5JoinedMesh")
    joined_bm.to_mesh(joined)
    joined_bm.free()
    for poly in joined.polygons:
        poly.use_smooth = True
    joined.color_attributes.active_color = joined.color_attributes["Color"]
    final = bpy.data.objects.new("Ps5", joined)
    bpy.context.scene.collection.objects.link(final)
    bpy.ops.object.select_all(action="DESELECT")
    final.select_set(True)
    bpy.context.view_layer.objects.active = final
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_vertex_color="ACTIVE",
        export_active_vertex_color_when_no_material=True,
        export_materials="NONE",
    )
    size = [round(d, 4) for d in final.dimensions]
    bpy.data.objects.remove(final, do_unlink=True)
    return {"file": OUT, "bytes": os.path.getsize(OUT), "size_m": size}


ps5_collection = build()
EXPORT_RESULT = export(ps5_collection)
