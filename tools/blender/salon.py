# -*- coding: utf-8 -*-
"""
Voleybol Yıldızı – salon ekipmanı ve seyirciler (Blender 5.x)

Çalıştırma:
  blender --background --factory-startup --python tools/blender/salon.py -- [--render KLASOR]

Üretilen: src/salon3d.js
  HALL3D.m  : ekipman parçaları (konum int16, normal int8, gölge, renk bölgesi) – renkler oyunda temaya göre verilir
  HALL3D.crowd : 12 seyirci × 2 kare (sakin / coşkulu) WebP; formalar yeşil, oyun takım rengine boyar
Koordinatlar oyundakiyle aynı: x = sağ, y = yukarı, birim metre.
"""
import bpy, sys, os, math, json, base64, struct
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import oyuncu as O
from oyuncu import Part, ell, loft, bvh, occlusion, T2B

ROOT = O.ROOT
ACC, STEEL, DARK, WHITE, WOOD, BLACK, TEAL, GREEN, NAVY = range(9)
COL = [(1, .2, .03), (.6, .66, .72), (.03, .04, .06), (.9, .9, .9), (.5, .26, .1), (.012, .012, .014), (.02, .4, .45), (.06, .3, .06), (.02, .06, .2)]

# ------------------------------------------------------------------ parçalar
def box(cx, cy, cz, w, h, d, reg, b=0.0):
    """b > 0: kenarları kırık kutu"""
    V = []; F = []; X, Y, Z = w / 2, h / 2, d / 2
    if not b:
        V = [(cx + sx * X, cy + sy * Y, cz + sz * Z) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
        F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        return Part(V, F, reg, smooth=20)
    ix = {}
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                for ax, q in enumerate(((X, Y - b, Z - b), (X - b, Y, Z - b), (X - b, Y - b, Z))):
                    ix[sx, sy, sz, ax] = len(V); V.append((cx + sx * q[0], cy + sy * q[1], cz + sz * q[2]))
    c = lambda ax, s, p, q: ix[tuple((s if i == ax else (p if i == (ax + 1) % 3 else q)) for i in range(3)) + (ax,)]
    ctr = Vector((cx, cy, cz))
    def add(f):
        n = (Vector(V[f[1]]) - Vector(V[f[0]])).cross(Vector(V[f[2]]) - Vector(V[f[0]])); m = sum((Vector(V[i]) for i in f), Vector()) / len(f) - ctr
        F.append(tuple(f) if n.dot(m) > 0 else tuple(reversed(f)))
    for ax in range(3):
        for s in (-1, 1): add([c(ax, s, -1, -1), c(ax, s, 1, -1), c(ax, s, 1, 1), c(ax, s, -1, 1)])
    for a in range(3):                                      # kenarlar: a ekseni boyunca
        u, v = (a + 1) % 3, (a + 2) % 3
        for su in (-1, 1):
            for sv in (-1, 1):
                k = lambda sa, ax: ix[tuple(sa if i == a else (su if i == u else sv) for i in range(3)) + (ax,)]
                add([k(-1, u), k(1, u), k(1, v), k(-1, v)])
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1): add([ix[sx, sy, sz, i] for i in range(3)])
    p = Part(V, F, reg, smooth=50); return p

def tube(pts, r, reg, seg=6, r1=None):
    """Kırık çizgi boyunca boru"""
    pts = [Vector(p) for p in pts]; V = []; F = []; n = len(pts); X = None
    for i, p in enumerate(pts):
        d = ((pts[min(i + 1, n - 1)] - p).normalized() + (p - pts[max(i - 1, 0)]).normalized()).normalized()
        if X is None: X = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized()
        X = (X - d * X.dot(d)).normalized(); Z = X.cross(d); q = r if r1 is None else r + (r1 - r) * i / (n - 1)
        for k in range(seg): a = (k + .5) / seg * math.tau; V.append(p + X * math.cos(a) * q + Z * math.sin(a) * q)
    for i in range(n - 1):
        for k in range(seg): a, b = i * seg + k, i * seg + (k + 1) % seg; F.append((a, b, b + seg, a + seg))
    F += [tuple(range(seg - 1, -1, -1)), tuple(range((n - 1) * seg, n * seg))]
    return Part(V, F, reg, smooth=65)

def disc(x, y, z, r, h, reg, seg=10): return tube([(x, y - h / 2, z), (x, y + h / 2, z)], r, reg, seg)

def hakem():
    """Baş hakem kürsüsü: platform üstü y = 1.2; file +x yönünde"""
    P = []; T = 1.2
    for sz in (-1, 1):
        P += [tube([(.26, T, sz * .27), (.36, .03, sz * .36)], .022, STEEL), tube([(-.24, T, sz * .27), (-.62, .03, sz * .33)], .022, STEEL)]
        P += [tube([(.31, .62, sz * .315), (-.43, .62, sz * .3)], .014, STEEL, 4)]
        P += [tube([(-.24, T, sz * .27), (-.24, 2.12, sz * .27), (.24, 2.2, sz * .27), (.26, T, sz * .27)], .018, STEEL)]
    for k in range(4): t = (k + 1) / 5; P.append(box(-.62 + .38 * t, .03 + 1.17 * t, 0, .1, .025, .6, DARK))
    P += [box(0, T, 0, .62, .05, .64, DARK, .012), tube([(.24, 2.2, -.27), (.24, 2.2, .27)], .018, STEEL)]
    P += [box(.345, .66, 0, .09, 1.0, .74, ACC, .03), box(.262, 1.72, 0, .05, .5, .56, ACC, .02)]
    for sz in (-1, 1): P += [disc(.36, .02, sz * .36, .05, .04, BLACK, 8), disc(-.62, .02, sz * .33, .05, .04, BLACK, 8)]
    return P

def direk():
    """Ağ direği: başlangıç noktası filenin üst kenarı (y = 0), aşağı doğru iner"""
    P = [tube([(0, -2.46, 0), (0, .1, 0)], .05, STEEL, 10), ell((0, .1, 0), (.052, .03, .052), STEEL, 4, 10), disc(0, -2.42, 0, .2, .05, STEEL, 12)]
    P += [box(0, -1.45, 0, .27, 1.86, .27, ACC, .06), box(0, -.52, 0, .24, .03, .24, WHITE, .01), box(0, -2.2, 0, .285, .06, .285, WHITE, .02)]
    P += [box(.09, -.24, 0, .1, .2, .11, DARK, .015), tube([(.14, -.24, 0), (.2, -.24, 0), (.2, -.1, 0)], .01, STEEL, 5), ell((.2, -.08, 0), (.018, .03, .018), BLACK, 4, 6)]
    return P

def sandalye():
    P = [box(0, .44, 0, .44, .05, .44, ACC, .018), box(.215, .74, 0, .045, .4, .44, ACC, .018)]
    for sz in (-1, 1): P += [tube([(.23, .92, sz * .19), (.21, .44, sz * .19), (.25, 0, sz * .2)], .014, STEEL, 5), tube([(-.18, .43, sz * .19), (-.21, 0, sz * .2)], .014, STEEL, 5)]
    return P

def masa():
    """Yazı hakemi masası: z boyunca 2.4 m; saha −x yönünde"""
    P = [box(0, .74, 0, .62, .04, 2.5, WHITE, .012), box(-.28, .38, 0, .04, .68, 2.44, NAVY), box(-.305, .4, 0, .015, .34, 2.1, ACC)]
    for sz in (-1, 1): P.append(box(.1, .37, sz * 1.18, .4, .72, .04, DARK))
    for z in (-.7, .1): P += [box(.02, .775, z, .24, .02, .34, BLACK), box(-.1, .88, z, .02, .2, .34, BLACK, .008)]
    P += [box(.05, .8, .75, .16, .1, .3, DARK, .015), box(-.05, .78, 1.05, .2, .04, .16, ACC)]
    return P

def araba():
    """Top arabası (içindeki topları oyun gerçek top modeliyle doldurur)"""
    P = []; w, d = .36, .52
    for sx in (-1, 1):
        for sz in (-1, 1): P += [tube([(sx * w, .1, sz * d), (sx * w, .98, sz * d)], .014, STEEL, 5), ell((sx * w, .05, sz * d), (.03, .05, .05), BLACK, 4, 6)]
    for y in (.5, .98): P.append(tube([(-w, y, -d), (w, y, -d), (w, y, d), (-w, y, d), (-w, y, -d)], .013, STEEL, 5))
    P.append(box(0, .5, 0, w * 2, .02, d * 2, NAVY))
    return P

def kamera():
    """Yayın kamerası; −z yönüne değil, saha merkezine çevrilerek konur (mercek +z)"""
    P = [tube([(0, 1.25, 0), (math.sin(a) * .5, 0, math.cos(a) * .5)], .02, DARK, 5) for a in (0, 2.094, 4.189)]
    P += [disc(0, 1.27, 0, .08, .08, DARK), box(0, 1.47, -.05, .2, .26, .5, DARK, .03), tube([(0, 1.49, .2), (0, 1.49, .5)], .07, BLACK, 10), tube([(0, 1.49, .48), (0, 1.49, .56)], .09, DARK, 10)]
    P += [box(0, 1.65, -.12, .06, .06, .3, BLACK), box(-.15, 1.56, -.18, .1, .1, .16, BLACK, .01), box(.105, 1.5, -.05, .012, .1, .2, ACC), tube([(.02, 1.3, -.1), (.1, 1.18, -.6)], .013, STEEL, 5)]
    return P

def kasa():
    """Havlu/su kutusu"""
    P = [box(0, .17, 0, .5, .34, .34, NAVY, .03), box(0, .355, 0, .52, .05, .36, WHITE, .015)]
    for i in range(3): P += [disc((i - 1) * .13, .47, .02, .033, .18, TEAL, 7), disc((i - 1) * .13, .575, .02, .018, .03, WHITE, 6)]
    return P

def makas():
    """Çatı makası: 17 m, x boyunca"""
    L = 17; n = 9; P = [tube([(-L / 2, 0, z), (L / 2, 0, z)], .06, STEEL, 4) for z in (-.35, .35)] + [tube([(-L / 2, .8, 0), (L / 2, .8, 0)], .07, STEEL, 4)]
    for i in range(n):
        x0 = -L / 2 + i * L / n; xm = x0 + L / n / 2; x1 = x0 + L / n
        for z in (-.35, .35): P.append(tube([(x0, 0, z), (xm, .8, 0), (x1, 0, z)], .03, STEEL, 3))
    return P

def semsiye():
    P = [tube([(0, 0, 0), (0, 2.3, 0)], .028, WHITE, 6)]; n = 12; V = [(0, 2.42, 0)]; F = []; R = []
    for i in range(n): a = i / n * math.tau; V.append((math.sin(a) * .72, 2.3, math.cos(a) * .72))
    for i in range(n): a = i / n * math.tau; V.append((math.sin(a) * 1.35, 1.94, math.cos(a) * 1.35))
    for i in range(n): a = i / n * math.tau; V.append((math.sin(a) * 1.35, 1.8, math.cos(a) * 1.35))
    for i in range(n):
        j = (i + 1) % n; r = ACC if i % 2 else WHITE; F += [(0, 1 + i, 1 + j), (1 + i, 1 + n + i, 1 + n + j, 1 + j), (1 + n + i, 1 + 2 * n + i, 1 + 2 * n + j, 1 + n + j)]; R += [r] * 3
    top = Part(V, F, R, smooth=40); under = Part(V, F, R, smooth=40); under.f = [tuple(reversed(f)) for f in under.f]; under.v = [v - Vector((0, .01, 0)) for v in under.v]
    return P + [top, under]

def sezlong():
    P = [box(0, .32, .25, .62, .05, 1.3, WHITE, .015)]; b = box(0, 0, -.33, .62, .05, .7, ACC, .015); c, s = math.cos(.7), math.sin(.7)
    b.map(lambda p: Vector((p.x, .33 + p.y * c - p.z * s, -.38 + p.z * c + p.y * s + .02))); P.append(b)
    for sx in (-1, 1):
        for z in (-.3, .8): P.append(box(sx * .27, .15, z, .05, .3, .05, WOOD))
    return P

def palmiye():
    pts = [(0, 0, 0), (.12, 1.3, 0), (.32, 2.7, .04), (.62, 4.1, .08), (.95, 5.2, .1)]; P = []
    P.append(tube(pts, .18, WOOD, 8, .1))
    top = Vector(pts[-1])
    for k in range(9):
        a = k / 9 * math.tau + .3; L = 2.1 + .3 * (k % 2); drop = 1.25 - .5 * (k % 3) / 2; D = Vector((math.sin(a), 0, math.cos(a))); S = D.cross(Vector((0, 1, 0))); V = []; F = []; m = 6
        for i in range(m + 1):
            t = i / m; c = top + D * L * t + Vector((0, .55 * math.sin(t * 2.2) - drop * t * t * 1.5, 0)); w = .36 * math.sin(min(1, t * 1.25 + .12) * math.pi * .86) + .02
            V += [c + S * w - Vector((0, w * .55, 0)), c, c - S * w - Vector((0, w * .55, 0))]
        for i in range(m):
            b = i * 3; F += [(b, b + 1, b + 4, b + 3), (b + 1, b + 2, b + 5, b + 4)]
        u = Part(V, F, GREEN, smooth=30); d = Part(V, F, GREEN, smooth=30)
        if (u.v[1] - u.v[0]).cross(u.v[3] - u.v[0]).dot(Vector((0, 1, 0))) < 0: u.f = [tuple(reversed(f)) for f in F]
        else: u.f = list(F)
        d.f = [tuple(reversed(f)) for f in u.f]; d.v = [v - Vector((0, .012, 0)) for v in d.v]; P += [u, d]
    for k in range(4): P.append(ell((top.x + math.sin(k * 1.6) * .16, top.y - .15, top.z + math.cos(k * 1.6) * .16), (.11, .13, .11), WOOD, 5, 7))
    return P

PARTS = {"hakem": hakem, "direk": direk, "sandalye": sandalye, "masa": masa, "araba": araba, "kamera": kamera, "kasa": kasa, "makas": makas, "semsiye": semsiye, "sezlong": sezlong, "palmiye": palmiye}

def pack(name, parts):
    tree = bvh(parts); V = []; I = []; mx = 0
    for p in parts:
        tri = [((f[0], f[i], f[i + 1]), r) for f, r in zip(p.f, p.r) for i in range(1, len(f) - 1)]; at = [[] for _ in p.v]; fn = []
        for k, (t, _) in enumerate(tri):
            fn.append((p.v[t[1]] - p.v[t[0]]).cross(p.v[t[2]] - p.v[t[0]]))
            for i in t: at[i].append(k)
        lim = math.cos(math.radians(p.smooth)); seen = {}
        for k, (t, r) in enumerate(tri):
            if fn[k].length < 1e-12: continue
            u = fn[k].normalized()
            for i in t:
                n = sum((fn[q] for q in at[i] if fn[q].length > 1e-12 and fn[q].normalized().dot(u) > lim), Vector()).normalized()
                key = (i, r, round(n.x * 20), round(n.y * 20), round(n.z * 20))
                if key not in seen:
                    seen[key] = len(V); V.append((p.v[i], n, 1 - (1 - occlusion(tree, p.v[i] + n * .004, n, .45)) * .7, r)); mx = max(mx, *(abs(c) for c in p.v[i]))
                I.append(seen[key])
    sc = math.floor(32000 / mx); g = lambda c: max(-127, min(127, round(c * 127)))
    raw = b"".join(struct.pack("<3h", *(round(c * sc) for c in v[0])) for v in V) + struct.pack("<%dH" % len(I), *I)
    raw += b"".join(struct.pack("<3b", *map(g, v[1])) for v in V) + bytes(round(max(0, min(1, v[2])) * 255) for v in V) + bytes(v[3] for v in V)
    print("  %-9s %5d köşe %5d üçgen %6d bayt" % (name, len(V), len(I) // 3, len(raw)))
    return {"n": len(V), "i": len(I), "s": sc, "d": base64.b64encode(raw).decode()}, V, I

# ------------------------------------------------------------------ seyirciler
CW, CH, CN = 64, 144, 12; UW = .6; UH = UW * CH / CW; Y0 = .84
SK = [(.80, .50, .34), (.68, .41, .25), (.50, .27, .15), (.30, .15, .08), (.14, .065, .035)]
HR = [(.02, .012, .008), (.07, .03, .015), (.22, .11, .045), (.5, .33, .12), (.55, .5, .42), (.3, .07, .03)]
CALM = [
  {"uaL":(.3,0,-.04),"uaR":(.3,0,.04),"laL":(1.2,0,.55),"laR":(1.2,0,-.55)},
  {"uaL":(.06,0,-.07),"uaR":(.06,0,.07),"laL":(.4,0,0),"laR":(.4,0,0)},
  {"uaL":(.6,0,-.02),"uaR":(.6,0,.02),"laL":(1.7,0,.4),"laR":(1.7,0,-.4)},
  {"uaL":(.3,0,-.04),"uaR":(.45,0,.02),"laL":(1.1,0,.8),"laR":(2.2,0,-.2)}]
HOT = [
  {"uaL":(2.95,0,-.10),"uaR":(2.95,0,.10),"laL":(.2,0,.12),"laR":(.2,0,-.12)},
  {"uaL":(2.75,0,-.10),"uaR":(.35,0,.04),"laL":(.35,0,.1),"laR":(1.5,0,-.5)},
  {"uaL":(1.1,0,-.02),"uaR":(1.1,0,.02),"laL":(1.5,0,.45),"laR":(1.5,0,-.45)},
  {"uaL":(.35,0,-.04),"uaR":(2.8,0,.10),"laL":(1.5,0,.5),"laR":(.3,0,-.1)}]

def tisort(V):
    """Atlet yerine kısa kollu tişört: üst kol derisini forma bölgesine çevirir"""
    return [(q[0], q[1], q[2], O.JERSEY if q[3] == O.SKIN and .115 < abs(q[0].x) < .36 and 1.3 < q[0].y < 1.56 else q[3], q[4]) for q in V]

def crowd(path):
    s = bpy.context.scene; O.LOD = .5; body = {}; hairs = {}
    for f in (0, 1): _, V, I = O.pack("ML" if not f else "FL", O.body(bool(f)), groups={"e": ("t",), "x": ("t",)}); body[f] = (tisort(V), I)
    for h in range(5): _, V, I = O.pack("h%d" % h, O.hair(h), dist=.05); hairs[h] = (V, I)
    w = bpy.data.worlds.new("seyirci"); s.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND"); bg.inputs[0].default_value = (.8, .86, 1, 1); bg.inputs[1].default_value = .75
    l = bpy.data.lights.new("gunes", "SUN"); l.energy = 2.6; o = bpy.data.objects.new("gunes", l); o.rotation_euler = Vector((-.35, -1, -1.1)).to_track_quat("-Z", "Y").to_euler(); s.collection.objects.link(o)
    s.render.engine = "BLENDER_EEVEE"; s.view_settings.view_transform = "Standard"; base = dict(O.COL)
    for row, poses in enumerate((HOT, CALM)):
        for i in range(CN):
            f = i % 2; h = (0, 3, 1, 2, 4, 3, 0, 4, 5, 2, 0, 3)[i]; V, I = body[f]; V = list(V); I = list(I)
            if h < 5: n = len(V); V += hairs[h][0]; I += [k + n for k in hairs[h][1]]
            r = dict(poses[(i * 5 + row) % 4]); r["head"] = ((.06, .22, 0), (0, -.25, 0), (.1, 0, 0))[i % 3]; r["spine"] = (-.06, ((i * 7) % 5 - 2) * .06, 0)
            A = [(Vector((q[0].x, max(q[0].y, Y0), q[0].z)),) + tuple(q[1:]) for q in O.pose(V, bool(f), r)]
            J = [k for t in range(0, len(I), 3) if max(A[I[t + d]][0].y for d in range(3)) > Y0 + 1e-4 for k in I[t:t + 3]]
            O.COL.update({O.SKIN: SK[(i * 3 + 1) % 5], O.HAIR: HR[(i * 5 + 2) % 6] if (i * 3 + 1) % 5 < 2 else HR[i % 2], O.JERSEY: (.0, .62, .0), O.TRIM: (.0, .4, .0)})
            O.to_object("s%d_%d" % (row, i), A, J, at=((i + .5) * UW, 0, (1 - row) * UH))
    O.COL.update(base)
    c = bpy.data.objects.new("orto", bpy.data.cameras.new("orto")); s.collection.objects.link(c); s.camera = c; c.data.type = "ORTHO"; c.data.ortho_scale = CN * UW
    c.location = (CN * UW / 2, 8, Y0 + UH); c.rotation_euler = (math.pi / 2, 0, math.pi)
    R = s.render; R.resolution_x = CN * CW; R.resolution_y = 2 * CH; R.film_transparent = True; R.image_settings.file_format = "WEBP"; R.image_settings.color_mode = "RGBA"; R.image_settings.quality = 30
    R.filepath = path; bpy.ops.render.render(write_still=True); d = open(path, "rb").read(); print("  seyirci   %d bayt" % len(d)); return base64.b64encode(d).decode()

def main():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    print("Ekipman:"); out = {}; geo = {}
    for k, fn in PARTS.items(): out[k], V, I = pack(k, fn()); geo[k] = (V, I)
    rd = O.arg("--render"); tmp = os.path.join(rd or bpy.app.tempdir, "seyirci.webp")
    if rd: os.makedirs(rd, exist_ok=True)
    cr = crowd(tmp)
    js = "/* OTOMATİK ÜRETİLDİ – elle düzenleme. Kaynak: tools/blender/salon.py (Blender) */\nconst HALL3D=" + json.dumps({"m": out, "crowd": {"w": CW, "h": CH, "n": CN, "d": cr}}, separators=(",", ":")) + ";\n"
    with open(os.path.join(ROOT, "src", "salon3d.js"), "w", encoding="utf-8", newline="\n") as f: f.write(js)
    print("src/salon3d.js: %d bayt" % len(js))
    if not rd: return
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    s = bpy.context.scene; s.render.film_transparent = False; s.render.image_settings.file_format = "PNG"; O.scene()
    for l in ("ana", "dolgu", "arka"): bpy.data.lights[l].energy *= 9; bpy.data.lights[l].size = 6; bpy.data.objects[l].location *= 1.8
    for r, c in enumerate(COL): O.COL[r] = c
    x = -7
    for k, dx, up, rot in (("hakem", 1.3, 0, 2.4), ("direk", 1.2, 2.46, .5), ("sandalye", 1.1, 0, 2.6), ("masa", 2.4, 0, 1.2), ("araba", 1.5, 0, .5), ("kamera", 1.3, 0, 2.7), ("kasa", 1.6, 0, .3), ("semsiye", 2.0, 0, 0), ("sezlong", 2.6, 0, .6), ("palmiye", 0, 0, .3)):
        O.to_object(k, geo[k][0], geo[k][1], at=(x, 0, up), rot=rot); x += dx
    O.shot(os.path.join(rd, "ekipman.png"), (.6, 17, 3.2), (.6, 0, 1.7), 36, 2000, 800)

if __name__ == "__main__": main()
