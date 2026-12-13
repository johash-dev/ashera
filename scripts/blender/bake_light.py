"""Bakes the Room's light into light maps (docs/adr/0007-baked-light.md).

Run by `npm run bake-light` (scripts/bake-light.mjs), not by hand:
    blender -b --factory-startup --python scripts/blender/bake_light.py -- <job.json>

The job names the scene exported from the app (GLB, in feet, every lit mesh carrying `extras.bake` and its light-map
coordinates as its only UVs), the lights to bake and the image size. For each light, alone, Cycles bakes the light
landing on every lit surface (direct and bounced, without the surface's own colour). Its brightness is stored as
v = sqrt(light / scale) in one colour channel of a PNG, three lights per image; the result JSON gives each light's
image, channel and scale.
"""

import json
import math
import sys

import bpy
import numpy as np

CHANNELS = 3
# The brightest light kept without clipping: this share of lit texels is at or below `scale`. Chosen for the look.
SCALE_PERCENTILE = 99.9


def blender_point(point):
    """App (x east, y up, z south) to Blender (x east, y north, z up); the glTF import turns the scene the same way."""
    x, y, z = point
    return (x, -z, y)


def add_light(light, watts):
    if light["kind"] != "panel":
        raise ValueError(f"cannot bake a {light['kind']} light yet: {light['id']}")
    data = bpy.data.lights.new(light["id"], "AREA")
    data.shape = "RECTANGLE"
    data.size, data.size_y = light["size"]
    data.energy = watts
    obj = bpy.data.objects.new(light["id"], data)
    obj.location = blender_point(light["position"])  # an area light shines down (-z) unturned
    bpy.context.scene.collection.objects.link(obj)
    return obj


def bake_one(lit, image, padding):
    for obj in lit:
        for slot in obj.material_slots:
            nodes = slot.material.node_tree.nodes
            node = nodes.get("light-map") or nodes.new("ShaderNodeTexImage")
            node.name = "light-map"
            node.image = image
            nodes.active = node
    bpy.ops.object.select_all(action="DESELECT")
    for obj in lit:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = lit[0]
    bpy.ops.object.bake(
        type="DIFFUSE",
        pass_filter={"DIRECT", "INDIRECT"},
        margin=padding,
        margin_type="EXTEND",
        use_clear=True,
        target="IMAGE_TEXTURES",
    )
    size = image.size[0]
    pixels = np.empty(size * size * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    rgba = pixels.reshape(size * size, 4)
    return 0.2126 * rgba[:, 0] + 0.7152 * rgba[:, 1] + 0.0722 * rgba[:, 2]


def main():
    job = json.load(open(sys.argv[sys.argv.index("--") + 1]))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=job["scene"])
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = job["samples"]
    scene.world = bpy.data.worlds.new("night")
    scene.world.color = (0, 0, 0)

    lit = [obj for obj in scene.objects if obj.type == "MESH" and obj.get("bake")]
    if not lit:
        raise RuntimeError("no lit meshes in the bake scene")
    size = job["size"]
    lights = [add_light(light, job["watts"]) for light in job["lights"]]

    stored = np.zeros((math.ceil(len(lights) / CHANNELS), size * size, CHANNELS), dtype=np.float32)
    baked = []
    for index, (light, obj) in enumerate(zip(job["lights"], lights)):
        for other in lights:
            other.hide_render = other is not obj
        image = bpy.data.images.new(f"bake-{light['id']}", size, size, float_buffer=True, alpha=False)
        luminance = bake_one(lit, image, job["padding"])
        lit_texels = luminance[luminance > 0]
        scale = float(np.percentile(lit_texels, SCALE_PERCENTILE)) if lit_texels.size else 1.0
        image_index, channel = divmod(index, CHANNELS)
        stored[image_index, :, channel] = np.sqrt(np.clip(luminance / scale, 0, 1))
        baked.append({"id": light["id"], "image": image_index, "channel": channel, "scale": scale})

    files = []
    for image_index, channels in enumerate(stored):
        name = f"light-map-{image_index}.png"
        out = bpy.data.images.new(name, size, size, alpha=False)
        out.colorspace_settings.name = "Non-Color"
        rgba = np.ones((size * size, 4), dtype=np.float32)
        rgba[:, :CHANNELS] = channels
        out.pixels.foreach_set(rgba.ravel())
        out.filepath_raw = f"{job['outDir']}/{name}"
        out.file_format = "PNG"
        out.save()
        files.append(name)

    json.dump({"images": files, "lights": baked}, open(job["result"], "w"), indent=2)


main()
