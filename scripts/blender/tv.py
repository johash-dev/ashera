"""Builds the Fuji 55" 4K UHD Google Smart TV (55FU-SG19) in Blender and exports public/models/tv.glb (ADR 0005).

Run it inside Blender (the Blender MCP, or Scripting > Run Script). It is repeatable: it clears its own "Tv"
collection first and leaves everything else in the scene alone.

Measured from the product's front photo (545 px across = 48.4 in, so about 11.3 px per inch):
- a thin flat black frame, 0.44 in at the sides and top, a slightly deeper 0.6 in chin at the bottom, the
  screen set a hair inside it;
- a small half-round sensor bump hanging under the middle of the chin;
- two feet near the far ends, 2.5 in tall, each an upside-down V of flat legs (see FOOT_*);
- a thin panel with a thicker housing on the lower back, its top sloping into the panel.

Sizes are in metres (1 in = 0.0254 m). The model's origin is the middle of its base on the floor and its screen
faces +Y in Blender, which the glTF export turns into -Z: north in the app. The GLB keeps one material (the app
makes its own); the screen's glossy preview material exists only in Blender.
"""

import math
import os

import bmesh
import bpy
from mathutils import Matrix

IN = 0.0254
WIDTH, PANEL_HEIGHT, FOOT_HEIGHT = 48.4 * IN, 28.2 * IN, 2.5 * IN
SIDE_BORDER, BOTTOM_BORDER = 0.44 * IN, 0.6 * IN
SCREEN_RECESS = 0.06 * IN
PANEL_FRONT = 1.6 * IN  # the screen face, in front of the feet's middle (+Y)
PANEL_DEPTH = 0.45 * IN  # the thin panel, full width and height
# The housing on the lower back, seen from the side (forward, up from the panel's bottom), back to front.
HOUSING_WIDTH = 0.82 * WIDTH
HOUSING_PROFILE = [
    (PANEL_FRONT - PANEL_DEPTH, 1.2 * IN),
    (PANEL_FRONT - PANEL_DEPTH - 2.4 * IN, 2.2 * IN),
    (PANEL_FRONT - PANEL_DEPTH - 2.4 * IN, 0.52 * PANEL_HEIGHT),
    (PANEL_FRONT - PANEL_DEPTH, 0.7 * PANEL_HEIGHT),
]
SENSOR_RADIUS, SENSOR_DEPTH = 0.9 * IN, 0.35 * IN
# Each foot is an upside-down V (the owner's angled photo): a small block under the panel, near its end, with
# two flat legs sloping down to the stand, one forward and one back, both splayed outward (a V seen from above).
# From the front (the product photo) they line up as one leg leaning out to a tip 1.1 in from the end.
FOOT_HUB_INSET = 3.2 * IN  # the block's middle, in from the panel's end
FOOT_HUB = (1.3 * IN, 1.1 * IN, 0.85 * IN)  # its width, depth and height; its top slots 0.1 in into the panel
FOOT_YAW = math.radians(25)  # how far each leg turns outward from straight front-to-back
FOOT_REACH = 5.0 * IN  # each leg's reach from the block's middle, measured along the stand
FOOT_LEG_WIDTH, FOOT_LEG_THICKNESS = 1.3 * IN, 0.55 * IN

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(REPO, "public", "models", "tv.glb")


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


def box(bm, x0, x1, y0, y1, z0, z1):
    """An axis-aligned box; returns its front (+Y) face."""
    made = bmesh.ops.create_cube(bm, size=1.0)
    for v in made["verts"]:
        v.co.x = x1 if v.co.x > 0 else x0
        v.co.y = y1 if v.co.y > 0 else y0
        v.co.z = z1 if v.co.z > 0 else z0
    return max({f for v in made["verts"] for f in v.link_faces}, key=lambda f: f.normal.y)


def prism(bm, points, axis, start, end):
    """A flat outline extruded along one axis: `points` are the other two coordinates in order (x: (y, z), y: (x, z))."""
    to_3d = {"x": lambda a, b, t: (t, a, b), "y": lambda a, b, t: (a, t, b)}[axis]
    face = bm.faces.new([bm.verts.new(to_3d(a, b, start)) for (a, b) in points])
    extruded = bmesh.ops.extrude_face_region(bm, geom=[face])
    moved = [g for g in extruded["geom"] if isinstance(g, bmesh.types.BMVert)]
    shift = end - start
    bmesh.ops.translate(bm, vec=(shift, 0, 0) if axis == "x" else (0, shift, 0), verts=moved)


def panel(bm):
    """The thin panel: frame with the screen set in (material 1), and the chin a little deeper than the sides."""
    z0 = FOOT_HEIGHT
    front = box(bm, -WIDTH / 2, WIDTH / 2, PANEL_FRONT - PANEL_DEPTH, PANEL_FRONT, z0, z0 + PANEL_HEIGHT)
    bmesh.ops.inset_region(bm, faces=[front], thickness=SIDE_BORDER, depth=-SCREEN_RECESS)
    for v in front.verts:  # `front` is now the screen; its bottom edge rises, so the chin is deeper
        if v.co.z < z0 + 2 * SIDE_BORDER:
            v.co.z += BOTTOM_BORDER - SIDE_BORDER
    front.material_index = 1


def housing(bm):
    profile = [(y, FOOT_HEIGHT + z) for (y, z) in HOUSING_PROFILE]
    prism(bm, profile, "x", -HOUSING_WIDTH / 2, HOUSING_WIDTH / 2)


def sensor(bm):
    """The half-round sensor bump under the middle of the chin, its front a hair behind the frame's."""
    steps = 12
    angles = [math.pi + math.pi * k / steps for k in range(steps + 1)]
    arc = [(SENSOR_RADIUS * math.cos(a), FOOT_HEIGHT + 0.45 * SENSOR_RADIUS * math.sin(a)) for a in angles]
    lip = FOOT_HEIGHT + 0.05 * IN  # tucked into the chin
    outline = arc + [(SENSOR_RADIUS, lip), (-SENSOR_RADIUS, lip)]
    prism(bm, outline, "y", PANEL_FRONT - 0.05 * IN - SENSOR_DEPTH, PANEL_FRONT - 0.05 * IN)


def foot(bm, side):
    """One foot: the block under the panel and its two legs, mirrored for the east and west ends."""
    hub_x = side * (WIDTH / 2 - FOOT_HUB_INSET)
    hub_y = PANEL_FRONT - PANEL_DEPTH / 2
    w, d, h = FOOT_HUB
    top = FOOT_HEIGHT + 0.1 * IN
    box(bm, hub_x - w / 2, hub_x + w / 2, hub_y - d / 2, hub_y + d / 2, top - h, top)
    for forward in (1, -1):
        # Plan direction of the leg: both legs splay outward, so from the front they hide one behind the other.
        dx, dy = side * math.sin(FOOT_YAW), forward * math.cos(FOOT_YAW)
        px, py = -dy, dx  # across the leg
        ends = (  # (distance along the leg, bottom, top)
            (0.3 * IN, FOOT_HEIGHT - 0.65 * IN, FOOT_HEIGHT - 0.1 * IN),
            (FOOT_REACH, 0.0, FOOT_LEG_THICKNESS),
        )
        verts = [
            bm.verts.new((hub_x + dx * t + px * a, hub_y + dy * t + py * a, z))
            for (t, z0, z1) in ends
            for a in (-FOOT_LEG_WIDTH / 2, FOOT_LEG_WIDTH / 2)
            for z in (z0, z1)
        ]
        bmesh.ops.convex_hull(bm, input=verts)


def preview_materials():
    """Satin black plastic (the one material exported) and, for Blender previews only, a glossy black screen."""
    def principled(name, colour, roughness, specular):
        mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = colour
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Specular IOR Level"].default_value = specular
        return mat

    return principled("TvBody", (0.006, 0.006, 0.007, 1), 0.55, 0.15), principled("TvScreen", (0.002, 0.002, 0.003, 1), 0.04, 0.5)


def build():
    tv = clear("Tv")
    bm = bmesh.new()
    panel(bm)
    housing(bm)
    sensor(bm)
    for side in (-1, 1):
        foot(bm, side)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("TvMesh")
    bm.to_mesh(mesh)
    bm.free()
    for m in preview_materials():
        mesh.materials.append(m)
    obj = bpy.data.objects.new("Tv", mesh)
    tv.objects.link(obj)
    bevel = obj.modifiers.new("Bevel", "BEVEL")
    bevel.width, bevel.segments, bevel.limit_method, bevel.angle_limit = 0.0015, 2, "ANGLE", math.radians(30)
    return obj


def export(obj):
    """Centres the TV on the floor (middle of its footprint), bakes the bevel into one material and writes the GLB."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    baked = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph))
    ys = [v.co.y for v in baked.vertices]
    baked.transform(Matrix.Translation((0, -(min(ys) + max(ys)) / 2, 0)))
    baked.materials.clear()
    baked.materials.append(bpy.data.materials["TvBody"])
    for poly in baked.polygons:
        poly.material_index = 0
        poly.use_smooth = False
    final = bpy.data.objects.new("TvExport", baked)
    bpy.context.scene.collection.objects.link(final)
    bpy.ops.object.select_all(action="DESELECT")
    final.select_set(True)
    bpy.context.view_layer.objects.active = final
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT, export_format="GLB", use_selection=True, export_yup=True, export_apply=False
    )
    size = [round(d / IN, 2) for d in final.dimensions]
    bpy.data.objects.remove(final, do_unlink=True)
    return {"file": OUT, "bytes": os.path.getsize(OUT), "size_in": size}


EXPORT_RESULT = export(build())
