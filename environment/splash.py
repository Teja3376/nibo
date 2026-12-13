"""Renders Nibo on a transparent background, for the app icon (see icons.swift).
Run: Blender -b --factory-startup -P splash.py -- NIBO_GLB OUT_PNG [WIDTH_IN_UNITS CENTRE_HEIGHT PIXELS]"""
import bpy, math, sys
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
glb, out = args[:2]
WIDE, HIGH, PX = (float(args[2]), float(args[3]), int(args[4])) if len(args) > 4 else (5.0, 1.55, 768)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=glb)
for o in scene.objects:
    if o.name.startswith(("NiboShut", "Icosphere")): o.hide_render = True

def sun(name, energy, color, rot):
    light = bpy.data.lights.new(name, "SUN"); light.energy = energy; light.color = color
    o = bpy.data.objects.new(name, light); o.rotation_euler = [math.radians(a) for a in rot]; scene.collection.objects.link(o)
sun("warm", 3.0, (1.0, 0.86, 0.68), (55, 15, 25))
sun("fill", 1.2, (0.75, 0.8, 1.0), (75, -35, -60))
sun("rim", 2.5, (1.0, 0.72, 0.42), (-55, 0, 20))
world = scene.world = bpy.data.worlds.new("w"); world.use_nodes = True
next(n for n in world.node_tree.nodes if n.type == "BACKGROUND").inputs["Color"].default_value = (0.12, 0.09, 0.08, 1)

cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); scene.collection.objects.link(cam); scene.camera = cam
cam.data.type = "ORTHO"; cam.data.ortho_scale = WIDE
cam.location = (0, -12, HIGH); cam.rotation_euler = (math.radians(90), 0, 0)
r = scene.render
r.engine = "BLENDER_EEVEE_NEXT"; r.film_transparent = True
r.resolution_x = r.resolution_y = PX
r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"
r.filepath = out
bpy.ops.render.render(write_still=True)
