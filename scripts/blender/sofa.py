"""Builds the bouclé sofa in Blender and exports public/models/sofa.glb (docs/specs/boucle-sofa.md).

Run it inside Blender (the Blender MCP, or Scripting > Run Script). It is repeatable: it clears its own
"Sofa" and "SofaStage" collections first and leaves everything else in the scene alone.

Sizes are the Catalog's `sofa` Item in metres (1 ft = 0.3048 m): three seats of 1.9 ft, 2.5 ft high, 3 ft deep.
The model's origin is the middle of its base on the floor and its front faces +Y in Blender, which the glTF
export turns into -Z: north in the app, where the sofa faces the TV.
"""

import math
import os

import bmesh
import bpy
from mathutils import Vector

FT = 0.3048
SEATS = 3
SEAT_W, HEIGHT, DEPTH = 1.9 * FT, 2.5 * FT, 3.0 * FT
SEAT_TOP = 1.5 * FT  # height of the seat cushions
BACK_DEPTH = 0.8 * FT  # how thick the back is, front to back
SEAM = 0.012  # gap between neighbouring seats, in metres
SEAT_DIP = 0.018  # how far the middle of a seat top sinks
FABRIC_TILE = 0.75 * FT  # one fabric texture tile, in metres (the app's bouclé tile)

# Side profile (y = front/back, z = height), clockwise from the back foot, and the round of each corner.
PROFILE = [
    (-DEPTH / 2, 0),
    (DEPTH / 2, 0),
    (DEPTH / 2, SEAT_TOP),
    (-DEPTH / 2 + BACK_DEPTH, SEAT_TOP),
    (-DEPTH / 2 + BACK_DEPTH, HEIGHT),
    (-DEPTH / 2, HEIGHT),
]
CORNER_RADII = [0.02, 0.03, 0.17, 0.07, 0.10, 0.11]

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(REPO, "public", "models", "sofa.glb")


def fillet(points, radii, steps=8):
    """The polygon with each corner replaced by an arc of its radius."""
    out = []
    for i, r in enumerate(radii):
        p = Vector(points[i])
        a, b = Vector(points[i - 1]), Vector(points[(i + 1) % len(points)])
        u, v = (a - p).normalized(), (b - p).normalized()
        angle = math.acos(max(-1, min(1, u.dot(v))))
        t = min(r / math.tan(angle / 2), (a - p).length * 0.49, (b - p).length * 0.49)
        r_eff = t * math.tan(angle / 2)
        centre = p + (u + v).normalized() * (r_eff / math.sin(angle / 2))
        s, e = p + u * t, p + v * t
        a0 = math.atan2(s.y - centre.y, s.x - centre.x)
        sweep = (math.atan2(e.y - centre.y, e.x - centre.x) - a0 + math.pi) % (2 * math.pi) - math.pi
        for k in range(steps + 1):
            q = a0 + sweep * k / steps
            out.append((centre.x + r_eff * math.cos(q), centre.y + r_eff * math.sin(q)))
    return out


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


def seat_mesh():
    """One seat: the side profile extruded across the seat's width, edges rounded, top dipped."""
    bm = bmesh.new()
    x0 = -(SEAT_W - SEAM) / 2
    face = bm.faces.new([bm.verts.new((x0, y, z)) for (y, z) in fillet(PROFILE, CORNER_RADII)])
    extruded = bmesh.ops.extrude_face_region(bm, geom=[face])
    moved = [g for g in extruded["geom"] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=(SEAT_W - SEAM, 0, 0), verts=moved)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    sides = [e for e in bm.edges if abs(e.verts[0].co.x - e.verts[1].co.x) < 1e-6]
    bmesh.ops.bevel(bm, geom=sides, offset=0.035, segments=4, affect="EDGES", profile=0.5)
    half = (SEAT_W - SEAM) / 2
    for v in bm.verts:  # sink the flat of the seat top, most in the middle
        on_top = v.co.z > 0.30 and abs(v.co.z - SEAT_TOP) < 0.02
        if on_top and -DEPTH / 2 + BACK_DEPTH + 0.03 < v.co.y < DEPTH / 2 - 0.17:
            v.co.z -= SEAT_DIP * (1 - (v.co.x / half) ** 2)
    mesh = bpy.data.meshes.new("SofaSeatMesh")
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    return mesh


def fabric():
    """Near-black bouclé: the bump is for Blender previews; the app adds its own (glTF drops procedurals)."""
    mat = bpy.data.materials.get("SofaFabric") or bpy.data.materials.new("SofaFabric")
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    out, bsdf = nodes.new("ShaderNodeOutputMaterial"), nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (0.004, 0.004, 0.005, 1)
    bsdf.inputs["Roughness"].default_value = 0.8
    bsdf.inputs["Sheen Weight"].default_value = 0.35
    bsdf.inputs["Sheen Roughness"].default_value = 0.5
    bsdf.inputs["Sheen Tint"].default_value = (0.08, 0.08, 0.09, 1)
    noise, coord, bump = (nodes.new(n) for n in ("ShaderNodeTexNoise", "ShaderNodeTexCoord", "ShaderNodeBump"))
    noise.inputs["Scale"].default_value = 260
    noise.inputs["Detail"].default_value = 3
    bump.inputs["Strength"].default_value = 0.6
    bump.inputs["Distance"].default_value = 0.01
    links.new(coord.outputs["Object"], noise.inputs["Vector"])
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build():
    sofa = clear("Sofa")
    mesh, mat = seat_mesh(), fabric()
    mesh.materials.append(mat)
    for i in range(SEATS):
        seat = bpy.data.objects.new(f"SofaSeat.{i + 1}", mesh)
        seat.location.x = (i - (SEATS - 1) / 2) * SEAT_W
        sub = seat.modifiers.new("Subsurf", "SUBSURF")
        sub.levels, sub.render_levels = 1, 2
        sofa.objects.link(seat)
    bpy.context.view_layer.update()
    return sofa


def export(sofa):
    """Joins the seats (modifiers applied) into one object with fabric UVs and writes the GLB."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new()
    for seat in sofa.objects:
        baked = bpy.data.meshes.new_from_object(seat.evaluated_get(depsgraph))
        baked.transform(seat.matrix_world)
        bm.from_mesh(baked)
        bpy.data.meshes.remove(baked)
    joined = bpy.data.meshes.new("SofaJoinedMesh")
    bm.to_mesh(joined)
    bm.free()
    joined.materials.append(bpy.data.materials["SofaFabric"])
    for poly in joined.polygons:
        poly.use_smooth = True
    # Fabric UVs: each point's metres across the side it mostly faces, so 1 UV unit is one fabric tile.
    layer = joined.uv_layers.new(name="UVMap")
    for poly in joined.polygons:
        n = poly.normal
        axis = max(range(3), key=lambda k: abs(n[k]))
        a, b = [k for k in range(3) if k != axis]
        for li in poly.loop_indices:
            co = joined.vertices[joined.loops[li].vertex_index].co
            layer.data[li].uv = (co[a] / FABRIC_TILE, co[b] / FABRIC_TILE)
    final = bpy.data.objects.new("Sofa", joined)
    bpy.context.scene.collection.objects.link(final)
    bpy.ops.object.select_all(action="DESELECT")
    final.select_set(True)
    bpy.context.view_layer.objects.active = final
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT, export_format="GLB", use_selection=True, export_yup=True, export_apply=False
    )
    size = [round(d / FT, 3) for d in final.dimensions]
    bpy.data.objects.remove(final, do_unlink=True)
    return {"file": OUT, "bytes": os.path.getsize(OUT), "size_ft": size}


sofa_collection = build()
EXPORT_RESULT = export(sofa_collection)
