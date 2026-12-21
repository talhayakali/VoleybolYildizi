# -*- coding: utf-8 -*-
"""
Tanıtım görselleri için Blender sahnesi (oyunun kendi modelleri, pozları ve dokuları)

  node tools/tanitim/veri.js VERI
  blender --background --factory-startup --python tools/tanitim/sahne.py -- --veri VERI [--taslak 1] [--yalniz kapak|afis|ikon]
Çıktı: VERI/kapak.png, VERI/afis.png, VERI/ikon.png (yazısız; yazı derle.js ile eklenir)
"""
import bpy, sys, os, json, math
from mathutils import Vector
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "blender"))
import oyuncu as O, salon as H
from oyuncu import T2B
VERI = os.path.abspath(O.arg("--veri")); TASLAK = bool(O.arg("--taslak")); YALNIZ = O.arg("--yalniz")
D = json.load(open(os.path.join(VERI, "veri.json")))
sc = bpy.context.scene

def srgb(h): return tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 3295 for i in (1, 3, 5))
def link(name, me): o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def nodes(m): m.use_nodes = True; nt = m.node_tree; return nt, next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
def mat(name, col=(1, 1, 1), rough=.6, img=None, emit=0, alpha=False, scale=None):
    m = bpy.data.materials.new(name); nt, bs, out = nodes(m); bs.inputs["Base Color"].default_value = (*col, 1); bs.inputs["Roughness"].default_value = rough
    if img:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(os.path.join(VERI, img), check_existing=True); c = t.outputs["Color"]
        if emit:
            mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1; nt.links.new(c, mx.inputs[6]); mx.inputs[7].default_value = (*col, 1)
            nt.links.new(mx.outputs[2], bs.inputs["Emission Color"]); bs.inputs["Emission Strength"].default_value = emit; bs.inputs["Base Color"].default_value = (0, 0, 0, 1)
        else: nt.links.new(c, bs.inputs["Base Color"])
        if alpha: nt.links.new(t.outputs["Alpha"], bs.inputs["Alpha"])
    elif emit: bs.inputs["Emission Color"].default_value = (*col, 1); bs.inputs["Emission Strength"].default_value = emit
    return m
def quad(name, P, UV, m):
    me = bpy.data.meshes.new(name); me.from_pydata([T2B(p) for p in P], [], [tuple(range(k, k + 4)) for k in range(0, len(P), 4)]); u = me.uv_layers.new()
    for i, q in enumerate(UV): u.data[i].uv = q
    me.materials.append(m); return link(name, me)

# ------------------------------------------------------------------ oyuncular
GOV = {}
def player(poz, x, z, ry, fem, hs, jersey, trim, skin, hair, shoe="#f4f4f4", dy=0.0):
    k = ("F" if fem else "M"); O.LOD = 1
    if k not in GOV: GOV[k] = O.pack(k, O.body(fem), groups={"e": ("t",), "x": ("t",)})[1:]
    if hs < 5 and hs not in GOV: GOV[hs] = O.pack("h%d" % hs, O.hair(hs), dist=.05)[1:]
    V, I = list(GOV[k][0]), list(GOV[k][1])
    if hs < 5: n = len(V); V += GOV[hs][0]; I += [i + n for i in GOV[hs][1]]
    p = D["poz"][poz]; A = O.pose(V, fem, {a: tuple(b) for a, b in p["r"].items()}, p["hy"])
    O.COL.update({O.SKIN: srgb(skin), O.HAIR: srgb(hair), O.JERSEY: srgb(jersey), O.TRIM: srgb(trim), O.SHOE: srgb(shoe)})
    s = .97 if fem else 1.03; o = O.to_object("oyuncu", A, I, at=T2B((x, p["jy"] + dy, z)), rot=ry); o.scale = (s,) * 3
    top = max(A, key=lambda q: q[0].y)[0] * s; c, sn = math.cos(ry), math.sin(ry)
    return Vector((x + top.x * c + top.z * sn, p["jy"] + dy + top.y, z - top.x * sn + top.z * c))
def ball(at, r=1.0, rot=(.5, .3, .8)):
    t = D["top"]; P = t["p"]; C = t["c"]; me = bpy.data.meshes.new("top"); me.from_pydata([T2B(P[i:i + 3]) for i in range(0, len(P), 3)], [], [tuple(t["i"][i:i + 3]) for i in range(0, len(t["i"]), 3)])
    a = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    for i in range(len(P) // 3): a.data[i].color = (*C[i * 3:i * 3 + 3], 1)
    for f in me.polygons: f.use_smooth = True
    m = bpy.data.materials.new("top"); nt, bs, _ = nodes(m); v = nt.nodes.new("ShaderNodeVertexColor"); v.layer_name = "Col"; nt.links.new(v.outputs["Color"], bs.inputs["Base Color"]); bs.inputs["Roughness"].default_value = .42; me.materials.append(m)
    o = link("top", me); o.location = T2B(at); o.scale = (r,) * 3; o.rotation_euler = rot; return o

# ------------------------------------------------------------------ salon
def hall(crowd=.42):
    quad("zemin", [(-14, 0, 20), (14, 0, 20), (14, 0, -20), (-14, 0, -20)], [(0, 0), (1, 0), (1, 1), (0, 1)], mat("zemin", rough=.32, img="zemin.png"))
    cm = mat("seyirci", (crowd,) * 3, img="seyirci.png", emit=1, alpha=True); st = mat("basamak", (.012, .018, .032)); P = []; U = []; B = []
    def row(a, b, y, u0, L): P.extend([(*a, ), (*b, ), (b[0], b[1] + 1.35, b[2]), (a[0], a[1] + 1.35, a[2])]); U.extend([(u0, 0), (u0 + L / 16, 0), (u0 + L / 16, .5), (u0, .5)])
    for r in range(13):
        y = .35 + r * .5
        for s in (-1, 1):
            x = s * (8.52 + r * .82); B.append(H.box(s * (8.61 + r * .82), y - .25, 0, .82, .5, 40, 0))
            for z0 in (-20, -9.6, .8, 11.2): a, b = (x, y + .28, z0 if s > 0 else z0 + 9.4), (x, y + .28, z0 + 9.4 if s > 0 else z0); row(a, b, y, (r * 7 + z0) % 9 / 9, 9.4)
            z = s * (14.6 + r * .82); B.append(H.box(0, y - .25, s * (14.7 + r * .82), 23, .5, .82, 0))
            for x0 in (-10.5, .7): a, b = (x0 if s < 0 else x0 + 9.8, y + .28, z), (x0 + 9.8 if s < 0 else x0, y + .28, z); row(a, b, y, (r * 5 + x0) % 7 / 7, 9.8)
    quad("seyirci", P, U, cm)
    for p in B:
        me = bpy.data.meshes.new("b"); me.from_pydata([T2B(v) for v in p.v], [], p.f); me.materials.append(st); link("b", me)
    wm = mat("duvar", (.55,) * 3, img="duvar.png", emit=1); am = mat("pano", (1.15,) * 3, img="pano.png", emit=1)
    for x0, z0, x1, z1 in ((-30, -26, 30, -26), (30, 26, -30, 26), (-20, 30, -20, -30), (20, -30, 20, 30)): quad("d", [(x0, -3, z0), (x1, -3, z1), (x1, 27, z1), (x0, 27, z0)], [(0, 0), (1, 0), (1, 1), (0, 1)], wm)
    for x0, z0, x1, z1, y, h in ((-8, -13.9, 8, -13.9, 0, .9), (8, 13.9, -8, 13.9, 0, .9), (-7.4, 12, -7.4, -12, 0, .9), (7.4, -12, 7.4, 12, 0, .9), (-19.3, 22, -19.3, -22, 7.7, .8), (19.3, -22, 19.3, 22, 7.7, .8), (-17, -25.6, 17, -25.6, 7.7, .8)):
        L = math.hypot(x1 - x0, z1 - z0) / 24; quad("p", [(x0, y, z0), (x1, y, z1), (x1, y + h, z1), (x0, y + h, z0)], [(0, 0), (L, 0), (L, 1), (0, 1)], am)
    quad("tavan", [(-30, 17, -30), (30, 17, -30), (30, 17, 30), (-30, 17, 30)], [(0, 0)] * 4, mat("tavan", (.006, .009, .018)))
    lm = mat("lamba", (1, .93, .78), emit=26)
    for i in range(-1, 2):
        for j in range(-3, 5): quad("l", [(i * 6 - .8, 14.9, j * 5 - 2), (i * 6 + .8, 14.9, j * 5 - 2), (i * 6 + .8, 14.9, j * 5 - 1.4), (i * 6 - .8, 14.9, j * 5 - 1.4)], [(0, 0)] * 4, lm)
def props(netH=2.43, acc="#ff5b1f"):
    COL = [srgb(acc)] + H.COL[1:]
    def put(k, x, y, z, ry=0):
        _, V, I = H.pack(k, H.PARTS[k]()); O.COL.update({r: c for r, c in enumerate(COL)}); m = O.to_object(k, V, I, at=T2B((x, y, z)), rot=ry); return m
    keep = dict(O.COL); put("direk", 5, netH, 0); put("direk", -5, netH, 0, math.pi); put("hakem", -5.74, 0, 0)
    for s in (-1, 1):
        for i in range(6): put("sandalye", 6.7, 0, s * (4.5 + i * .6))
    put("masa", 6.55, 0, 0); O.COL.update(keep)
    # ağ: gerçek ip kafesi
    V = []; F = []; r = .0032
    def bar(a, b, w):
        n = len(V); d = Vector(b) - Vector(a); e = Vector((0, w, 0)) if abs(d.x) > abs(d.y) else Vector((w, 0, 0)); f = Vector((0, 0, w)); V.extend([Vector(p) + q for p in (a, b) for q in (e, f, -e, -f)]); F.extend([(n + i, n + (i + 1) % 4, n + 4 + (i + 1) % 4, n + 4 + i) for i in range(4)])
    for i in range(97): bar((-4.8 + i * .1, netH - 1, 0), (-4.8 + i * .1, netH, 0), r)
    for j in range(1, 10): bar((-4.8, netH - j * .1, 0), (4.8, netH - j * .1, 0), r)
    me = bpy.data.meshes.new("ag"); me.from_pydata([T2B(v) for v in V], [], F); me.materials.append(mat("ip", (.02, .02, .025))); link("ag", me)
    wh = mat("bant", (.85, .85, .85), .7); rd = mat("anten", (.8, .02, .02), .5)
    def bx(m, *a): p = H.box(*a, 0, .003); me = bpy.data.meshes.new("k"); me.from_pydata([T2B(v) for v in p.v], [], p.f); me.materials.append(m); link("k", me)
    bx(wh, 0, netH - .035, 0, 9.7, .07, .014); bx(wh, 0, netH - .975, 0, 9.7, .05, .012)
    for s in (-1, 1):
        bx(wh, s * 4.5, netH - .5, 0, .05, 1, .016)
        for i in range(18): bx(wh if i % 2 else rd, s * 4.5, netH - .95 + i * .1, .012, .018, .1, .018)

def light(nm, e, at, look, size, col=(1, 1, 1)):
    l = bpy.data.lights.new(nm, "AREA"); l.energy = e; l.size = size; l.color = col; o = link(nm, l); o.location = T2B(at); o.rotation_euler = (Vector(T2B(look)) - o.location).to_track_quat("-Z", "Y").to_euler()
def camera(at, look, lens, w, h, focus, f=2.8, roll=0.0, name="x"):
    c = bpy.data.objects.new("kam", bpy.data.cameras.new("kam")); sc.collection.objects.link(c); sc.camera = c; c.location = T2B(at); q = (Vector(T2B(look)) - c.location).to_track_quat("-Z", "Y"); c.rotation_euler = q.to_euler(); c.rotation_euler.rotate_axis("Z", roll)
    c.data.lens = lens; c.data.clip_start = .02; c.data.dof.use_dof = True; c.data.dof.focus_distance = (Vector(T2B(focus)) - c.location).length; c.data.dof.aperture_fstop = f
    k = .4 if TASLAK else 1; sc.render.resolution_x = round(w * k); sc.render.resolution_y = round(h * k); sc.render.filepath = os.path.join(VERI, name + ".png"); bpy.ops.render.render(write_still=True); print("çizildi:", name)
def reset():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    w = bpy.data.worlds.get("tanitim") or bpy.data.worlds.new("tanitim"); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND"); bg.inputs[0].default_value = (.10, .15, .28, 1); bg.inputs[1].default_value = .9
def setup():
    sc.render.engine = "CYCLES"; sc.cycles.samples = 24 if TASLAK else 160; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.view_settings.view_transform = "AgX"
    try: sc.view_settings.look = "AgX - Medium High Contrast"
    except Exception: pass
    try:
        pr = bpy.context.preferences.addons["cycles"].preferences
        for t in ("OPTIX", "CUDA", "HIP", "ONEAPI"):
            try: pr.compute_device_type = t
            except Exception: continue
            pr.get_devices(); g = [d for d in pr.devices if d.type == t]
            if g:
                for d in pr.devices: d.use = d.type == t
                sc.cycles.device = "GPU"; print("GPU:", g[0].name); break
    except Exception as e: print("CPU ile çizilecek", e)
    sc.render.image_settings.file_format = "PNG"

US = dict(jersey="#ff5b1f", trim="#ffffff"); THEM = dict(jersey="#143a8c", trim="#ffd23f")
def scene_match():
    """Smaçör file üstünde, karşısında ikili blok"""
    hall(); props()
    el = player("vur", 0, .6, .12, True, 3, skin="#c68a62", hair="#2a1710", shoe="#19c3b2", dy=.14, **US)
    player("blok", .5, -.3, math.pi - .1, True, 2, skin="#f1c7a5", hair="#6b4423", dy=.04, **THEM); player("blok2", 1.28, -.34, math.pi, True, 4, skin="#6e4329", hair="#1b1410", dy=.06, **THEM)
    player("hazir", 2.9, 3.6, .3, True, 4, skin="#6e4329", hair="#1b1410", **US); player("hazir", 3.4, 1.5, .5, True, 0, skin="#9a6440", hair="#1b1410", **US); player("hazir", 3.3, -4.2, math.pi - .4, True, 3, skin="#e0ac84", hair="#3b2416", **THEM)
    light("ana", 620, (-4, 6.5, -2.5), (0, 2.5, .4), 2.4, (1, .95, .88)); light("kenar", 1000, (3.5, 6.5, 5), (0, 2.6, .3), 2, (.7, .85, 1)); light("dolgu", 130, (-4.5, 1.2, .5), (0, 2.2, .4), 4, (1, .82, .7))
    return el

def main():
    setup()
    if YALNIZ in (None, "kapak", "afis"):
        reset(); h = scene_match(); b = h + Vector((.03, .02, -.13)); ball(b)
        if YALNIZ != "afis": camera((-3.35, 1.55, -1.25), (.1, 2.36, -.66), 30, 2048, 1000, h, 1.1, -.05, "kapak")
        if YALNIZ != "kapak": camera((-3.0, .85, -1.35), (.12, 2.32, .22), 25, 1080, 1920, h, 1.1, -.05, "afis")
    if YALNIZ in (None, "ikon"):
        reset(); h = player("kol", .1, 0, .42, True, 3, skin="#c68a62", hair="#2a1710", jersey="#143a8c", trim="#ffffff")
        m = mat("fon", (1, .10, .004), .9, emit=.85); quad("fon", [(-9, -6, 5), (9, -6, 5), (9, 10, 5), (-9, 10, 5)], [(0, 0)] * 4, m)
        ball((-.2, 2.08, -.8), 1.95, (.4, .5, .7)); light("ana", 330, (-2, 4.5, -4.5), (0, 2.2, 0), 2, (1, .96, .9)); light("kenar", 520, (2.5, 4, 2.4), (0, 2.2, 0), 1.5, (1, .85, .6)); light("dolgu", 60, (2.5, 1.5, -4), (0, 2.2, 0), 3, (.7, .85, 1))
        camera((-.05, 2.0, -4.3), (.03, 2.37, 0), 140, 1024, 1024, (0, 2.3, -.4), 11, 0, "ikon")
main()
