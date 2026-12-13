"""Builds the space game's models (ship, planets, asteroids) and exports them.
Run: Blender -b --factory-startup -P space.py -- OUT_DIR APP_SRC_DIR [PREVIEW_DIR]
Blender axes: z up, and the ship's nose points to -y, the way Nibo faces."""
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, noise

args = sys.argv[sys.argv.index("--") + 1:]
OUT, APP = args[0], args[1]
PREVIEW = args[2] if len(args) > 2 else None
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def lin(h):
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)

def mat(name, color=None, rough=0.5, metal=0.0, glow=0.0):
    """A flat colour, or (color=None) the mesh's painted vertex colours."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if color:
        p.inputs["Base Color"].default_value = lin(color)
        if glow:
            p.inputs["Emission Color"].default_value = lin(color)
            p.inputs["Emission Strength"].default_value = glow
    else:
        a = m.node_tree.nodes.new("ShaderNodeVertexColor"); a.layer_name = "Col"
        m.node_tree.links.new(a.outputs["Color"], p.inputs["Base Color"])
    return m

HULL = mat("hull", "e9e4da", 0.35, 0.15)
TRIM = mat("trim", "ffc46b", 0.35, 0.3)          # the app's accent colour
DARK = mat("dark", "2b3242", 0.6, 0.4)
GLOW = mat("glow", "6fe3c4", 0.4, glow=3.0)      # the app's listening colour
PAINT = mat("paint", rough=0.9)
RING = mat("ring", "d9c7a3", 0.8)

def obj(name, bm, material, smooth=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(material)
    for f in me.polygons: f.use_smooth = smooth
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o)
    return o

def lathe(name, profile, material, seg=48, sx=1.0, sy=1.0):
    """Spins (radius, height) pairs round the z axis."""
    bm = bmesh.new()
    rings = [[bm.verts.new((r * math.cos(a) * sx, r * math.sin(a) * sy, z))
              for a in (2 * math.pi * i / seg for i in range(seg))] for r, z in profile]
    for low, high in zip(rings, rings[1:]):
        for i in range(seg):
            bm.faces.new((low[i], low[(i + 1) % seg], high[(i + 1) % seg], high[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj(name, bm, material)

def ball(name, at, radius, material, scale=(1, 1, 1), sub=3):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=radius)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(at) @ Matrix.Diagonal((*scale, 1)), verts=bm.verts)
    return obj(name, bm, material)

def join(name, parts):
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    parts[0].name = parts[0].data.name = name
    return parts[0]

# ---- ship: an open tub Nibo stands in, long axis along y ----
LONG = 1.22
ship = [
    lathe("tub", [(0.02, -0.55), (0.9, -0.5), (1.65, -0.22), (2.02, 0.18), (2.05, 0.42), (1.9, 0.62)], HULL, sy=LONG),
    lathe("inside", [(1.72, 0.62), (1.55, 0.2), (1.1, -0.12), (0.02, -0.18)], DARK, sy=LONG),
    lathe("rim", [(1.9, 0.62), (1.92, 0.74), (1.82, 0.8), (1.72, 0.74), (1.72, 0.62)], TRIM, sy=LONG),
    lathe("belt", [(2.03, 0.2), (2.14, 0.25), (2.15, 0.35), (2.05, 0.41)], TRIM, sy=LONG),
    ball("nose", (0, -2.35, 0.22), 0.42, TRIM, (0.8, 1.5, 0.55)),
    ball("lamp", (0, -2.93, 0.24), 0.13, GLOW),
]
for side in (-1, 1):
    # swept wing
    bm = bmesh.new()
    flat = [(1.8, -0.5), (3.25, 0.95), (3.3, 1.65), (1.75, 1.35)]
    verts = [bm.verts.new((side * x, y, z)) for z in (0.14, 0.28) for x, y in flat]
    for f in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
        bm.faces.new([verts[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.05, segments=2, affect="EDGES", profile=0.5)
    ship.append(obj("wing", bm, HULL, smooth=False))
    ship.append(ball("tip", (side * 3.27, 1.3, 0.21), 0.16, GLOW, (0.8, 2.2, 0.8), 2))
    # engine pod, lathed on z then laid along y
    for name, profile, material in (
        ("pod", [(0.02, -0.85), (0.28, -0.75), (0.42, -0.3), (0.42, 0.55), (0.34, 0.75)], HULL),
        ("nozzle", [(0.34, 0.75), (0.4, 0.98), (0.31, 0.98), (0.26, 0.8)], DARK),
        ("flame", [(0.26, 0.8), (0.2, 0.96), (0.02, 1.12)], GLOW),
    ):
        part = lathe(name, profile, material, seg=24)
        part.data.transform(Matrix.Translation((side * 1.15, 1.95, -0.08)) @ Matrix.Rotation(-math.pi / 2, 4, "X"))
        ship.append(part)
ship = join("Ship", ship)

# ---- planets and asteroids: painted by vertex colour ----
def paint(o, colour_at):
    layer = o.data.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    for i, v in enumerate(o.data.vertices):
        layer.data[i].color = colour_at(v.co.copy())

def blend(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(x + (y - x) * t for x, y in zip(a, b))

def planet(name, colour_at):
    o = ball(name, (0, 0, 0), 1.0, PAINT, sub=5)
    paint(o, colour_at)
    return o

sea, deep, land, snow = lin("3f8fd0"), lin("1f4f8f"), lin("5fae6a"), lin("f1f5f7")
def ocean(p):
    n = noise.fractal(p * 1.7 + Vector((3.1, 0, 0)), 0.9, 2.1, 5)
    if abs(p.z) > 0.86 + n * 0.05: return snow
    return blend(land, lin("8c9a52"), n) if n > 0.12 else blend(sea, deep, -n * 2)
planet("PlanetOcean", ocean)

bands = [lin(h) for h in ("e8a25c", "c96f45", "f2d3a0", "a9503c", "e8b977")]
def banded(p):
    t = (p.z + 1) * 4.5 + noise.fractal(p * 2.2, 1.0, 2.0, 4) * 0.7
    i = int(math.floor(t))
    return blend(bands[i % 5], bands[(i + 1) % 5], (t - i - 0.75) * 4)
planet("PlanetBanded", banded)

def violet(p):
    return blend(lin("6d5aa8"), lin("b9a7e0"), 0.5 + noise.fractal(Vector((p.x, p.y, p.z * 4)), 1.0, 2.0, 4) * 0.9)
ringed = planet("PlanetRinged", violet)
bm = bmesh.new()
circles = [[bm.verts.new((r * math.cos(a), r * math.sin(a), 0)) for a in (2 * math.pi * i / 64 for i in range(64))] for r in (1.35, 1.85)]
for i in range(64):
    bm.faces.new((circles[0][i], circles[0][(i + 1) % 64], circles[1][(i + 1) % 64], circles[1][i]))
ring = obj("ring", bm, RING)
ring.data.transform(Matrix.Rotation(0.35, 4, "X"))
RING.use_backface_culling = False
join("PlanetRinged", [ringed, ring])

for k in range(3):
    o = ball(f"Rock{k + 1}", (0, 0, 0), 1.0, PAINT, sub=3)
    shift = Vector((k * 5.3, 1.7, 0))
    for v in o.data.vertices:
        v.co *= 1 + noise.fractal(v.co * 1.3 + shift, 0.8, 2.0, 4) * 0.55
    # fit inside a unit ball, so the game can use one hit radius for every rock
    reach = max(v.co.length for v in o.data.vertices)
    for v in o.data.vertices: v.co /= reach
    for f in o.data.polygons: f.use_smooth = False
    paint(o, lambda p: blend(lin("6a5d55"), lin("a89888"), 0.5 + noise.noise(p * 3.5 + shift) * 1.2))

names = ["Ship", "PlanetOcean", "PlanetBanded", "PlanetRinged", "Rock1", "Rock2", "Rock3"]
assert sorted(o.name for o in scene.objects) == sorted(names), [o.name for o in scene.objects]
tris = {n: sum(len(p.vertices) - 2 for p in scene.objects[n].data.polygons) for n in names}
assert sum(tris.values()) < 80_000, tris  # shares the app's triangle budget with Nibo

bpy.ops.export_scene.gltf(filepath=os.path.join(APP, "space.glb"), export_format="GLB", export_yup=True,
                          export_normals=True, export_materials="EXPORT", export_texcoords=False)

# ---- lay everything out as a scene, for the .blend and the preview ----
for name, at, size in (("PlanetRinged", (-17, 24, 1.5), 2.6), ("PlanetOcean", (3.5, 20, 2.4), 2.4),
                       ("PlanetBanded", (-7, 36, 3), 3.4), ("Rock1", (-5, 3, 2.6), 0.8),
                       ("Rock2", (5.2, 1, -0.8), 0.6), ("Rock3", (-3.8, -1.5, -1.2), 0.4)):
    o = scene.objects[name]; o.location = at; o.scale = (size,) * 3

stars = bmesh.new()
for _ in range(700):
    d = Vector((random.uniform(-1, 1), random.uniform(0.2, 1), random.uniform(-0.8, 1))).normalized() * 60
    bmesh.ops.create_icosphere(stars, subdivisions=1, radius=random.uniform(0.03, 0.12), matrix=Matrix.Translation(d))
obj("Stars", stars, mat("star", "f4f1ea", glow=2.0))

world = scene.world = bpy.data.worlds.new("space"); world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs["Color"].default_value = lin("0b0d1c")
for name, energy, color, rot in (("sun", 3.2, (1.0, 0.95, 0.88), (50, 20, 30)), ("fill", 1.1, (0.55, 0.65, 1.0), (70, -40, -110))):
    light = bpy.data.lights.new(name, "SUN"); light.energy = energy; light.color = color
    o = bpy.data.objects.new(name, light); o.rotation_euler = [math.radians(a) for a in rot]; scene.collection.objects.link(o)

cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera")); scene.collection.objects.link(cam)
cam.data.lens = 40
cam.location = (6.5, -13, 6)
cam.rotation_euler = (Vector((0, 2, 1.2)) - cam.location).to_track_quat("-Z", "Y").to_euler()
scene.camera = cam
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "space.blend"), copy=True)
print("SPACE triangles", tris)

if PREVIEW:
    before = set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(APP, "nibo.glb"))  # preview only: shows the fit
    for o in set(scene.objects) - before:
        if o.name.startswith(("NiboShut", "Icosphere")): o.hide_render = True
    scene.render.engine = "BLENDER_EEVEE_NEXT"
    scene.render.resolution_x, scene.render.resolution_y = 1200, 800
    scene.render.filepath = os.path.join(PREVIEW, "space.png")
    bpy.ops.render.render(write_still=True)
