"""Rigs a copy of the approved Nibo and exports nibo.glb. Never saves over the source.
Run: Blender -b character/nibo_refined.blend -P living/tools/prep_glb.py -- character/nibo_rig.blend living/src/nibo.glb"""
import bpy, bmesh, math, random, sys
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

OUT_BLEND, OUT_GLB = sys.argv[-2], sys.argv[-1]
random.seed(3)
scene = bpy.context.scene
scene.frame_set(1)
bpy.context.view_layer.update()
D = bpy.data.objects

def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

def lin(h):
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)

# ---------------------------------------------------------------- bake modifiers and transforms
old_rig = D["Nibo_Tail_Rig"]
tail_bones = [(b.name, old_rig.matrix_world @ b.head_local, old_rig.matrix_world @ b.tail_local) for b in old_rig.data.bones]
D["Nibo_Tail"].modifiers.clear()
d = next(m for m in D["Nibo_Body"].modifiers if m.type == "DECIMATE")
d.ratio = 0.24
meshes = [o for c in ("NIBO_Character", "NIBO_Hair_Meshes") for o in bpy.data.collections[c].objects if o.type == "MESH"]
curves = [o for o in bpy.data.collections["NIBO_Strands_RenderOnly"].objects]
for o in meshes:
    n = o.name
    if n.startswith(("Nibo_EyeWhite", "Nibo_Iris", "Nibo_Lash", "Nibo_Brow", "Nibo_Nose", "Nibo_Crest")) and n != "Nibo_Crest_Glow":
        m = o.modifiers.new("lod", "DECIMATE"); m.ratio = 0.4
    if n.startswith("Nibo_Hair_"):
        m = o.modifiers.new("lod", "DECIMATE"); m.ratio = 0.6
    if n.startswith("Nibo_Ear"):
        m = o.modifiers.new("lod", "DECIMATE"); m.ratio = 0.7
dg = bpy.context.evaluated_depsgraph_get()
baked = {o: (bpy.data.meshes.new_from_object(o.evaluated_get(dg)), o.matrix_world.copy()) for o in meshes}
curve_data = []
for o in curves:
    c, mw = o.data, o.matrix_world.copy()
    pos = [mw @ Vector(a.vector) for a in c.attributes["position"].data]
    col = [tuple(a.color) for a in c.attributes["Col"].data]
    rad = [a.value for a in c.attributes["radius"].data]
    strands = [(cv.first_point_index, cv.points_length) for cv in c.curves]
    curve_data.append((o.name, [([pos[i] for i in range(s, s + n)], [col[i] for i in range(s, s + n)], rad[s]) for s, n in strands]))

for o, (me, mw) in baked.items():
    o.parent = None
    o.modifiers.clear()
    me.transform(mw)
    o.data = me
    o.matrix_world = Matrix.Identity(4)
    att = me.color_attributes.get("Col")
    if att is None:  # flat-colour parts need white, or joining would paint them black
        att = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
        for a in att.data:
            a.color = (1, 1, 1, 1)
for o in list(D):
    if o not in baked:
        bpy.data.objects.remove(o)

# Cycles ignores inside-out surfaces, Three.js does not: turn any such shell the right way
for o in baked:
    bm = bmesh.new(); bm.from_mesh(o.data)
    if not any(e.is_boundary for e in bm.edges) and bm.calc_volume(signed=True) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.to_mesh(o.data)
        print("PART flipped", o.name)
    bm.free()

body = D["Nibo_Body"]
BODY_BVH = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())

def surf_y(x, z, tree=BODY_BVH):
    hit = tree.ray_cast(Vector((x, -4, z)), Vector((0, 1, 0)))[0]
    return hit.y if hit else BODY_BVH.find_nearest(Vector((x, -0.6, z)))[0].y

# ---------------------------------------------------------------- skeleton
arm_data = bpy.data.armatures.new("NiboRig")
rig = bpy.data.objects.new("NiboRig", arm_data)
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
def bone(name, head, tail, parent=None):
    b = arm_data.edit_bones.new(name)
    b.head, b.tail, b.roll = Vector(head), Vector(tail), 0
    if parent:
        b.parent = arm_data.edit_bones[parent]
bone("root", (0, 0, 0), (0, 0, 0.2))
bone("body", (0, 0, 0.35), (0, 0, 1.0), "root")
bone("head", (0, 0, 1.08), (0, 0, 1.9), "body")
for s, k in ((1, "L"), (-1, "R")):
    bone("arm" + k, (s * .44, -.06, 1.03), (s * .69, -.24, .64), "body")
    bone("leg" + k, (s * .30, .04, .30), (s * .35, -.34, .14), "root")
    bone("ear" + k, (s * .68, .06, 1.78), (s * 1.16, .2, 1.96), "head")
    bone("earTip" + k, (s * 1.16, .2, 1.96), (s * 1.78, .4, 1.78), "ear" + k)
    bone("brow" + k, (s * .32, -.5, 1.93), (s * .32, -.5, 2.05), "head")
bone("crest", (0, .02, 2.03), (0, .02, 2.45), "head")
prev = "body"
for i, (_, h, t) in enumerate(tail_bones):
    bone(f"tail{i + 1}", h, t, prev); prev = f"tail{i + 1}"
bpy.ops.object.mode_set(mode="OBJECT")

# ---------------------------------------------------------------- weights
def poly_dist(p, pts):
    best, along, total = 9, 0, sum((pts[i + 1] - pts[i]).length for i in range(len(pts) - 1))
    run = 0
    for a, b in zip(pts, pts[1:]):
        ab = b - a
        t = max(0, min(1, (p - a).dot(ab) / ab.length_squared))
        d = (p - a - ab * t).length
        if d < best:
            best, along = d, (run + ab.length * t) / total
        run += ab.length
    return best, along

ARM = {s: [Vector((s * .42, -.05, 1.04)), Vector((s * .60, -.14, .86)), Vector((s * .68, -.22, .70)), Vector((s * .68, -.27, .60))] for s in (1, -1)}
LEG = {s: [Vector((s * .30, .02, .22)), Vector((s * .34, -.22, .15)), Vector((s * .35, -.38, .14))] for s in (1, -1)}

def body_weights(p):
    w = {}
    s = 1 if p.x >= 0 else -1
    k = "L" if s > 0 else "R"
    if abs(p.x) > 0.36 and 0.45 < p.z < 1.22:
        d, t = poly_dist(p, ARM[s])
        a = smooth(.23, .13, d) * smooth(.05, .42, t)
        if a > 0.001:
            w["arm" + k] = a
    if p.z < 0.46:
        d, _ = poly_dist(p, LEG[s])
        g = smooth(.30, .19, d) * smooth(.46, .30, p.z)
        if g > 0.001:
            w["leg" + k] = g
    left = max(0.0, 1 - sum(w.values()))
    h = smooth(0.95, 1.30, p.z)
    w["head"], w["body"] = left * h, left * (1 - h)
    return w

def assign(o, fn):
    groups = {}
    for v in o.data.vertices:
        for name, w in fn(v).items():
            if w > 0.001:
                g = groups.get(name) or groups.setdefault(name, o.vertex_groups.new(name=name))
                g.add([v.index], w, "REPLACE")

def rigid(name):
    return lambda v: {name: 1.0}

tail_pts = [tail_bones[0][1]] + [t for _, _, t in tail_bones]
def tail_weights(v):
    _, u = poly_dist(v.co, tail_pts)
    tip = smooth(0.55, 0.78, u); base = 1 - smooth(0.22, 0.45, u)
    return {"tail1": base, "tail2": max(0, 1 - base - tip), "tail3": tip}

def ear_weights(side, p):
    # the outer half follows the tip joint, so the ear can bend
    tip = smooth(0.96, 1.38, abs(p.x))
    return {"ear" + side: 1 - tip, "earTip" + side: tip}

def bone_for(name):
    side = "R" if name.endswith("_R") or "_R_" in name else "L"
    if name.startswith("Nibo_Body"): return lambda v: body_weights(v.co)
    if name.startswith("Nibo_Ear"): return lambda v: ear_weights(side, v.co)
    if name == "Nibo_Tail": return tail_weights
    if name.startswith("Nibo_Tail"): return rigid("tail3")
    if name.startswith("Nibo_Brow"): return rigid("brow" + side)
    if name.startswith("Nibo_Crest"): return rigid("crest")
    return rigid("head")

for o in list(baked):
    assign(o, bone_for(o.name))

# ---------------------------------------------------------------- fur: a sample of the render strands as thin ribbons
fur_mat = bpy.data.materials.new("Nibo_Fur")
fur_mat.use_nodes = True
nt = fur_mat.node_tree
pr = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
vc = nt.nodes.new("ShaderNodeVertexColor"); vc.layer_name = "Col"
nt.links.new(vc.outputs["Color"], pr.inputs["Base Color"])
pr.inputs["Roughness"].default_value = 0.8

verts, faces, cols, norms, weights = [], [], [], [], []
HEAD_C = Vector((0, 0.05, 1.55))
for name, strands in curve_data:
    short = name.startswith(("Nibo_Fuzz", "Nibo_Ear_L_Fuzz", "Nibo_Ear_R_Fuzz"))
    if name == "Nibo_Fuzz_Body": keep = 9000
    elif name.startswith("Nibo_Fuzz_tail"): keep = 350
    elif name.endswith("_Fuzz"): keep = 250
    elif name.endswith("_Fluff"): keep = 60
    elif name.startswith("Nibo_Crest"): keep = 520
    elif name.startswith("Nibo_Tail_Tuft"): keep = 650
    else: keep = int(len(strands) * 0.17)
    for pts, cc, r0 in random.sample(strands, min(keep, len(strands))):
        if short:
            idx = [0, len(pts) - 1]
        else:
            idx = [0, len(pts) // 3, 2 * len(pts) // 3, len(pts) - 1]
        line = [pts[i] for i in idx]
        root = line[0]
        if name == "Nibo_Fuzz_Body" or name.startswith("Nibo_Hair"):
            hit = BODY_BVH.find_nearest(root)
            n = hit[1]
        else:
            n = (root - HEAD_C).normalized()
        side = (line[-1] - line[0]).cross(n)
        side = side.normalized() if side.length > 1e-6 else Vector((1, 0, 0))
        width = r0 * (2.6 if short else 2.3)
        base = len(verts)
        for j, q in enumerate(line):
            u = j / (len(line) - 1)
            c = cc[idx[j]]
            if j == len(line) - 1:
                verts.append(q); cols.append(c); norms.append(n)
            else:
                w = side * width * (1 - u * 0.8)
                verts.extend((q - w, q + w)); cols.extend((c, c)); norms.extend((n, n))
        segs = len(line) - 1
        for j in range(segs - 1):
            a = base + 2 * j
            faces.append((a, a + 1, a + 3, a + 2))
        a = base + 2 * (segs - 1)
        faces.append((a, a + 1, a + 2))
        # weight the whole strand by where it grows
        if name == "Nibo_Fuzz_Body": wf = body_weights(root)
        elif name.startswith("Nibo_Fuzz_tail"): wf = {"tail" + {"base": "1", "mid": "2", "tip": "3"}[name.split("_")[-1]]: 1}
        elif name.startswith("Nibo_Ear"): wf = ear_weights("R" if "_R" in name else "L", root)
        elif name.startswith("Nibo_Crest"): wf = {"crest": 1}
        elif name.startswith("Nibo_Tail"): wf = {"tail3": 1}
        else: wf = {"head": 1}
        weights.extend([wf] * (len(verts) - base))

fme = bpy.data.meshes.new("NiboFur")
fme.from_pydata([tuple(v) for v in verts], [], faces)
for p in fme.polygons:
    p.use_smooth = True
att = fme.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
att.data.foreach_set("color", [x for c in cols for x in c])
fme.normals_split_custom_set_from_vertices([tuple(n) for n in norms])
fme.materials.append(fur_mat)
fur = bpy.data.objects.new("NiboFur", fme); scene.collection.objects.link(fur)
assign(fur, lambda v: weights[v.index])

# ---------------------------------------------------------------- eyes: look targets
def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    objs[0].name = name
    objs[0].data.name = name
    return objs[0]

def shape(o, name, fn):
    if not o.data.shape_keys:
        o.shape_key_add(name="Basis")
    key = o.shape_key_add(name=name, from_mix=False)
    for i, v in enumerate(o.data.vertices):
        key.data[i].co = fn(v.co.copy())
    return key

eye_parts = [o for o in list(D) if o.name.startswith(("Nibo_EyeWhite", "Nibo_Iris", "Nibo_Glint", "Nibo_Lash"))]
lid_tree = []
bm_all = bmesh.new()
for o in eye_parts:
    bm_all.from_mesh(o.data)
bmesh.ops.recalc_face_normals(bm_all, faces=bm_all.faces)
EYE_BVH = BVHTree.FromBMesh(bm_all)
bm_all.free()
iris_parts = [o for o in eye_parts if o.name.startswith(("Nibo_Iris", "Nibo_Glint"))]
white_parts = [o for o in eye_parts if o not in iris_parts]
eyes = join(iris_parts, "NiboEyes")

def look(dx, dz):
    def fn(p):
        q = Vector((p.x + dx, 0, p.z + dz))
        q.y = p.y + (surf_y(q.x, q.z) - surf_y(p.x, p.z))
        return q
    return fn
shape(eyes, "lookL", look(.028, 0)); shape(eyes, "lookR", look(-.028, 0))
shape(eyes, "lookUp", look(0, .030)); shape(eyes, "lookDown", look(0, -.028))

# ---------------------------------------------------------------- eyelids (new, hidden until a blink)
COLS, ROWS = 21, 12
lid_open, lid_closed, lid_faces, lid_cols = [], [], [], []
for s in (1, -1):
    cx, cz, a, b = s * .315, 1.57, .232, .285
    base = len(lid_open)
    for j in range(ROWS + 1):
        for i in range(COLS):
            u = -1 + 2 * i / (COLS - 1)
            h = b * math.sqrt(max(0.0, 1 - u * u))
            x = cx + a * u
            top = cz + h
            z_open = top - 0.006 * (j / ROWS)
            z_closed = top - (2 * h) * (j / ROWS)
            lid_open.append(Vector((x, min(surf_y(x, top, EYE_BVH), surf_y(x, top)) - 0.040, z_open)))
            y = min(surf_y(x, z_closed, EYE_BVH), surf_y(x, z_closed)) - (0.064 if j >= ROWS - 2 else 0.050)
            lid_closed.append(Vector((x, y, z_closed)))
            lid_cols.append(lin("2A1B45") if j >= ROWS - 3 else lin("FFF6E8"))
    for j in range(ROWS):
        for i in range(COLS - 1):
            p = base + j * COLS + i
            lid_faces.append((p, p + COLS, p + COLS + 1, p + 1))
lme = bpy.data.meshes.new("NiboLids")
lme.from_pydata([tuple(v) for v in lid_open], [], lid_faces)
for p in lme.polygons:
    p.use_smooth = True
att = lme.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
att.data.foreach_set("color", [x for c in lid_cols for x in c])
lid_mat = fur_mat.copy(); lid_mat.name = "Nibo_Lid"
lme.materials.append(lid_mat)
lids = bpy.data.objects.new("NiboLids", lme); scene.collection.objects.link(lids)
assign(lids, rigid("head"))
lids.shape_key_add(name="Basis")
key = lids.shape_key_add(name="blink", from_mix=False)
for i, p in enumerate(lid_closed):
    key.data[i].co = p

# ---------------------------------------------------------------- closed eyes: two soft curves, shown instead of the open eyes
shut_verts, shut_faces, shut_cols = [], [], []
for s in (1, -1):
    base, N, M = len(shut_verts), 20, 8
    for i in range(N + 1):
        t = i / N * 2 - 1
        x, z = s * .315 + .165 * t, 1.52 - .065 * (1 - t * t)
        r = .020 * (0.35 + 0.65 * (1 - t * t))
        y = surf_y(x, z) - .012
        for j in range(M):
            a = 2 * math.pi * j / M
            shut_verts.append(Vector((x, y + r * math.sin(a), z + r * math.cos(a))))
            shut_cols.append(lin("2A1B45"))
    for i in range(N):
        for j in range(M):
            p0, p1 = base + i * M + j, base + i * M + (j + 1) % M
            shut_faces.append((p0, p1, p1 + M, p0 + M))
sme = bpy.data.meshes.new("NiboShut")
sme.from_pydata([tuple(v) for v in shut_verts], [], shut_faces)
for p in sme.polygons:
    p.use_smooth = True
att = sme.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
att.data.foreach_set("color", [x for c in shut_cols for x in c])
shut_mat = fur_mat.copy(); shut_mat.name = "Nibo_Shut"
sme.materials.append(shut_mat)
shut = bpy.data.objects.new("NiboShut", sme); scene.collection.objects.link(shut)
assign(shut, rigid("head"))
whites = join(white_parts, "NiboWhites")

# ---------------------------------------------------------------- mouth shapes
MZ = 1.265
def lip_z(x):
    k = x / 1.18 / .13
    return MZ + (0.035 * k * k + 0.012 * k) * 1.18

mouth = [D[n] for n in ("Nibo_Mouth", "Nibo_Smile", "Nibo_Tongue", "Nibo_Tooth")]
sizes = [len(o.data.vertices) for o in mouth]
mouth = join(mouth, "NiboMouth")
inner = [i >= sizes[0] + sizes[1] for i in range(len(mouth.data.vertices))]  # tongue and tooth

def viseme(sx, depth, drop=0.0, hide=0.0):
    def make():
        counter = iter(range(10 ** 9))
        def fn(p):
            i = next(counter)
            d = lip_z(p.x) - p.z
            x = p.x * sx
            z = lip_z(x) - d * depth - drop * min(1.0, (p.x / .17) ** 2)
            y = surf_y(x, z) + (p.y - surf_y(p.x, p.z)) + (hide if inner[i] else 0)
            return Vector((x, y, z))
        return fn
    return make()
shape(mouth, "closed", viseme(0.92, 0.07, hide=0.03))
shape(mouth, "open", viseme(1.0, 1.55))
shape(mouth, "oo", viseme(0.55, 1.35))
shape(mouth, "wide", viseme(1.2, 0.55))
shape(mouth, "sad", viseme(0.8, 0.10, drop=0.055, hide=0.03))

# ---------------------------------------------------------------- join the rest, bind, export
morphing = {eyes, lids, mouth, fur, shut, whites}
solid = join([o for o in list(D) if o.type == "MESH" and o not in morphing], "NiboBody")
for o in (solid, fur, eyes, whites, shut, lids, mouth):
    o.parent = rig
    m = o.modifiers.new("rig", "ARMATURE"); m.object = rig

bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND, copy=True)
bpy.ops.object.select_all(action="SELECT")
props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
opts = dict(filepath=OUT_GLB, export_format="GLB", use_selection=True, export_yup=True, export_skins=True,
            export_morph=True, export_morph_normal=True, export_animations=False, export_apply=False,
            export_texcoords=False, export_vertex_color="MATERIAL")
bpy.ops.export_scene.gltf(**{k: v for k, v in opts.items() if k in props})
tris = 0
for o in (solid, fur, eyes, whites, shut, lids, mouth):
    o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
    print("PART", o.name, len(o.data.loop_triangles))
print("PART total triangles", tris)
