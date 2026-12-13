"""Builds the PlayStation 5 (original disc edition, upright on its stand) in Blender and exports
public/models/ps5.glb (docs/adr/0005-blender-models.md).

Run it inside Blender (the Blender MCP, or Scripting > Run Script). It is repeatable: it clears its own
"Ps5" collection first and leaves everything else in the scene alone.

Real size: 390 mm tall, 104 mm thick, 260 mm deep (Sony). The model's origin is the middle of its base on the
floor and its front (ports, disc slot) faces +Y in Blender, which the glTF export turns into -Z: north in the
app. One mesh, one material in the app; every part carries one plain colour as a custom property "colour",
which becomes vertex colours, because glTF drops Blender's material nodes (ADR 0005).

Proportions are measured from photos of the real console on Wikimedia Commons (front: "PlayStation 5 and
DualSense with transparent background"; sides: "Immagine Playstation 5", "Black and white Playstation 5 base
edition with controller"). The parts, each built and checked on its own:
  covers   two thin white shells, flat along the depth, bowed along the height (full width at the flared top,
           pinched just above the middle, nearly full at the bottom). Each wraps round the front corner into a
           white band across the body's front, thin at the top and widening to the bottom; the west one (right,
           seen from the front) has the disc slot in it
  body     the wide black core between the covers; its top sweeps down to the front in a large arc
  vents    fins on the body's sides behind the front, seen in the gap under the flared cover tops
  ports    USB-A and USB-C with a silver rim, and the power button, on the body's front
  glow     two thin light lines up the body's front edges
  stand    the low black disc foot
  logo     the PlayStation mark (a P with an S lying across its foot) near the east cover's top back corner
"""

import math
import os

import bmesh
import bpy
from mathutils import Matrix, Vector

# Metres. x = thickness, y = depth (front +Y), z = up.
HEIGHT, THICK, DEPTH = 0.39, 0.104, 0.26
STAND_H = 0.018  # the black disc; the covers and the body start on top of it
COVER_THICK = 0.004
COVER_ROUND = 0.003  # radius where a cover turns round the body's front and back corners
REAR_BAND = 0.006  # how far a cover wraps onto the back
OUTLINE_CORNERS = {(1, 1): 0.008, (-1, 1): 0.015, (1, -1): 0.008, (-1, -1): 0.012}  # (front?, top?) -> radius
BODY_HALF_X = 0.034
BODY_FRONT = DEPTH / 2 - COVER_THICK - 0.001
BODY_TOP = 0.362
BODY_TOP_FRONT_RADIUS = 0.05

# Measured in the front photo, scaled so the widest row is 104 mm. t: 0 at the covers' bottom, 1 at the top.
COVER_HALF_WIDTH_MM = [  # (t, the cover's outer face from the middle)
    (0.0, 48.8), (0.07, 48.0), (0.13, 47.6), (0.19, 47.2), (0.24, 46.0), (0.30, 44.7), (0.36, 43.2),
    (0.41, 42.0), (0.47, 41.0), (0.53, 40.3), (0.58, 40.2), (0.64, 40.5), (0.70, 41.1), (0.77, 43.2),
    (0.85, 46.0), (0.92, 48.8), (1.0, 52.0),
]
FRONT_BAND_MM = [  # (t, how wide the white band across the front is, outer edge in)
    (0.0, 18), (0.07, 16), (0.13, 15), (0.24, 12), (0.30, 11), (0.36, 9), (0.47, 7), (0.58, 5), (0.70, 4),
    (0.77, 4), (0.89, 6), (1.0, 6),
]
WAIST_SLANT = 0.12  # the pinch is this fraction of the height higher at the back than at the front
SLOT_Z0, SLOT_Z1, SLOT_WIDTH = 0.03, 0.155, 0.0035  # a disc is 120 mm across

WHITE = (0.80, 0.81, 0.86, 1)  # linear
BLACK = (0.004, 0.004, 0.006, 1)
VENT = (0.0008, 0.0008, 0.001, 1)
SILVER = (0.35, 0.35, 0.35, 1)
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


def lookup(table, t):
    """Straight-line reading between the measured rows of a (t, mm) table, in metres."""
    for (t0, v0), (t1, v1) in zip(table, table[1:]):
        if t <= t1:
            return (v0 + (v1 - v0) * max(0.0, (t - t0) / (t1 - t0))) / 1000
    return table[-1][1] / 1000


def height_fraction(z):
    return (z - STAND_H) / (HEIGHT - STAND_H)


def cover_x(z, y):
    """Where a cover's outer face lies at height z and depth y. The pinch runs on a slant, higher at the back
    than at the front (the diagonal sweep across the covers in the side photos)."""
    slant = WAIST_SLANT * (y / DEPTH)
    return lookup(COVER_HALF_WIDTH_MM, height_fraction(z) + slant)


def corner_trim(z, front):
    """How far the side outline's rounded corners pull a cover's front or back edge in at height z."""
    trims = []
    for is_top, distance in ((True, HEIGHT - z), (False, z - STAND_H)):
        r = OUTLINE_CORNERS[(1 if front else -1, 1 if is_top else -1)]
        if distance < r:
            trims.append(r - math.sqrt(r * r - (r - max(0.0, distance)) ** 2))
    return max(trims, default=0.0)


def arc(cx, cy, r, a0, a1, n):
    return [(cx + r * math.cos(a0 + (a1 - a0) * k / n), cy + r * math.sin(a0 + (a1 - a0) * k / n)) for k in range(n + 1)]


def cover_section(z):
    """One horizontal slice of a cover facing +x, back to front: its rear band, round the back corner, along the
    side, round the front corner and in across the front to the band's inner edge."""
    t = height_fraction(z)
    band = lookup(FRONT_BAND_MM, t)
    yb = -DEPTH / 2 + corner_trim(z, front=False)
    yf = DEPTH / 2 - corner_trim(z, front=True)
    r = COVER_ROUND
    f = cover_x(z, yb)
    rear = [(f - REAR_BAND + (REAR_BAND - r) * k / 2, yb) for k in range(2)]
    back_arc = arc(f - r, yb + r, r, -math.pi / 2, 0, 4)
    side = [(cover_x(z, y), y) for y in (yb + r + (yf - yb - 2 * r) * k / 16 for k in range(1, 16))]
    f = cover_x(z, yf)
    front_arc = arc(f - r, yf - r, r, 0, math.pi / 2, 4)
    inner = min(f - band, f - r - 0.001)  # the band always reaches past the corner's curve
    front = [(f - r - (f - r - inner) * k / 6, yf) for k in range(1, 7)]
    return rear + back_arc + side + front_arc + front


def cover_mesh(name):
    rows = 48
    bm = bmesh.new()
    grid = []
    for j in range(rows + 1):
        z = STAND_H + (HEIGHT - STAND_H) * j / rows
        grid.append([bm.verts.new((x, y, z)) for x, y in cover_section(z)])
    for j in range(rows):
        for i in range(len(grid[j]) - 1):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    bm.faces.ensure_lookup_table()
    side_face = bm.faces[(rows // 2) * (len(grid[0]) - 1) + 20]
    if side_face.normal.x < 0:  # outward, so the solidify thickens it inwards
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return finish(name, bm)


def finish(name, bm, smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = smooth
    return mesh


def boxes_mesh(name, boxes):
    """Axis-aligned boxes, each (size, centre), as one mesh."""
    bm = bmesh.new()
    for size, centre in boxes:
        result = bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=Vector(size), verts=result["verts"])
        bmesh.ops.translate(bm, vec=Vector(centre), verts=result["verts"])
    return finish(name, bm, smooth=False)


def body_mesh():
    """The black core: its side outline (rounded, the top sweeping down to the front) pushed through its width."""
    y0, y1, z0, z1 = -DEPTH / 2 + 0.004, BODY_FRONT, STAND_H, BODY_TOP
    big, small, back = BODY_TOP_FRONT_RADIUS, 0.006, 0.012
    outline = (
        arc(y1 - small, z0 + small, small, -math.pi / 2, 0, 3)
        + arc(y1 - big, z1 - big, big, 0, math.pi / 2, 12)
        + arc(y0 + back, z1 - back, back, math.pi / 2, math.pi, 4)
        + arc(y0 + small, z0 + small, small, math.pi, 3 * math.pi / 2, 3)
    )
    bm = bmesh.new()
    face = bm.faces.new([bm.verts.new((-BODY_HALF_X, y, z)) for y, z in outline])
    extruded = bmesh.ops.extrude_face_region(bm, geom=[face])
    moved = [v for v in extruded["geom"] if isinstance(v, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=Vector((2 * BODY_HALF_X, 0, 0)), verts=moved)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    rims = [e for e in bm.edges if all(abs(abs(v.co.x) - BODY_HALF_X) < 1e-6 for v in e.verts) and abs(e.verts[0].co.x - e.verts[1].co.x) < 1e-6]
    bmesh.ops.bevel(bm, geom=rims, offset=0.004, segments=2, affect="EDGES")
    return finish("Ps5BodyMesh", bm)


def vents_mesh():
    """Fins down the body's sides just behind the front, high up, where the flared covers leave a gap."""
    fins = []
    for side in (1, -1):
        for k in range(15):  # below where the body's top starts curving down at the front
            fins.append(((0.0014, 0.032, 0.0022), (side * (BODY_HALF_X + 0.0006), BODY_FRONT - 0.022, 0.20 + 0.0075 * k)))
    return boxes_mesh("Ps5VentsMesh", fins)


def ports_meshes():
    """USB-A above USB-C on the body's front: a silver rim with a black opening in it."""
    y = BODY_FRONT
    rims, holes = [], []
    for z, (rw, rh), (hw, hh) in ((0.178, (0.0145, 0.0065), (0.0125, 0.0045)), (0.162, (0.0100, 0.0040), (0.0080, 0.0022))):
        rims.append(((rw, 0.0016, rh), (0, y + 0.0004, z)))
        holes.append(((hw, 0.0022, hh), (0, y + 0.0006, z)))
    return boxes_mesh("Ps5RimsMesh", rims), boxes_mesh("Ps5HolesMesh", holes)


def button_mesh():
    """The power button: a small silver dot under the ports."""
    bm = bmesh.new()
    result = bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=0.003, radius2=0.003, depth=0.0016)
    bmesh.ops.rotate(bm, verts=result["verts"], cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, "X"))
    bmesh.ops.translate(bm, vec=Vector((0, BODY_FRONT + 0.0004, 0.142)), verts=result["verts"])
    return finish("Ps5ButtonMesh", bm)


def glow_mesh():
    """Two thin light lines up the body's front edges, above where the covers' bands reach across."""
    z0, z1 = 0.19, BODY_TOP - BODY_TOP_FRONT_RADIUS
    x = BODY_HALF_X - 0.003
    return boxes_mesh(
        "Ps5GlowMesh", [((0.0012, 0.0012, z1 - z0), (side * x, BODY_FRONT + 0.0003, (z0 + z1) / 2)) for side in (1, -1)]
    )


def stand_mesh():
    """The black foot: a low disc, as wide as the console and a little deeper."""
    bm = bmesh.new()
    result = bmesh.ops.create_cone(bm, cap_ends=True, segments=48, radius1=1, radius2=1, depth=1)
    bmesh.ops.scale(bm, vec=Vector((THICK / 2, 0.062, STAND_H)), verts=result["verts"])
    bmesh.ops.translate(bm, vec=Vector((0, 0, STAND_H / 2)), verts=result["verts"])
    top = [e for e in bm.edges if all(abs(v.co.z - STAND_H) < 1e-6 for v in e.verts)]
    bmesh.ops.bevel(bm, geom=top, offset=0.006, segments=3, affect="EDGES")
    return finish("Ps5StandMesh", bm)


def letter(name, body):
    """A raised letter of the PlayStation mark."""
    curve = bpy.data.curves.new(name, "FONT")
    curve.body = body
    curve.size = 0.018
    curve.extrude = 0.0006
    curve.resolution_u = 2
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    return curve


def add(collection, name, data, colour):
    ob = bpy.data.objects.new(name, data)
    ob["colour"] = list(colour)
    collection.objects.link(ob)
    return ob


def build():
    collection = clear("Ps5")
    for side, name in ((1, "Ps5CoverEast"), (-1, "Ps5CoverWest")):
        ob = add(collection, name, cover_mesh(name + "Mesh"), WHITE)
        ob.scale.x = side
        mod = ob.modifiers.new("Solidify", "SOLIDIFY")
        mod.thickness, mod.offset = COVER_THICK, -1
    # The disc slot, upright in the west cover's front band, 3 mm in from the band's inner edge where the band is
    # narrowest (the slot's top), so it is a slot all the way down and not a notch in the band's edge.
    slot_z = (SLOT_Z0 + SLOT_Z1) / 2
    inner = cover_x(SLOT_Z1, DEPTH / 2) - lookup(FRONT_BAND_MM, height_fraction(SLOT_Z1)) + 0.003
    cutter_mesh = boxes_mesh("Ps5SlotCutterMesh", [((SLOT_WIDTH, 0.02, SLOT_Z1 - SLOT_Z0), (0, 0, 0))])
    cutter = add(collection, "Ps5SlotCutter", cutter_mesh, BLACK)
    cutter.location = (-inner, DEPTH / 2, slot_z)
    cutter.display_type = "WIRE"
    cutter["export"] = False
    mod = collection.objects["Ps5CoverWest"].modifiers.new("Slot", "BOOLEAN")
    mod.operation, mod.object = "DIFFERENCE", cutter
    add(collection, "Ps5Body", body_mesh(), BLACK)
    add(collection, "Ps5Vents", vents_mesh(), VENT)
    rims, holes = ports_meshes()
    add(collection, "Ps5PortRims", rims, SILVER)
    add(collection, "Ps5PortHoles", holes, VENT)
    add(collection, "Ps5Button", button_mesh(), SILVER)
    add(collection, "Ps5Glow", glow_mesh(), GLOW)
    add(collection, "Ps5Stand", stand_mesh(), BLACK)
    # The PlayStation mark near the east cover's top back corner: an upright P with an S lying flat across its
    # foot. Letters on the +x face, upright; (y, z, S's squash) offsets from the mark's middle.
    mark_y, mark_z = -DEPTH / 2 + 0.03, 0.36
    for body, dy, dz, squash in (("P", 0.0, 0.003, 1.0), ("S", 0.002, -0.004, 0.4)):
        ob = add(collection, "Ps5Logo" + body, letter("Ps5Logo" + body + "Curve", body), LOGO)
        ob.rotation_euler = (math.radians(90), 0, math.radians(90))
        ob.scale = (1.4 if squash < 1 else 1.0, squash, 1.0)
        ob.location = (cover_x(mark_z + dz, mark_y + dy) + 0.0001, mark_y + dy, mark_z + dz)
    bpy.context.view_layer.update()
    return collection


def paint(bm, layer, colour):
    for face in bm.faces:
        for loop in face.loops:
            loop[layer] = colour


def export(collection):
    """Joins the parts (modifiers applied) into one object with vertex colours and writes the GLB."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    joined_bm = bmesh.new()
    joined_bm.loops.layers.color.new("Color")
    for ob in collection.objects:
        if ob.get("export") is False:
            continue
        baked = bpy.data.meshes.new_from_object(ob.evaluated_get(depsgraph))
        baked.transform(ob.matrix_world)
        if ob.matrix_world.determinant() < 0:
            baked.flip_normals()
        part = bmesh.new()
        part.from_mesh(baked)
        paint(part, part.loops.layers.color.new("Color"), tuple(ob["colour"]))
        bpy.data.meshes.remove(baked)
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
