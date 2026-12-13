"""Builds Nibo's room, bakes one lightmap per light source and exports it.
Run: Blender -b --factory-startup -P room.py -- OUT_DIR APP_SRC_DIR [bake_px samples]
Three.js axes are used below (x right, y up, z toward the camera); B() converts to Blender."""
import bpy, bmesh, math, random, sys, os
import numpy as np
from mathutils import Vector, Matrix, noise, Euler

args = sys.argv[sys.argv.index("--") + 1:]
OUT, APP = args[0], args[1]
PX, SAMPLES = (int(args[2]), int(args[3])) if len(args) > 3 else (2048, 32)
random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def lin(h):
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)

def B(x, y, z):
    return Vector((x, -z, y))

cols = {}
def col(name):
    if name not in cols:
        cols[name] = bpy.data.collections.new(name); scene.collection.children.link(cols[name])
    return cols[name]

# kind: 0 matte, 1 wood grain, 2 woven fabric, 3 satin
PAINT = {}
def mat(color, kind=0):
    key = (color, kind)
    if key not in PAINT:
        m = bpy.data.materials.new(f"paint_{color}_{kind}"); m.use_nodes = True
        p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        p.inputs["Base Color"].default_value = lin(color)
        p.inputs["Roughness"].default_value = (0.9, 0.55, 0.95, 0.3)[kind]
        m["color"], m["kind"] = color, kind
        PAINT[key] = m
    return PAINT[key]

def obj(name, bm, material, group, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    for p in me.polygons:
        p.use_smooth = smooth
    me.materials.append(material)
    o = bpy.data.objects.new(name, me); col(group).objects.link(o)
    return o

def place(o, x, y, z, ry=0, rx=0, rz=0):
    o.location = B(x, y, z)
    o.rotation_euler = Euler((rx, -rz, ry), "XYZ")
    return o

def box(name, w, h, d, at, material, group, bevel=0.015, ry=0, rx=0, rz=0, seg=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, min(w, h, d) * 0.45), segments=seg, affect="EDGES", profile=0.6)
    o = obj(name, bm, material, group)
    return place(o, *at, ry=ry, rx=rx, rz=rz)

def soft(name, w, h, d, at, material, group, puff=0.5, wrinkle=0.0, ry=0, rx=0, rz=0, cuts=10):
    """Upholstery: a subdivided box, rounded and gently puffed."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2)
    bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=cuts, use_grid_fill=True)
    for v in bm.verts:
        p = v.co.copy()
        s = Vector((p.x * math.sqrt(max(0, 1 - p.y * p.y / 2 - p.z * p.z / 2 + p.y * p.y * p.z * p.z / 3)),
                    p.y * math.sqrt(max(0, 1 - p.z * p.z / 2 - p.x * p.x / 2 + p.z * p.z * p.x * p.x / 3)),
                    p.z * math.sqrt(max(0, 1 - p.x * p.x / 2 - p.y * p.y / 2 + p.x * p.x * p.y * p.y / 3))))
        q = p.lerp(s, puff * 0.55)
        crown = (1 - p.x * p.x) * (1 - p.y * p.y)
        if abs(p.z) > 0.99:
            q.z += math.copysign(0.18 * puff * crown, p.z)
        v.co = Vector((q.x * w / 2, q.y * d / 2, q.z * h / 2))
        if wrinkle and p.z > 0.3:
            v.co.z += wrinkle * (noise.noise(Vector((v.co.x * 5.5, v.co.y * 3.0, 1.7))) + 0.5 * noise.noise(v.co * 11))
    o = obj(name, bm, material, group)
    return place(o, *at, ry=ry, rx=rx, rz=rz)

def cyl(name, r1, r2, h, at, material, group, seg=24, caps=True, ry=0, rx=0, rz=0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=caps, segments=seg, radius1=r2, radius2=r1, depth=h)
    o = obj(name, bm, material, group)
    return place(o, *at, ry=ry, rx=rx, rz=rz)

def ball(name, r, at, material, group, scale=(1, 1, 1), sub=2, ry=0, rx=0, rz=0):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    bmesh.ops.scale(bm, vec=(scale[0], scale[2], scale[1]), verts=bm.verts)
    o = obj(name, bm, material, group)
    return place(o, *at, ry=ry, rx=rx, rz=rz)

# ---------------------------------------------------------------- architecture
A, F, D_ = "Architecture", "Furniture", "Decor"
W, BACK, FRONT, H = 2.55, -2.7, 6.8, 5.6
WALL, TRIM = mat("D9CBB8"), mat("F1EADF", 3)
WOOD, WOOD_D, WOOD_L = mat("9A6B45", 1), mat("5E3F2B", 1), mat("C69C72", 1)
CREAM, BEIGE, TERRA, SAGE, NAVY = mat("EFE4D2", 2), mat("CDB596", 2), mat("B4654A", 2), mat("8A9A7B", 2), mat("46556B", 2)
BRASS, DARK, WHITE = mat("B08D57", 3), mat("26262A", 3), mat("F4F0E8", 3)
LEAF, POT = mat("4E7A4A"), mat("C07D5C", 3)

# plank floor
x = -W
i = 0
while x < W - 0.01:
    wdt = min(0.34, W - x)
    z = BACK - (i * 0.67) % 1.4
    while z < FRONT:
        ln = 1.4
        z0, z1 = max(z, BACK), min(z + ln, FRONT)
        if z1 - z0 > 0.05:
            box("plank", wdt - 0.006, 0.05, z1 - z0 - 0.006, (x + wdt / 2, -0.025, (z0 + z1) / 2),
                mat(("A97B52", "9F714A", "B18459")[random.randrange(3)], 1), A, bevel=0.004, seg=1)
        z += ln
    x += wdt; i += 1
box("subfloor", W * 2, 0.02, FRONT - BACK, (0, -0.06, (FRONT + BACK) / 2), WOOD_D, A, bevel=0)

# back wall with a window opening
WX, WY, WW, WH = 0.05, 2.15, 1.55, 1.75
def wall(name, x0, x1, y0, y1, z, material=WALL):
    box(name, x1 - x0, y1 - y0, 0.12, ((x0 + x1) / 2, (y0 + y1) / 2, z - 0.06), material, A, bevel=0)
wall("wall_left_of_window", -W, WX - WW / 2, 0, H, BACK)
wall("wall_right_of_window", WX + WW / 2, W, 0, H, BACK)
wall("wall_under_window", WX - WW / 2, WX + WW / 2, 0, WY - WH / 2, BACK)
wall("wall_over_window", WX - WW / 2, WX + WW / 2, WY + WH / 2, H, BACK)
for s in (-1, 1):
    box("wall_side", 0.12, H, FRONT - BACK, (s * (W + 0.06), H / 2, (FRONT + BACK) / 2), mat("CDBBA6"), A, bevel=0)
    box("skirting", 0.03, 0.12, FRONT - BACK, (s * (W - 0.015), 0.06, (FRONT + BACK) / 2), TRIM, A, bevel=0.006)
box("skirting_back", W * 2, 0.12, 0.03, (0, 0.06, BACK + 0.015), TRIM, A, bevel=0.006)
# ceiling faces downward only, so the camera can look in from above
bm = bmesh.new()
vs = [bm.verts.new(B(x, H, z)) for x, z in ((-W, BACK), (W, BACK), (W, FRONT), (-W, FRONT))]
f = bm.faces.new(vs); bm.normal_update()
if f.normal.z > 0:
    f.normal_flip()
obj("ceiling", bm, mat("E9E0D2"), A, smooth=False)

# window frame and sill
for dx in (-WW / 2, 0, WW / 2):
    box("window_post", 0.07, WH + 0.07, 0.1, (WX + dx, WY, BACK - 0.04), TRIM, A, bevel=0.01)
for dy in (-WH / 2, 0.22, WH / 2):
    box("window_rail", WW + 0.07, 0.07, 0.1, (WX, WY + dy, BACK - 0.04), TRIM, A, bevel=0.01)
box("window_sill", WW + 0.26, 0.06, 0.22, (WX, WY - WH / 2 - 0.04, BACK + 0.05), WOOD_L, A, bevel=0.012)

def curtain(name, x0, x1, group):
    bm = bmesh.new()
    NX, NY, top, bottom = 34, 22, WY + WH / 2 + 0.22, 0.12
    grid = []
    for j in range(NY + 1):
        v = j / NY
        row = []
        for i in range(NX + 1):
            u = i / NX
            px = x0 + (x1 - x0) * u
            fold = math.sin(u * math.pi * 9 + noise.noise(Vector((u * 3, v * 2, 0))) * 1.4)
            row.append(bm.verts.new(B(px, top + (bottom - top) * v, BACK + 0.15 + 0.055 * fold * (0.55 + 0.45 * v))))
        grid.append(row)
    for j in range(NY):
        for i in range(NX):
            bm.faces.new((grid[j][i], grid[j + 1][i], grid[j + 1][i + 1], grid[j][i + 1]))
    return obj(name, bm, mat("E6D3B8", 2), group)
# curtains are separate so the app can draw them closed
curtain("curtain_L", WX - WW / 2 - 0.36, WX - WW / 2 + 0.1, "Curtains")
curtain("curtain_R", WX + WW / 2 - 0.1, WX + WW / 2 + 0.36, "Curtains")
cyl("curtain_rod", 0.022, 0.022, WW + 0.9, (WX, WY + WH / 2 + 0.25, BACK + 0.15), BRASS, D_, rz=math.pi / 2)
for s in (-1, 1):
    ball("rod_end", 0.045, (WX + s * (WW / 2 + 0.47), WY + WH / 2 + 0.25, BACK + 0.15), BRASS, D_)

# ---------------------------------------------------------------- bedroom (back left)
bx, bz = -1.72, -1.62
box("bed_frame", 1.5, 0.22, 2.02, (bx, 0.2, bz), WOOD, F, bevel=0.03)
for sx in (-0.68, 0.68):
    for sz in (-0.93, 0.93):
        cyl("bed_leg", 0.045, 0.035, 0.1, (bx + sx, 0.05, bz + sz), WOOD_D, F)
box("headboard", 1.58, 0.95, 0.12, (bx, 0.68, BACK + 0.1), WOOD_D, F, bevel=0.05, seg=4)
for k in range(4):
    soft("headboard_channel", 0.35, 0.62, 0.12, (bx - 0.555 + k * 0.37, 0.84, BACK + 0.17), BEIGE, F, puff=0.8, cuts=6)
soft("mattress", 1.42, 0.24, 1.92, (bx, 0.42, bz), WHITE, F, puff=0.28)
for s in (-0.34, 0.34):
    soft("pillow", 0.6, 0.2, 0.4, (bx + s, 0.62, BACK + 0.45), WHITE, F, puff=0.95, wrinkle=0.012, rx=0.22, ry=s * 0.12)
# no cover is baked in: the app draws the bed sheet, so that Nibo can get under it and pull it up
# turn the whole bed sideways: headboard on the left wall, so a sleeper faces the camera
bpy.context.view_layer.update()
turn = Matrix.Translation(B(-1.5, 0, -1.72)) @ Matrix.Rotation(math.pi / 2, 4, "Z") @ Matrix.Translation(-B(bx, 0, bz))
for o in cols[F].objects:
    if o.name.split(".")[0] in ("bed_frame", "bed_leg", "headboard", "headboard_channel", "mattress", "pillow"):
        o.matrix_basis = turn @ o.matrix_basis
# bedside table and lamp, at the foot of the headboard wall
tx, tz = -2.26, -0.66
box("nightstand", 0.42, 0.46, 0.38, (tx, 0.34, tz), WOOD, F, bevel=0.025)
for dy in (0.43, 0.23):
    box("drawer", 0.36, 0.17, 0.02, (tx, dy, tz + 0.19), WOOD_L, F, bevel=0.008)
    cyl("knob", 0.016, 0.016, 0.02, (tx, dy, tz + 0.215), BRASS, F, rx=math.pi / 2)
for sx in (-0.17, 0.17):
    cyl("nightstand_leg", 0.02, 0.015, 0.12, (tx + sx, 0.06, tz), WOOD_D, F)
cyl("bedlamp_base", 0.075, 0.09, 0.14, (tx, 0.64, tz), POT, D_)
cyl("bedlamp_stem", 0.012, 0.012, 0.14, (tx, 0.76, tz), BRASS, D_)
box("book_night", 0.15, 0.03, 0.11, (tx + 0.1, 0.59, tz + 0.1), NAVY, D_, ry=0.3)
BEDLAMP = (tx, 0.90, tz)
cyl("shade_bed", 0.105, 0.17, 0.2, BEDLAMP, WHITE, "Emitters", caps=False, seg=32)

# ---------------------------------------------------------------- desk along the right wall
dx, dz = 2.2, -1.55
box("desk_top", 0.62, 0.055, 1.25, (dx, 0.76, dz), WOOD_L, F, bevel=0.012)
for sx in (-0.26, 0.26):
    for sz in (-0.57, 0.57):
        box("desk_leg", 0.045, 0.74, 0.045, (dx + sx, 0.37, dz + sz), DARK, F, bevel=0.008)
box("desk_drawer", 0.5, 0.14, 0.4, (dx + 0.02, 0.66, dz - 0.35), WOOD, F, bevel=0.015)
box("monitor_foot", 0.2, 0.015, 0.24, (dx + 0.13, 0.795, dz), DARK, D_, bevel=0.005)
box("monitor_neck", 0.03, 0.16, 0.06, (dx + 0.18, 0.88, dz), DARK, D_, bevel=0.006)
box("monitor", 0.035, 0.38, 0.62, (dx + 0.15, 1.12, dz), DARK, D_, bevel=0.012)
box("screen_monitor", 0.004, 0.34, 0.58, (dx + 0.128, 1.12, dz), mat("111418"), "Emitters", bevel=0)
box("keyboard", 0.17, 0.022, 0.42, (dx - 0.14, 0.8, dz), DARK, D_, bevel=0.008)
for r in range(4):
    for k in range(11):
        box("key", 0.026, 0.008, 0.028, (dx - 0.19 + r * 0.034, 0.814, dz - 0.175 + k * 0.035), WHITE, D_, bevel=0.004, seg=1)
soft("mouse", 0.07, 0.035, 0.05, (dx - 0.13, 0.805, dz + 0.31), WHITE, D_, puff=1.0, cuts=4)
cyl("mug", 0.045, 0.04, 0.09, (dx - 0.05, 0.835, dz - 0.42), TERRA, D_)
cyl("pencil_pot", 0.04, 0.04, 0.1, (dx + 0.17, 0.84, dz + 0.46), SAGE, D_)
for k in range(5):
    cyl("pencil", 0.006, 0.006, 0.17, (dx + 0.17 + random.uniform(-0.02, 0.02), 0.91, dz + 0.46 + random.uniform(-0.02, 0.02)),
        mat(("D9A441", "7C8FB0", "B4654A")[k % 3]), D_, seg=6, rx=random.uniform(-0.25, 0.25), rz=random.uniform(-0.25, 0.25))
# stool-height chair
cx_, cz_ = 1.62, -1.55
soft("chair_seat", 0.42, 0.09, 0.44, (cx_, 0.4, cz_), SAGE, F, puff=0.55)
box("chair_back", 0.07, 0.5, 0.42, (cx_ - 0.24, 0.72, cz_), WOOD, F, bevel=0.03)
for sx in (-0.17, 0.17):
    for sz in (-0.18, 0.18):
        cyl("chair_leg", 0.022, 0.018, 0.37, (cx_ + sx, 0.18, cz_ + sz), WOOD_D, F)

def books(x, y, z, count, along="z", group=D_):
    p = 0
    for k in range(count):
        t, h = random.uniform(0.032, 0.062), random.uniform(0.17, 0.27)
        c = mat(("B4654A", "46556B", "8A9A7B", "D9A441", "EFE4D2", "6B4A5E")[random.randrange(6)])
        if along == "z":
            box("book", 0.15, h, t * 0.9, (x, y + h / 2, z + p), c, group, bevel=0.004, seg=1)
        else:
            box("book", t * 0.9, h, 0.15, (x + p, y + h / 2, z), c, group, bevel=0.004, seg=1)
        p += t
for sy, count, z0 in ((1.72, 8, -2.02), (2.2, 5, -1.55)):
    box("shelf", 0.24, 0.04, 1.05, (W - 0.13, sy, -1.55), WOOD, F, bevel=0.01)
    books(W - 0.13, sy + 0.02, z0, count)
cyl("vase", 0.05, 0.07, 0.17, (W - 0.13, 2.31, -1.14), WHITE, D_)

# ---------------------------------------------------------------- television (left) and sofa (right), facing each other
def group_at(x, z, yaw):
    c, s = math.cos(yaw), math.sin(yaw)
    return lambda lx, ly, lz: (x + lx * c + lz * s, ly, z - lx * s + lz * c)

TV_YAW = math.radians(50)
T = group_at(-2.1, 1.55, TV_YAW)
box("tv_stand", 1.5, 0.36, 0.4, T(0, 0.27, -0.05), WOOD_D, F, bevel=0.02, ry=TV_YAW)
for k in (-0.5, 0, 0.5):
    box("tv_stand_door", 0.47, 0.27, 0.015, T(k, 0.27, 0.155), WOOD, F, bevel=0.006, ry=TV_YAW)
    cyl("tv_stand_knob", 0.012, 0.012, 0.02, T(k + 0.18, 0.27, 0.17), BRASS, F, ry=TV_YAW, rx=math.pi / 2)
for k in (-0.68, 0.68):
    cyl("tv_stand_leg", 0.022, 0.016, 0.09, T(k, 0.045, -0.05), BRASS, F)
box("tv_foot", 0.42, 0.02, 0.2, T(0, 0.46, -0.05), DARK, F, bevel=0.006, ry=TV_YAW)
box("tv_neck", 0.09, 0.09, 0.04, T(0, 0.51, -0.08), DARK, F, bevel=0.006, ry=TV_YAW)
box("tv_body", 1.36, 0.8, 0.055, T(0, 0.93, -0.08), DARK, F, bevel=0.014, ry=TV_YAW)
box("screen_tv", 1.3, 0.74, 0.004, T(0, 0.93, -0.05), mat("0B0D10"), "Emitters", bevel=0, ry=TV_YAW)
soft("speaker", 0.14, 0.2, 0.14, T(-0.62, 0.56, -0.02), DARK, D_, puff=0.3, cuts=4, ry=TV_YAW)
books(*T(0.36, 0.45, 0.04), 3, "x")

SOFA_YAW = math.radians(-58)
S = group_at(1.55, 0.58, SOFA_YAW)
FAB, FAB_D = mat("C9AE8C", 2), mat("B89A77", 2)
box("sofa_base", 1.62, 0.17, 0.78, S(0, 0.17, 0), FAB_D, F, bevel=0.07, ry=SOFA_YAW, seg=4)
for k in (-0.37, 0.37):
    soft("sofa_seat_cushion", 0.74, 0.17, 0.66, S(k, 0.33, 0.05), FAB, F, puff=0.42, wrinkle=0.006, ry=SOFA_YAW)
    soft("sofa_back_cushion", 0.74, 0.5, 0.22, S(k, 0.63, -0.25), FAB, F, puff=0.62, wrinkle=0.008, ry=SOFA_YAW, rx=-0.13)
    # piping along the front seam
    cyl("sofa_piping", 0.008, 0.008, 0.68, S(k, 0.40, 0.375), FAB_D, F, seg=8, ry=SOFA_YAW, rz=math.pi / 2)
box("sofa_back", 1.62, 0.55, 0.17, S(0, 0.5, -0.36), FAB_D, F, bevel=0.08, ry=SOFA_YAW, seg=4)
for s in (-1, 1):
    soft("sofa_arm", 0.2, 0.42, 0.8, S(s * 0.86, 0.38, 0), FAB, F, puff=0.55, ry=SOFA_YAW)
    for zz in (-0.3, 0.3):
        cyl("sofa_leg", 0.03, 0.018, 0.1, S(s * 0.76, 0.045, zz), WOOD_D, F)
soft("pillow_terra", 0.36, 0.34, 0.13, S(-0.55, 0.6, -0.06), TERRA, F, puff=1.0, ry=SOFA_YAW + 0.2, rx=-0.28, rz=0.12)
soft("pillow_sage", 0.32, 0.3, 0.12, S(0.58, 0.58, -0.08), SAGE, F, puff=1.0, ry=SOFA_YAW - 0.18, rx=-0.26, rz=-0.1)

# rug and coffee table
def disc(name, rx, rz, h, at, material, group, seg=64):
    o = cyl(name, 1, 1, h, at, material, group, seg=seg)
    o.scale = (rx, rz, 1)
    return o
disc("rug_edge", 1.45, 1.18, 0.012, (-0.05, 0.007, 1.05), mat("A8846A", 2), D_)
disc("rug", 1.3, 1.04, 0.016, (-0.05, 0.01, 1.05), mat("E3D5C0", 2), D_)
disc("rug_heart", 0.8, 0.62, 0.018, (-0.05, 0.012, 1.05), mat("D6C2A6", 2), D_)
disc("table_top", 0.4, 0.3, 0.05, (0.14, 0.38, 0.42), WOOD, F)
for a in (0.5, 2.64, 3.64, 5.78):
    cyl("table_leg", 0.026, 0.018, 0.36, (0.14 + 0.28 * math.cos(a), 0.18, 0.42 + 0.2 * math.sin(a)), WOOD_D, F, rz=0.08 * math.cos(a), rx=-0.08 * math.sin(a))
box("magazine", 0.2, 0.018, 0.15, (-0.06, 0.415, 0.36), NAVY, D_, ry=0.4, bevel=0.003)
disc("saucer", 0.09, 0.09, 0.008, (0.32, 0.41, 0.44), WHITE, D_, seg=24)

# play corner at the front, so the floor is not bare
disc("playmat_edge", 1.25, 0.8, 0.012, (0.0, 0.007, 3.25), mat("6F8399", 2), D_)
disc("playmat", 1.12, 0.69, 0.016, (0.0, 0.01, 3.25), mat("C9D3D9", 2), D_)
soft("beanbag", 0.85, 0.46, 0.8, (1.55, 0.22, 3.15), mat("D9A441", 2), F, puff=1.0, wrinkle=0.03, ry=0.4, cuts=14)
soft("beanbag_top", 0.55, 0.22, 0.5, (1.62, 0.46, 3.02), mat("D9A441", 2), F, puff=1.0, wrinkle=0.02, ry=0.2, cuts=10)
cyl("basket", 0.33, 0.27, 0.3, (-1.45, 0.15, 3.3), WOOD_L, F, seg=28, caps=False)
cyl("basket_floor", 0.27, 0.27, 0.03, (-1.45, 0.03, 3.3), WOOD, F, seg=28)
for dx_, dy_, dz_, r_, c_ in ((-0.1, 0.24, 0.02, 0.14, "B4654A"), (0.14, 0.2, -0.06, 0.11, "46556B"), (0.04, 0.34, 0.08, 0.09, "8A9A7B")):
    ball("toy_ball", r_, (-1.45 + dx_, dy_, 3.3 + dz_), mat(c_, 3), D_, sub=3)
ball("loose_ball", 0.12, (-0.7, 0.12, 3.55), mat("B4654A", 3), D_, sub=3)
for bx_, by_, bz_, c_, turn_ in ((0.32, 0.07, 3.2, "46556B", 0.3), (0.5, 0.07, 3.35, "D9A441", -0.4), (0.38, 0.21, 3.24, "B4654A", 0.7), (0.12, 0.07, 3.5, "8A9A7B", 0.1)):
    box("play_block", 0.14, 0.14, 0.14, (bx_, by_, bz_), mat(c_, 3), D_, bevel=0.02, ry=turn_)

# floor lamp behind the sofa
lx_, lz_ = 2.18, -0.42
cyl("floorlamp_base", 0.17, 0.19, 0.035, (lx_, 0.018, lz_), DARK, D_)
cyl("floorlamp_pole", 0.015, 0.015, 1.55, (lx_, 0.8, lz_), BRASS, D_)
FLOORLAMP = (lx_, 1.68, lz_)
cyl("shade_floor", 0.17, 0.27, 0.3, FLOORLAMP, WHITE, "Emitters", caps=False, seg=36)

# plants
def plant(x, z, h, n, y=0.0, pot_r=0.16):
    cyl("pot", pot_r, pot_r * 0.7, h * 0.28, (x, y + h * 0.14, z), POT, D_)
    cyl("soil", pot_r * 0.9, pot_r * 0.9, 0.02, (x, y + h * 0.28, z), WOOD_D, D_)
    for k in range(n):
        a, t = k * 2.4, k / n
        r = pot_r * (0.35 + 1.15 * math.sin(math.pi * (0.2 + 0.8 * t)))
        py = y + h * (0.36 + 0.62 * t)
        cyl("stem", 0.006, 0.006, h * 0.4, (x + math.cos(a) * r * 0.4, py - h * 0.17, z + math.sin(a) * r * 0.4), LEAF, D_, seg=6,
            rz=-math.cos(a) * 0.45, rx=math.sin(a) * 0.45)
        ball("leaf", h * 0.11, (x + math.cos(a) * r, py, z + math.sin(a) * r), mat(("4E7A4A", "5F8F55", "406A42")[k % 3]), D_,
             scale=(1.0, 0.16, 0.62), ry=-a, rz=0.35, rx=random.uniform(-0.3, 0.3))
plant(-2.2, 4.15, 1.15, 17)
plant(1.15, -2.42, 0.95, 14)
plant(WX - 0.55, BACK + 0.07, 0.32, 8, y=WY - WH / 2, pot_r=0.065)

# wall art, switch, ceiling lamp, wall clock
def frame(x, y, w, h, c1, c2):
    box("frame", w, h, 0.035, (x, y, BACK + 0.03), WOOD_D, D_, bevel=0.008)
    box("mount", w - 0.07, h - 0.07, 0.01, (x, y, BACK + 0.05), WHITE, D_, bevel=0)
    box("art_sky", w - 0.17, h - 0.17, 0.006, (x, y, BACK + 0.058), mat(c1), D_, bevel=0)
    ball("art_sun", w * 0.12, (x + w * 0.1, y + h * 0.08, BACK + 0.06), mat(c2), D_, scale=(1, 1, 0.06))
    ball("art_hill", w * 0.27, (x - w * 0.07, y - h * 0.2, BACK + 0.06), mat("8A9A7B"), D_, scale=(1.15, 0.5, 0.04))
frame(-1.95, 2.28, 0.55, 0.68, "E8C9A8", "C0654A")
frame(-1.3, 2.05, 0.4, 0.48, "B8C7D6", "E8B15A")
frame(1.55, 2.45, 0.62, 0.5, "E3D5C0", "46556B")
box("switch_plate", 0.09, 0.13, 0.012, (1.12, 1.35, BACK + 0.008), WHITE, D_, bevel=0.003)
box("switch_rocker", 0.035, 0.06, 0.012, (1.12, 1.35, BACK + 0.018), TRIM, D_, bevel=0.004)
CEIL = (0, 4.0, 0.2)
cyl("ceiling_cord", 0.008, 0.008, H - 4.1, (0, (H + 4.1) / 2, 0.2), DARK, D_)
cyl("shade_ceiling", 0.1, 0.34, 0.2, CEIL, WHITE, "Emitters", caps=False, seg=36)

bpy.context.view_layer.update()
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "room.blend"), copy=True)  # organised source

# ---------------------------------------------------------------- merge for the app: one static mesh, colours per vertex
def bake_colours(o):
    me = o.data
    m = me.materials[0]
    colour, kind = lin(m["color"]), m["kind"]
    att = me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
    for d in att.data:
        d.color = colour
    kd = me.uv_layers.get("kind") or me.uv_layers.new(name="kind")
    for d in kd.data:
        d.uv = (kind / 4 + 0.05, 0.5)

def merge(objs, name):
    for o in objs:
        o.data.transform(o.matrix_basis)
        if o.matrix_basis.determinant() < 0:
            o.data.flip_normals()
        o.matrix_basis = Matrix.Identity(4)
        while o.data.uv_layers:
            o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name="light")
        bake_colours(o)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    objs[0].name = objs[0].data.name = name
    return objs[0]

static = merge([o for c in (A, F, D_) for o in cols[c].objects], "RoomStatic")
curtains = merge(list(cols["Curtains"].objects), "Curtains")
emitters = {}
for o in list(cols["Emitters"].objects):
    emitters[o.name] = merge([o], o.name)

vc = bpy.data.materials.new("bake"); vc.use_nodes = True
nt = vc.node_tree
p = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
a = nt.nodes.new("ShaderNodeVertexColor"); a.layer_name = "Col"
nt.links.new(a.outputs["Color"], p.inputs["Base Color"])
p.inputs["Roughness"].default_value = 0.9
tex = nt.nodes.new("ShaderNodeTexImage")
for o in [static, curtains] + list(emitters.values()):
    o.data.materials.clear(); o.data.materials.append(vc)
    for poly in o.data.polygons:
        poly.material_index = 0

# one light-map atlas for the static mesh and curtains together
bpy.ops.object.select_all(action="DESELECT")
static.select_set(True); curtains.select_set(True)
bpy.context.view_layer.objects.active = static
for o in (static, curtains):
    o.data.uv_layers.active = o.data.uv_layers["light"]
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0015, area_weight=0.0)
bpy.ops.object.mode_set(mode="OBJECT")

img = bpy.data.images.new("lightmap", PX, PX, float_buffer=True)
tex.image = img
nt.nodes.active = tex

scene.render.engine = "CYCLES"
scene.cycles.samples = SAMPLES
scene.cycles.max_bounces = 4
scene.cycles.sample_clamp_indirect = 4.0
world = bpy.data.worlds.new("w"); scene.world = world; world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")

def light(kind, at, power, size=0.1, aim=None, angle=None):
    L = bpy.data.lights.new("L", kind)
    L.energy = power
    if kind == "AREA":
        L.size = size
    elif kind == "SUN":
        L.angle = angle
    else:
        L.shadow_soft_size = size
    o = bpy.data.objects.new("L", L); col("Lights").objects.link(o)
    o.location = B(*at)
    if aim:
        o.rotation_euler = (B(*aim) - o.location).to_track_quat("-Z", "Y").to_euler()
    return o

def daylight():
    return [light("SUN", (1.6, 5.2, -7.0), 4.2, aim=(-0.4, 0.2, 0.4), angle=0.05),
            light("AREA", (WX, WY, BACK + 0.28), 42, size=1.5, aim=(WX, 0.9, 2.0))]
def moonlight():
    return [light("SUN", (-2.2, 5.0, -7.0), 2.6, aim=(0.2, 0.1, 0.2), angle=0.03),
            light("AREA", (WX, WY, BACK + 0.28), 9, size=1.5, aim=(WX, 0.8, 1.6))]

SOURCES = {
    "day": daylight, "moon": moonlight,
    "ceiling": lambda: [light("POINT", (CEIL[0], CEIL[1] - 0.08, CEIL[2]), 150, 0.22), light("AREA", (0, 4.4, 1.2), 30, size=2.5, aim=(0, 0, 1.2))],
    "floor": lambda: [light("POINT", FLOORLAMP, 38, 0.1)],
    "bed": lambda: [light("POINT", BEDLAMP, 11, 0.06)],
    "tv": lambda: [light("AREA", T(0, 0.93, 0.06), 20, size=1.0, aim=T(0, 0.75, 2.0))],
}
DAY_SKY = {"day": 0.35, "moon": 0.045}
# blockers that would wrongly shut the daylight out
glass = []

maps = {}
for name, make in SOURCES.items():
    lights = make()
    bg.inputs["Color"].default_value = (1, 1, 1, 1)
    bg.inputs["Strength"].default_value = DAY_SKY.get(name, 0.0)
    bpy.ops.object.select_all(action="DESELECT")
    static.select_set(True); curtains.select_set(True)
    bpy.context.view_layer.objects.active = static
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=max(4, PX // 256), use_clear=True)
    px = np.empty(PX * PX * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    a_ = px.reshape(PX, PX, 4)[:, :, :3].mean(axis=2)
    half = (a_[0::2, 0::2] + a_[1::2, 0::2] + a_[0::2, 1::2] + a_[1::2, 1::2]) / 4  # averaging also removes grain
    maps[name] = half
    for o in lights:
        bpy.data.objects.remove(o)
    print("BAKED", name, "p50", round(float(np.percentile(half, 50)), 3), "p99", round(float(np.percentile(half, 99)), 3), flush=True)

# store three sources per image, square-root encoded; the scale for each is written for the app
scales = {}
size = PX // 2
def pack(names, path):
    out = bpy.data.images.new(os.path.basename(path), size, size, alpha=False)
    out.colorspace_settings.name = "Non-Color"
    buf = np.ones((size, size, 4), dtype=np.float32)
    for k, n in enumerate(names):
        scales[n] = max(0.05, float(np.percentile(maps[n], 99.3)))
        buf[:, :, k] = np.sqrt(np.clip(maps[n] / scales[n], 0, 1))
    out.pixels.foreach_set(buf.ravel())
    out.filepath_raw = path
    out.file_format = "PNG"
    out.save()
pack(("day", "moon", "ceiling"), os.path.join(APP, "light_a.png"))
pack(("floor", "bed", "tv"), os.path.join(APP, "light_b.png"))
import json
json.dump({"scales": scales, "points": {"floor": FLOORLAMP, "bed": BEDLAMP, "ceiling": CEIL, "tv": T(0, 0.93, 0.05), "window": (WX, WY, BACK)},
           "window": [WX, WY, WW, WH, BACK]}, open(os.path.join(APP, "room.json"), "w"))

bpy.ops.object.select_all(action="DESELECT")
for o in [static, curtains] + list(emitters.values()):
    o.select_set(True)
vc.node_tree.nodes.remove(tex)
props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
opts = dict(filepath=os.path.join(APP, "room.glb"), export_format="GLB", use_selection=True, export_yup=True, export_apply=True,
            export_texcoords=True, export_normals=True, export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True,
            export_all_vertex_colors=False, export_materials="EXPORT")
bpy.ops.export_scene.gltf(**{k: v for k, v in opts.items() if k in props})
static.data.calc_loop_triangles()
print("BAKED triangles", len(static.data.loop_triangles), "scales", {k: round(v, 2) for k, v in scales.items()})
