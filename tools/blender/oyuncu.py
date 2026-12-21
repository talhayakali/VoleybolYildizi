# -*- coding: utf-8 -*-
"""
Voleybol Yıldızı – oyuncu modelleri (Blender 5.x)

Çalıştırma:
  blender --background --factory-startup --python tools/blender/oyuncu.py -- [--render KLASOR] [--blend DOSYA]

Üretilen: src/models3d.js  (base64 + nicemlenmiş diziler; oyuna build.sh ile gömülür)

Koordinatlar oyundakiyle aynı yazılır (Three.js): x = sağ, y = yukarı, oyuncu −z yönüne bakar.
Gövde T-DURUŞUNDA modellenir (kollar yana açık); böylece kol yukarı kalkınca omuz ezilmez.
Eklem noktaları src/arena3d.js içindeki bonePos() ile BİREBİR aynı olmalı; animasyonlar o iskelete göre.
Renkler modele gömülmez: her yüzeyin bir "bölge" numarası vardır (REG), oyun rengi ona göre verir.
"""
import bpy, sys, os, math, json, base64, struct
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name): return argv[argv.index(name) + 1] if name in argv else None

BONES = ["root","hips","spine","head","uaL","laL","haL","uaR","laR","haR","thL","shL","ftL","thR","shR","ftR","clL","twL","clR","twR"]  # cl/tw: omuz yardımcı kemikleri
BI = {b: i for i, b in enumerate(BONES)}
# bölge numaraları (arena3d.js → regionColors ile aynı sıra)
SKIN, JERSEY, TRIM, HAIR, SHOE, WHITE, PAD, BLACK, EYE, LIP, NAIL = range(11)

# ------------------------------------------------------------------ yardımcılar
def lerp(a, b, t): return a + (b - a) * t
def sstep(x, a, b):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def spow(v, p): return math.copysign(abs(v) ** p, v)

class Part:
    """verts: [Vector], faces: [tuple], reg: [int]; w: fn(Vector)->[(kemik,ağırlık)…]; ao: gölgeleme grubu"""
    def __init__(s, verts, faces, reg, w=None, ao="a", smooth=55):
        s.v = [Vector(p) for p in verts]; s.f = [tuple(f) for f in faces]
        s.r = list(reg) if isinstance(reg, (list, tuple)) else [reg] * len(s.f)
        s.w = w; s.ao = ao; s.smooth = smooth; s.orient()
    def orient(s):
        vol = 0.0
        for f in s.f:
            for i in range(1, len(f) - 1): vol += s.v[f[0]].dot(s.v[f[i]].cross(s.v[f[i + 1]]))
        if vol < 0: s.f = [tuple(reversed(f)) for f in s.f]
    def map(s, fn):
        s.v = [Vector(fn(p)) for p in s.v]; s.orient(); return s
    def copy(s):
        p = Part(s.v, s.f, s.r, s.w, s.ao, s.smooth); return p

def pchip(ctrl, sub):
    """Kontrol halkaları arasında taşma yapmayan yumuşak geçiş."""
    n = len(ctrl); k = len(ctrl[0]); out = []
    def slope(i, c):
        if i == 0: return ctrl[1][c] - ctrl[0][c]
        if i == n - 1: return ctrl[-1][c] - ctrl[-2][c]
        a = ctrl[i][c] - ctrl[i - 1][c]; b = ctrl[i + 1][c] - ctrl[i][c]
        return 0.0 if a * b <= 0 else 2 * a * b / (a + b)
    for i in range(n - 1):
        m = sub[i] if isinstance(sub, (list, tuple)) else sub
        for j in range(m):
            t = j / m; row = []
            for c in range(k):
                p0, p1 = ctrl[i][c], ctrl[i + 1][c]; m0, m1 = slope(i, c), slope(i + 1, c); t2, t3 = t * t, t * t * t
                row.append((2*t3 - 3*t2 + 1) * p0 + (t3 - 2*t2 + t) * m0 + (-2*t3 + 3*t2) * p1 + (t3 - t2) * m1)
            out.append(row)
    out.append(list(ctrl[-1])); return out

def loft(ctrl, seg, sub, reg, w=None, ao="a", n=2.0, smooth=55):
    """ctrl: (y, cx, cz, rx, rz_ön, rz_arka). reg: sabit ya da fn(y, açı)."""
    rings = pchip(ctrl, sub); V = []; F = []; R = []
    for y, cx, cz, rx, rf, rb in rings:
        for i in range(seg):
            a = i / seg * math.tau; sx, cz_ = math.sin(a), math.cos(a)
            V.append((cx + rx * spow(sx, 2 / n), y, cz + (rb if cz_ > 0 else rf) * spow(cz_, 2 / n)))
    for k in range(len(rings) - 1):
        for i in range(seg):
            a, b = k * seg + i, k * seg + (i + 1) % seg
            F.append((a, b, b + seg, a + seg))
            ym = (rings[k][0] + rings[k + 1][0]) / 2; an = (i + .5) / seg * math.tau
            R.append(reg(ym, an) if callable(reg) else reg)
    for k in (0, len(rings) - 1):
        c = len(V); r = rings[k]; V.append((r[1], r[0], r[2]))
        for i in range(seg):
            a, b = k * seg + i, k * seg + (i + 1) % seg
            F.append((c, b, a) if k == 0 else (c, a, b)); R.append(R[0] if k == 0 else R[(k - 1) * seg])
    return Part(V, F, R, w, ao, smooth)

def ell(c, r, reg=SKIN, lat=8, lon=12, w=None, ao="a", rot=None):
    V = [(0, 1, 0)]; F = []
    for i in range(1, lat):
        ph = i / lat * math.pi
        for j in range(lon):
            a = j / lon * math.tau; V.append((math.sin(a) * math.sin(ph), math.cos(ph), math.cos(a) * math.sin(ph)))
    V.append((0, -1, 0)); last = len(V) - 1
    for j in range(lon):
        j2 = (j + 1) % lon; F.append((0, 1 + j, 1 + j2)); F.append((last, last - lon + j2, last - lon + j))
        for i in range(lat - 2): a = 1 + i * lon; F.append((a + j, a + lon + j, a + lon + j2, a + j2))
    P = []
    for p in V:
        q = Vector((p[0] * r[0], p[1] * r[1], p[2] * r[2]))
        if rot: q = Vector(rot(q))
        P.append(q + Vector(c))
    return Part(P, F, reg, w, ao)

def capsule(p0, p1, r0, r1, reg=SKIN, seg=12, flat=1.0):
    """Uçları yuvarlak, incelen çubuk. flat: z yönünde yassılık."""
    p0, p1 = Vector(p0), Vector(p1); d = (p1 - p0); L = d.length; d.normalize()
    up = Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0)); X = d.cross(up).normalized(); Z = X.cross(d)
    prof = [(-r0 * math.cos(t), r0 * math.sin(t)) for t in (.35, .8, 1.2, 1.57)]
    prof += [(L * u, lerp(r0, r1, u)) for u in (.25, .5, .75)]
    prof += [(L + r1 * math.sin(t), r1 * math.cos(t)) for t in (0, .4, .8, 1.2)]
    V = []; F = []
    for h, r in prof:
        for i in range(seg): a = i / seg * math.tau; V.append(p0 + d * h + X * math.sin(a) * r + Z * math.cos(a) * r * flat)
    for k in range(len(prof) - 1):
        for i in range(seg): a, b = k * seg + i, k * seg + (i + 1) % seg; F.append((a, b, b + seg, a + seg))
    F.append(tuple(range(seg - 1, -1, -1))); n = (len(prof) - 1) * seg; F.append(tuple(range(n, n + seg)))
    return Part(V, F, reg)

def ribbon(pts, r, reg, flat=.6):
    """Yüz çizgileri için 4 kenarlı, uçları incelen şerit."""
    V = []; F = []; n = len(pts)
    for i, p in enumerate(pts):
        e = r * (.35 if i in (0, n - 1) else 1.0)
        V += [p + Vector((0, e, 0)), p + Vector((0, 0, -e * flat)), p + Vector((0, -e, 0)), p + Vector((0, 0, e))]
    for i in range(n - 1):
        for j in range(4): a, b = i * 4 + j, i * 4 + (j + 1) % 4; F.append((a, b, b + 4, a + 4))
    F += [(3, 2, 1, 0), tuple(range((n - 1) * 4, n * 4))]
    return Part(V, F, reg, W_HEAD, "e", 180)

T2B = lambda p: (p[0], -p[2], p[1])      # three → blender
B2T = lambda p: (p[0], p[2], -p[1])      # blender → three

def remesh(parts, voxel, smooth_it, tris, reg=SKIN, w=None, ao="a", post=None, smooth=180):
    """Parçaları Blender'ın voxel remesh'i ile tek yüzeyde birleştirir, yumuşatır, sadeleştirir."""
    V = []; F = []
    for p in parts:
        o = len(V); V += [T2B(v) for v in p.v]; F += [tuple(i + o for i in f) for f in p.f]
    me = bpy.data.meshes.new("tmp"); me.from_pydata(V, [], F); me.update()
    ob = bpy.data.objects.new("tmp", me); bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new("r", "REMESH"); m.mode = "VOXEL"; m.voxel_size = voxel
    if smooth_it: m = ob.modifiers.new("s", "SMOOTH"); m.factor = .5; m.iterations = smooth_it
    dg = bpy.context.evaluated_depsgraph_get(); n = sum(len(p.vertices) - 2 for p in ob.evaluated_get(dg).to_mesh().polygons)
    m = ob.modifiers.new("t", "TRIANGULATE")
    m = ob.modifiers.new("d", "DECIMATE"); m.ratio = min(1.0, tris / max(1, n))
    dg = bpy.context.evaluated_depsgraph_get(); e = ob.evaluated_get(dg).to_mesh()
    P = Part([B2T(v.co) for v in e.vertices], [tuple(p.vertices) for p in e.polygons], reg, w, ao, smooth)
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    if post: P.map(post)
    return P

def cut_below(p, y_at):
    """y < y_at(z) olan kısmı düz bir kesikle atar (saç çizgisi). Kesik yüzü kapatır."""
    import bmesh
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in p.v]
    for f in {tuple(sorted(f)): f for f in p.f}.values(): bm.faces.new([vs[i] for i in f])
    z0, z1 = -.1, .1; a, b = Vector((0, y_at(z0), z0)), Vector((0, y_at(z1), z1)); d = (b - a).normalized()
    no = Vector((1, 0, 0)).cross(d); no = no if no.y > 0 else -no
    g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=a, plane_no=no, clear_inner=True)
    ed = [e for e in g["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
    bmesh.ops.holes_fill(bm, edges=ed, sides=0); bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.verts.index_update(); P = Part([v.co.copy() for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces], p.r[0], p.w, p.ao, p.smooth)
    bm.free(); return P

def bvh(parts):
    V = []; F = []
    for p in parts:
        o = len(V); V += p.v; F += [tuple(i + o for i in f) for f in p.f]
    return BVHTree.FromPolygons(V, F)

# ------------------------------------------------------------------ el
# Sağ el; bilek y=0, parmaklar +y, avuç −z, başparmak −x.
FING = [(-.0315, .097, -.17, .076, .0094), (-.0105, .102, -.05, .085, .0098), (.0108, .098, .06, .078, .0094), (.0308, .087, .19, .060, .0082)]
def finger_axis(i):
    x, y, a, L, r = FING[i]; return Vector((x, y, -.001)), Vector((math.sin(a), math.cos(a), -.04)).normalized(), L, r
def hand_shapes():
    S = [ell((0, .056, 0), (.041, .055, .0155), lat=12, lon=18), ell((-.021, .034, -.0075), (.0205, .032, .0155), lat=10, lon=14), ell((.022, .038, -.006), (.019, .036, .0135), lat=10, lon=14),
         ell((0, 0, 0), (.0275, .024, .0205), lat=12, lon=16), capsule((0, 0, 0), (0, .050, -.001), .0265, .037, seg=20, flat=.60), capsule((-.012, .03, -.002), (-.022, .088, -.001), .017, .014, flat=.85), capsule((.012, .03, -.002), (.023, .080, -.001), .017, .013, flat=.85)]
    for i in range(4):
        b, d, L, r = finger_axis(i); m = b + d * L * .48
        S += [capsule(b - d * .022, m, r * 1.12, r * 1.0), capsule(m, b + d * (L - r * .8), r * 1.03, r * .84)]
    S += [capsule((-.018, .024, -.006), (-.0475, .054, -.013), .0165, .0125), capsule((-.0475, .054, -.013), (-.0625, .083, -.017), .0122, .0098)]
    return S
# ------------------------------------------------------------------ baş
HC = (0, 1.680, 0); HS = 1.0
def hp(x, y, z): return (HC[0] + x * HS, HC[1] + y * HS, HC[2] + z * HS)
W_HEAD = lambda p: [(BI["head"], 1.0)]
def head_shapes(fem):
    j = .90 if fem else 1.0; H = lambda *r: tuple(c * HS for c in r)
    S = [ell(hp(0, .030, .014), H(.0905, .098, .103), lat=14, lon=20), ell(hp(0, -.012, -.018), H(.0800 * (.97 if fem else 1), .094, .083), lat=14, lon=20),
         ell(hp(0, -.062, -.026), H(.0660 * j, .054, .062), lat=12, lon=16), ell(hp(0, -.100, -.052), H(.0300 * j, .022, .030), lat=10, lon=12),      # çene
         ell(hp(-.038, -.040, -.050), H(.033, .038, .036), lat=10, lon=12), ell(hp(.038, -.040, -.050), H(.033, .038, .036), lat=10, lon=12),          # yanak
         ell(hp(0, .036, -.074), H(.056, .014, .022), lat=10, lon=14), ell(hp(0, -.066, -.076), H(.027, .016, .018), lat=10, lon=12),                  # kaş kemeri, ağız çevresi
         capsule(hp(0, .016, -.096), hp(0, -.026, -.113), .0085 * j * HS, .0120 * j * HS), ell(hp(-.010, -.031, -.103), H(.0095, .008, .011)), ell(hp(.010, -.031, -.103), H(.0095, .008, .011))]
    for s in (-1, 1):   # kulaklar
        S += [ell(hp(s * .0885, -.004, .012), H(.010, .027, .018), lat=10, lon=12, rot=lambda q, s=s: (q.x + q.z * .35 * s, q.y, q.z))]
    return S
def head(fem):
    h = remesh(head_shapes(fem), .0040, 7, int(760 * LOD), SKIN, W_HEAD, "t"); t = bvh([h]); P = [h]
    def on(x, y): r = t.ray_cast(Vector(hp(x, y, -.5)), Vector((0, 0, 1)))[0]; return r if r else Vector(hp(x, y, -.1))
    eh = .0072 if fem else .0060
    for s in (-1, 1):
        ex, ey = s * .0345, .004; c = on(ex, ey)
        tilt = lambda q, s=s: (q.x, q.y + q.x * .07 * s, q.z + q.x * s * .34)
        P.append(ell(c + Vector((0, 0, .0012)), (.0155, eh, .0050), EYE, 6, 10, W_HEAD, "e", rot=tilt))
        P.append(ell(c + Vector((-s * .0012, .0006, -.0030)), (.0064, min(.0066, eh * .98), .0024), BLACK, 6, 10, W_HEAD, "e"))
        P.append(ell(c + Vector((-.0022, .0022, -.0052)), (.0014, .0014, .0006), WHITE, 4, 5, W_HEAD, "e"))
        P.append(ribbon([on(ex + u * .0160, ey + eh * (1 - u * u * .85)) + Vector((0, 0, -.0020)) for u in (-1, -.5, 0, .5, 1)], 0.0023 if fem else .0015, BLACK))
        P.append(ribbon([on(ex + u * .0200, ey + .0205 + (.0040 if fem else .0022) * (1 - u * u) - u * s * .0022) + Vector((0, 0, -.0010)) for u in (-1, -.5, 0, .5, 1)], .0026 if fem else .0042, HAIR))
    P.append(ribbon([on(u * .0225, -.066 + u * u * .0026) + Vector((0, 0, -.0006)) for u in (-1, -.5, 0, .5, 1)], .0048 if fem else .0034, LIP))
    return P

# ------------------------------------------------------------------ saç (başa sabit; tüm oyuncularda ortak)
def cap(grow, y_front, y_back, extra=(), voxel=.006, tris=300, sm=4):
    g = grow
    S = [ell(hp(0, .030, .014), (.0905 * HS + g, .098 * HS + g, .103 * HS + g), HAIR, 16, 22, W_HEAD, "x")]
    c = cut_below(S[0], lambda z: HC[1] + lerp(y_front, y_back, (z + .1) / .2) * HS)
    return remesh([c] + list(extra), voxel, sm, tris, HAIR, W_HEAD, "x")
def hair(style):
    if style == 1: return [cap(.0040, .076, -.052, tris=240, sm=2)]
    if style == 0:   # kısa: üstte hacim, öne taranmış perçem
        ex = [ell(hp(x, .112 + abs(x) * -.35, z), (.034, .026, .036), lat=8, lon=10) for x, z in ((-.045, -.045), (-.015, -.062), (.018, -.060), (.048, -.040), (-.035, .0), (.0, -.015), (.036, .005), (0, .045))]
        ex += [ell(hp(.012, .098, -.082), (.050, .024, .022), lat=8, lon=12, rot=lambda q: (q.x, q.y + q.x * .22, q.z))]
        return [cap(.0095, .076, -.058, ex, tris=430)]
    if style == 4:   # kıvırcık
        ex = []; N = 70
        for i in range(N):
            y = 1 - 2 * (i + .5) / N; r = math.sqrt(1 - y * y); a = i * 2.39996
            p = Vector((math.cos(a) * r * .100, .034 + y * .108, .014 + math.sin(a) * r * .112))
            if p.y < lerp(.082, -.055, (p.z + .1) / .2): continue
            ex.append(ell(hp(*p), (.0250, .0250, .0250), lat=7, lon=9))
        return [cap(.0110, .072, -.060, ex, tris=640, sm=2, voxel=.005)]
    parts = [cap(.0075, .088, -.072, [], tris=300)]
    if style == 2:
        parts += [remesh([ell(hp(0, .118, .078), (.041, .038, .040), lat=10, lon=14), ell(hp(.014, .128, .090), (.030, .028, .030), lat=8, lon=12)], .005, 3, 170, HAIR, W_HEAD, "x"),
                  ell(hp(0, .098, .066), (.030, .012, .030), PAD, 5, 12, W_HEAD, "x", rot=lambda q: (q.x, q.y * .8 - q.z * .55, q.z * .8 + q.y * .55))]
    if style == 3:
        pts = [(0, .070, .112), (0, .074, .140), (0, .046, .166), (0, -.004, .178), (0, -.060, .176), (0, -.112, .166), (.002, -.158, .152)]; rr = [.020, .029, .034, .035, .031, .022, .009]
        parts += [remesh([capsule(hp(*a), hp(*b), ra, rb, seg=12, flat=.85) for a, b, ra, rb in zip(pts, pts[1:], rr, rr[1:])], .006, 3, 230, HAIR, W_HEAD, "x"),
                  ell(hp(0, .071, .120), (.026, .026, .011), PAD, 6, 12, W_HEAD, "x")]
    return parts

# ------------------------------------------------------------------ gövde
SHY = 1.45; LOD = 1.0
def tpose(p, s, sx):
    """Kol aşağıdayken verilen noktayı T-duruşuna (kol yana) çevirir."""
    x, y = p[0] - s * sx, p[1] - SHY
    return (s * sx + (-y if s > 0 else y), SHY + (x if s > 0 else -x), p[2])

def cuts(p, planes):
    """Yüzeyi düzlemlerle böler (silmez); bölge sınırları temiz çizgi olur. planes: (nokta, normal, süzgeç(merkez))"""
    import bmesh
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in p.v]
    for f in {tuple(sorted(f)): f for f in p.f}.values(): bm.faces.new([vs[i] for i in f])
    for co, no, flt, clear in planes:
        fs = [f for f in bm.faces if flt(f.calc_center_median())]
        g = list({v for f in fs for v in f.verts}) + list({e for f in fs for e in f.edges}) + fs
        r = bmesh.ops.bisect_plane(bm, geom=g, dist=.0004, plane_co=co, plane_no=no, clear_inner=clear)
        if clear: bmesh.ops.holes_fill(bm, edges=[e for e in r["geom_cut"] if isinstance(e, bmesh.types.BMEdge)], sides=0)
    bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.verts.index_update()
    P = Part([v.co.copy() for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces], SKIN, p.w, p.ao, p.smooth); bm.free(); return P

def dress(p, region, puff, rim=TRIM):
    """region(merkez) → bölge. Ten dışındaki yüzleri normali boyunca puff(v) kadar kabartır, kenara kumaş kalınlığı ekler."""
    R = [region((p.v[f[0]] + p.v[f[1]] + p.v[f[2]]) / 3) for f in p.f]
    n = [Vector((0, 0, 0)) for _ in p.v]
    for f in p.f:
        k = (p.v[f[1]] - p.v[f[0]]).cross(p.v[f[2]] - p.v[f[0]])
        for i in f: n[i] += k
    V = list(p.v); up = {}; F = []; RR = []; ed = {}
    def cl(i):
        if i not in up: up[i] = len(V); V.append(p.v[i] + n[i].normalized() * puff(p.v[i]))
        return up[i]
    for f, r in zip(p.f, R):
        c = r != SKIN
        F.append(tuple(cl(i) for i in f) if c else f); RR.append(r)
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): ed.setdefault((min(a, b), max(a, b)), []).append((c, a, b))
    for e in ed.values():
        if len(e) == 2 and e[0][0] != e[1][0]:
            c, a, b = e[0] if e[0][0] else e[1]; F.append((cl(b), cl(a), a, b)); RR.append(rim)
    q = Part.__new__(Part); q.v = V; q.f = F; q.r = RR; q.w = p.w; q.ao = p.ao; q.smooth = p.smooth; return q

def upper_weights(sx, b):
    """Omurga → omuz yardımcısı → üst kol burgu yardımcısı → üst kol → ön kol zinciri (en çok 2 kemik karışır)."""
    def w(p):
        s = "R" if p.x > 0 else "L"; u = abs(p.x) - sx - max(0.0, 1.405 - p.y) * 1.8 - max(0.0, p.y - 1.525) * 1.5
        ch = [("spine", -.085), ("cl" + s, -.012), ("tw" + s, .065), ("ua" + s, .155)]
        if u > .20: k = sstep(u, .252, .328); return [(b["la" + s], k), (b["ua" + s], 1 - k)]
        if u <= ch[0][1]:
            if p.y > 1.49: k = sstep(p.y, 1.49, 1.60); return [(b["head"], k), (b["spine"], 1 - k)]
            k = sstep(p.y, 1.00, 1.16); return [(b["spine"], k), (b["hips"], 1 - k)]
        for (n0, u0), (n1, u1) in zip(ch, ch[1:]):
            if u <= u1: k = sstep(u, u0, u1); return [(b[n1], k), (b[n0], 1 - k)]
        return [(b["ua" + s], 1.0)]
    return w

def upper(fem):
    """Boyun + gövde + omuzlar + kollar tek yüzey; üstüne forma giydirilir."""
    sx = .185 if fem else .2; k = .86 if fem else 1.0; b = BI; E = lambda c, r, **q: ell(c, r, lat=12, lon=18, **q); S = []
    if fem:
        S += [loft([(.80, 0, .004, .150, .096, .104), (.95, 0, .002, .146, .094, .102), (1.02, 0, 0, .130, .088, .092), (1.10, 0, 0, .118, .084, .084), (1.20, 0, 0, .126, .090, .088), (1.30, 0, 0, .138, .100, .096), (1.38, 0, .002, .140, .092, .096), (1.44, 0, .006, .120, .070, .084), (1.49, 0, .010, .080, .050, .060)], 24, 3, SKIN, n=2.2)]
        S += [E((q * .050, 1.318, -.052), (.066, .062, .050)) for q in (-1, 1)] + [E((0, 1.33, -.050), (.060, .070, .048))]
    else:
        S += [loft([(.80, 0, .004, .150, .098, .104), (.95, 0, .002, .147, .097, .102), (1.02, 0, 0, .140, .094, .096), (1.10, 0, 0, .137, .092, .092), (1.20, 0, 0, .147, .100, .098), (1.30, 0, 0, .160, .108, .106), (1.38, 0, .002, .162, .104, .106), (1.44, 0, .006, .140, .080, .092), (1.49, 0, .010, .090, .055, .066)], 24, 3, SKIN, n=2.25)]
        S += [E((q * .070, 1.365, -.054), (.088, .062, .050), rot=lambda v, q=q: (v.x, v.y + v.x * .18 * q, v.z + v.x * q * .30)) for q in (-1, 1)]
    S += [capsule((0, 1.44, .014), (0, 1.62, .006), .058 * (.88 if fem else 1), .052 * (.88 if fem else 1), seg=18)]
    for q in (-1, 1):
        X = lambda x: q * (sx + x)
        S += [capsule((q * .015, 1.530, .018), (q * (sx - .035), 1.474, .010), .034 * k, .040 * k, seg=16),                                       # trapez
              capsule((q * .02, 1.462, -.040), (q * (sx - .02), 1.468, -.014), .026 * k, .036 * k, seg=14),                                          # köprücük
              E((q * .082, 1.36, .052), (.080 * k, .098, .046)), E((q * .108 * (.92 if fem else 1), 1.27, .022), (.052 * k, .125, .068 * k)),      # kürek, kanat
              E((X(.022), 1.458, -.002), (.082, .060 * k, .064 * k)), capsule((X(-.03), SHY, 0), (X(.285), SHY, 0), .046 * k, .034 * k, seg=16),    # omuz, üst kol
              E((X(.155), 1.451, -.017 * k), (.082, .034 * k, .034 * k)), E((X(.135), 1.449, .017 * k), (.098, .037 * k, .036 * k)),               # pazı, arka kol
              E((X(.292), SHY, .004), (.036, .034 * k, .034 * k)),                                                                               # dirsek
              E((X(.355), 1.452, -.004), (.092, .041 * k, .036 * k)), capsule((X(.29), SHY, 0), (X(.545), SHY, 0), .034 * k, .0245 * k, seg=16)]    # ön kol
    W = upper_weights(sx, b)
    m = remesh(S, .0075, 9, int(1500 * LOD), SKIN, W, "t")
    ah = (.147 if fem else .158); nk0 = 1.4666
    FA = lambda c: ah - abs(c.x) - .16 * (c.y - 1.42)                      # kol oyuğu (+ iç)
    FN = lambda c: (nk0 - (c.y - .2625 * c.z - .45 * abs(c.x)))            # V yaka (+ iç)
    LOW = 1.362; HEM = .880; PL = []
    PL.append(((0, HEM, 0), (0, 1, 0), lambda c: c.y < 1.0, True)); PL.append(((0, HEM + .014, 0), (0, 1, 0), lambda c: c.y < 1.0, False))
    for q in (-1, 1):
        side = lambda c, q=q: c.x * q > .06 and c.y > 1.30 and abs(c.x) < .26
        for d in (0, .013): PL.append(((q * (ah - d), 1.42, 0), (q, .16, 0), side, False)); PL.append(((0, LOW - d, 0), (0, 1, 0), lambda c, q=q: c.x * q > .11 and abs(c.x) < .26 and 1.31 < c.y < 1.41, False))
        for d in (0, .012): PL.append(((0, nk0 - d, 0), (-q * .45, 1, -.2625), lambda c, q=q: c.x * q > -.002 and c.y > 1.38 and abs(c.x) < .16, False))
        for z in (-.036, .036): PL.append(((0, 0, z), (0, 0, 1), lambda c, q=q: c.x * q > .07 and c.y < LOW, False))
    m = cuts(m, PL)
    def region(c):
        body = c.y < LOW or FA(c) > 0
        if abs(c.x) > sx + .06 or not body or FN(c) < 0: return SKIN
        if FN(c) < .012 and c.y > 1.40: return TRIM
        if (c.y >= LOW - .013 and FA(c) < .013): return TRIM
        if c.y < HEM + .014 or (abs(c.z) < .036 and c.y < LOW - .013 and abs(c.x) > .08): return TRIM
        return JERSEY
    def puff(v):
        a = math.atan2(v.x, v.z); lo = sstep(1.24 - v.y, 0, .30)
        fold = math.sin(a * 5 + v.y * 26) * .0030 + math.sin(a * 9 - v.y * 41) * .0014
        return .0055 + lo * (.021 if fem else .021) + lo * fold * 1.5 + (1 - lo) * max(0, fold) * .35
    return dress(m, region, puff)

def leg(fem, s):
    k = .90 if fem else 1.0; b = BI; L = "L" if s < 0 else "R"; hx = s * .1; th, sh, ft = b["th" + L], b["sh" + L], b["ft" + L]
    X = lambda x: hx + s * x * k; E = lambda c, r: ell(c, (r[0] * k, r[1], r[2] * k), lat=12, lon=16)
    S = [capsule((hx, .83, 0), (hx, .50, 0), .074 * k, .050 * k, seg=16), E((X(.010), .70, -.020 * k), (.056, .150, .055)), E((X(-.012), .70, .012), (.054, .14, .056)), E((X(.004), .67, .026 * k), (.050, .14, .046)),
         E((hx, .495, -.006), (.049, .055, .051)), capsule((hx, .46, .004), (hx, .07, .004), .043 * k, .030 * k, seg=16), E((X(-.013), .352, .026 * k), (.036, .100, .041)), E((X(.014), .365, .022 * k), (.033, .090, .038))]
    def wl(p):
        if p.y > .3: q = sstep(p.y, .435, .555); return [(th, q), (sh, 1 - q)]
        q = sstep(p.y, .06, .12); return [(sh, q), (ft, 1 - q)]
    m = remesh(S, .0075, 4, int(340 * LOD), SKIN, wl, "leg" + L); T = .385
    m = cuts(m, [((0, y, 0), (0, 1, 0), lambda c: True, False) for y in (T, T - .010, T - .024)])
    m = dress(m, lambda c: SKIN if c.y > T else TRIM if T - .024 < c.y < T - .010 else WHITE, lambda v: .0042 + .001 * math.sin(v.y * 160) * (v.y < .16), WHITE)
    # dizlik: önde yastık
    r = lambda y, f, bk, w=1.0, wl=wl: (y, hx, -.001, .0560 * k * w, f * k, bk * k)
    pad = loft([r(.412, .046, .050, .92), r(.418, .056, .058, 1.04), r(.455, .066, .056, 1.05), r(.500, .073, .055, 1.06), r(.545, .070, .060, 1.10), r(.576, .064, .064, 1.13), r(.581, .054, .056, 1.0)], 12, 1, PAD, wl, "leg" + L, 2.2)
    return [m, pad, shoe(hx, s, ft, "leg" + L)]

def shorts(fem):
    b = BI; hem = .745 if fem else .655; rh = .084 if fem else .101; S = [ell((0, .89, .004), (.140 if fem else .140, .080, .096 if fem else .098), lat=12, lon=20)]
    for s in (-1, 1):
        S += [ell((s * .062, .875, .050), (.066, .075, .060), lat=10, lon=14),
              loft([(.950, s * .066, 0, .052, .066, .072), (.90, s * .082, 0, .072, .084, .094), (.83, s * .099, 0, .088, .092, .100), (hem - .03, s * (.1 + rh * .06), 0, rh, rh * 1.0, rh * 1.02)], 18, 3, TRIM, n=2.05)]
    def w(p):
        q = sstep(p.y, .83, .95); m = sstep(abs(p.x), .0, .06); t = (1 - q * .75) * (.5 + .5 * m); return [(b["thR" if p.x > 0 else "thL"], t), (b["hips"], 1 - t)]
    m = remesh(S, .0075, 4, int(440 * LOD), TRIM, w, "t"); m = cuts(m, [((0, hem, 0), (0, 1, 0), lambda c: True, True), ((0, hem + .012, 0), (0, 1, 0), lambda c: True, False)]); m.smooth = 75
    n = []
    for v in m.v:   # kumaş kıvrımı
        s = 1 if v.x > 0 else -1; d = Vector((v.x - s * .1, 0, v.z)); lo = sstep(.86 - v.y, 0, .16); a = math.atan2(d.x * s, d.z)
        n.append(v + (d.normalized() if d.length > .01 else d) * lo * (.0035 * math.sin(a * 6 + v.y * 30) + .002 * math.sin(a * 11 - v.y * 22)) * (1 if abs(v.x) > .012 else 0))
    m.v = n; m.r = [JERSEY if (m.v[f[0]].y + m.v[f[1]].y + m.v[f[2]].y) / 3 < hem + .012 else TRIM for f in m.f]
    return m

def body(fem):
    sx = .185 if fem else .2; P = [upper(fem), shorts(fem)] + head(fem)
    for s in (-1, 1):
        P += leg(fem, s); ha = BI["ha" + ("L" if s < 0 else "R")]; la = BI["la" + ("L" if s < 0 else "R")]; hs = .90 * (.92 if fem else 1.0)
        hd = remesh(hand_shapes(), .0028, 3, int(280 * LOD), SKIN, lambda p, ha=ha, la=la, sx=sx: [(ha, sstep(abs(p.x) - sx, .525, .565)), (la, 1 - sstep(abs(p.x) - sx, .525, .565))], "t")
        P.append(hd.map(lambda p, s=s: tpose((s * sx + p[0] * hs * s, .902 - p[1] * hs, -p[2] * hs), s, sx)))
    return P

def shoe(cx, s, ft, G):
    """Topuktan buruna kesitlerle ayakkabı; beyaz taban + renkli saya + beyaz yan şerit."""
    sec = [(.072, .020, .040, .004), (.066, .033, .072, .001), (.040, .039, .098, 0), (.008, .040, .100, 0), (-.030, .041, .086, 0), (-.072, .044, .066, 0), (-.112, .0455, .052, 0), (-.146, .038, .043, .003), (-.168, .022, .034, .008)]
    V = []; F = []; R = []; so = .024; m = 11
    for z, w, h, lift in sec:
        off = -s * .004 * max(0, -z / .16)
        V += [(cx + off - w * .94, lift, z), (cx + off, lift, z), (cx + off + w * .94, lift, z), (cx + off + w * 1.04, so * .55 + lift * .5, z), (cx + off + w, so + lift * .3, z)]
        for t in (.5, 1.0, math.pi - 1.0, math.pi - .5): V.append((cx + off + w * math.cos(t) * .98, so + (h - so) * math.sin(t) ** .8, z))
        V += [(cx + off - w, so + lift * .3, z), (cx + off - w * 1.04, so * .55 + lift * .5, z)]
    for k in range(len(sec) - 1):
        for i in range(m):
            a, b = k * m + i, k * m + (i + 1) % m; F.append((a, b, b + m, a + m))
            up = 4 <= i <= 8; R.append((WHITE if k in (3,) and i in (4, 8) else SHOE) if up else WHITE)
    F.append(tuple(range(m))); R.append(SHOE); F.append(tuple(reversed(range((len(sec) - 1) * m, len(sec) * m)))); R.append(SHOE)
    return Part(V, F, R, lambda p: [(ft, 1.0)], G, 42)

# ------------------------------------------------------------------ gölgeleme (AO) + dışa aktarma
def hemi(n):
    out = []
    for i in range(n):
        z = math.sqrt((i + .5) / n); r = math.sqrt(1 - z * z); a = i * 2.39996; out.append((r * math.cos(a), r * math.sin(a), z))
    return out
RAYS = hemi(64)
def occlusion(tree, p, n, dist):
    t = n.orthogonal().normalized(); u = n.cross(t); h = 0.0
    for x, y, z in RAYS:
        d = t * x + u * y + n * z; r = tree.ray_cast(p + n * .0015, d, dist)
        if r[0]: h += 1 - (r[3] / dist) * .7
    return max(0.0, 1 - h / len(RAYS))

def pack(name, parts, dist=.11, strength=.75, groups=None):
    """Bölge/normal farkına göre köşeleri ayırır; konum int16, normal int8 olarak yazar."""
    grp = {}
    for p in parts: grp.setdefault(p.ao, []).append(p)
    trees = {}
    for g in grp:
        near = [q for q in parts if q.ao == g or (groups and q.ao in groups.get(g, ()))]; trees[g] = bvh(near)
    V = []; I = []
    for p in parts:
        tri = []; tr = []
        for f, r in zip(p.f, p.r):
            for i in range(1, len(f) - 1): tri.append((f[0], f[i], f[i + 1])); tr.append(r)
        fn = []; at = [[] for _ in p.v]
        for k, t in enumerate(tri):
            n = (p.v[t[1]] - p.v[t[0]]).cross(p.v[t[2]] - p.v[t[0]]); fn.append(n)
            for i in t: at[i].append(k)
        lim = math.cos(math.radians(p.smooth)); seen = {}
        aoc = {}
        for k, t in enumerate(tri):
            if fn[k].length < 1e-12: continue
            u = fn[k].normalized()
            for i in t:
                n = Vector((0, 0, 0))
                for q in at[i]:
                    if fn[q].length > 1e-12 and fn[q].normalized().dot(u) > lim: n += fn[q]
                n.normalize(); key = (i, tr[k], round(n.x * 20), round(n.y * 20), round(n.z * 20))
                if key not in seen:
                    ao = 1 - (1 - occlusion(trees[p.ao], p.v[i], n, dist)) * strength
                    w = sorted(p.w(p.v[i]), key=lambda x: -x[1])[:2] if p.w else [(0, 1.0)]
                    seen[key] = len(V); V.append((p.v[i], n, ao, tr[k], w))
                I.append(seen[key])
    SC = 16000; pos = b""; nrm = b""; ao = b""; rg = b""; b0 = b""; b1 = b""; bw = b""
    for q, n, a, r, w in V:
        pos += struct.pack("<3h", *(max(-32767, min(32767, round(c * SC))) for c in q)); nrm += struct.pack("<3b", *(round(max(-1, min(1, c)) * 127) for c in n))
        ao += bytes([round(max(0, min(1, a)) * 255)]); rg += bytes([r]); b0 += bytes([w[0][0]]); b1 += bytes([w[1][0] if len(w) > 1 else w[0][0]]); bw += bytes([round(w[0][1] / sum(x[1] for x in w) * 255)])
    idx = struct.pack("<%dH" % len(I), *I)
    raw = pos + idx + nrm + ao + rg + b0 + b1 + bw
    print("  %-4s %5d köşe %5d üçgen %6d bayt" % (name, len(V), len(I) // 3, len(raw)))
    return {"n": len(V), "i": len(I), "d": base64.b64encode(raw).decode()}, V, I

# ------------------------------------------------------------------ önizleme pozu (arena3d.js applyPose ile aynı)
from mathutils import Matrix, Quaternion
PAR = {"hips":"root","spine":"hips","head":"spine","uaL":"spine","laL":"uaL","haL":"laL","uaR":"spine","laR":"uaR","haR":"laR","thL":"hips","shL":"thL","ftL":"shL","thR":"hips","shR":"thR","ftR":"shR","clL":"spine","twL":"spine","clR":"spine","twR":"spine"}
def joints(fem):
    sx = .185 if fem else .2; J = {"root":(0,0,0),"hips":(0,.95,0),"spine":(0,1.1,0),"head":(0,1.55,0)}
    for s, L in ((-1, "L"), (1, "R")):
        J.update({"ua"+L:(s*sx,1.45,0),"la"+L:(s*sx,1.16,0),"ha"+L:(s*sx,.9,0),"th"+L:(s*.1,.91,0),"sh"+L:(s*.1,.49,0),"ft"+L:(s*.1,.08,0),"cl"+L:(s*sx,1.45,0),"tw"+L:(s*sx,1.45,0)})
    return J
def eul(r): return (Matrix.Rotation(r[0], 4, "X") @ Matrix.Rotation(r[1], 4, "Y") @ Matrix.Rotation(r[2], 4, "Z")).to_quaternion()
def world(fem, Q):
    J = joints(fem); W = {}
    for n in ["root","hips","spine","head","uaL","laL","haL","uaR","laR","haR","thL","shL","ftL","thR","shR","ftR","clL","twL","clR","twR"]:
        p = PAR.get(n); o = Vector(J[n]) - (Vector(J[p]) if p else Vector((0, 0, 0)))
        M = Matrix.Translation(o) @ Q.get(n, Quaternion()).to_matrix().to_4x4(); W[n] = (W[p] @ M) if p else M
    return W
def pose(V, fem, r, hy=0):
    bind = {"uaL": eul((0, 0, -math.pi / 2)), "uaR": eul((0, 0, math.pi / 2))}; B = world(fem, bind); Q = {k: eul(v) for k, v in r.items()}
    for s, L in ((-1, "L"), (1, "R")):
        q = Q.get("ua" + L, Quaternion()); d = q @ Vector((0, -1, 0)); S = Vector((s, 0, 0)).rotation_difference(d); F = q @ bind["ua" + L].inverted()
        Q["cl" + L] = Quaternion().slerp(S, .5); Q["tw" + L] = S.slerp(F, .5)
    W = world(fem, Q); M = {k: W[k] @ B[k].inverted() for k in W}; out = []
    for p, n, ao, rg, w in V:
        q = Vector((0, 0, 0)); m = Vector((0, 0, 0)); t = sum(x[1] for x in w)
        for i, k in w: q += (M[BONES[i]] @ p) * (k / t); m += (M[BONES[i]].to_3x3() @ n) * (k / t)
        q.y += hy; out.append((q, m.normalized(), ao, rg, w))
    return out
PZ = {
  "dur": {"uaL":(0,0,-.13),"uaR":(0,0,.13),"laL":(.25,0,0),"laR":(.25,0,0)},
  "hazir": {"spine":(-.45,0,0),"head":(.4,0,0),"uaL":(.75,0,-.25),"uaR":(.75,0,.25),"laL":(.75,0,0),"laR":(.75,0,0),"thL":(.75,0,-.22),"thR":(.75,0,.22),"shL":(-1.15,0,0),"shR":(-1.15,0,0),"ftL":(.4,0,.1),"ftR":(.4,0,-.1)},
  "smac": {"spine":(.30,.45,0),"head":(.30,-.4,0),"uaL":(2.7,0,-.25),"uaR":(2.2,0,1.05),"laL":(.2,0,0),"laR":(1.7,0,0),"thL":(.2,0,0),"thR":(-.2,0,0),"shL":(-1.2,0,0),"shR":(-1.35,0,0),"ftL":(-.5,0,0),"ftR":(-.5,0,0)},
  "blok": {"spine":(-.08,0,0),"head":(.15,0,0),"uaL":(2.95,0,-.14),"uaR":(2.95,0,.14),"laL":(.1,0,0),"laR":(.1,0,0),"ftL":(-.5,0,0),"ftR":(-.5,0,0)}}

# ------------------------------------------------------------------ Blender sahnesi (önizleme ve .blend)
COL = {SKIN: (.62, .36, .22), JERSEY: (.84, .02, .05), TRIM: (.9, .9, .9), HAIR: (.05, .025, .015), SHOE: (1, .12, .02), WHITE: (.9, .9, .9), PAD: (.02, .02, .025), BLACK: (.01, .008, .008), EYE: (.92, .92, .9), LIP: (.42, .14, .10), NAIL: (.78, .5, .38)}
def to_object(name, V, I, at=(0, 0, 0), rot=0):
    me = bpy.data.meshes.new(name); me.from_pydata([T2B(v[0]) for v in V], [], [tuple(I[k:k + 3]) for k in range(0, len(I), 3)])
    c = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    for i, v in enumerate(V): k = COL[v[3]]; c.data[i].color = (k[0] * v[2], k[1] * v[2], k[2] * v[2], 1)
    for p in me.polygons: p.use_smooth = True
    me.normals_split_custom_set_from_vertices([T2B(v[1]) for v in V])
    m = bpy.data.materials.get("Oyuncu") or bpy.data.materials.new("Oyuncu")
    if not m.get("ok"):
        m.use_nodes = True; nt = m.node_tree; a = nt.nodes.new("ShaderNodeVertexColor"); a.layer_name = "Col"; bs = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); bs.inputs["Roughness"].default_value = .6; nt.links.new(a.outputs["Color"], bs.inputs["Base Color"]); m["ok"] = 1
    me.materials.append(m); ob = bpy.data.objects.new(name, me); ob.location = at; ob.rotation_euler = (0, 0, rot); bpy.context.scene.collection.objects.link(ob); return ob
def scene():
    s = bpy.context.scene; w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND"); bg.inputs[0].default_value = (.32, .36, .42, 1); bg.inputs[1].default_value = .8
    for nm, e, loc, sz in (("ana", 260, (-2.5, 4, 4), 2), ("dolgu", 90, (4, 3, 2), 3), ("arka", 200, (1, -4, 3.5), 2)):
        l = bpy.data.lights.new(nm, "AREA"); l.energy = e; l.size = sz; o = bpy.data.objects.new(nm, l); o.location = loc; o.rotation_euler = (Vector((0, 0, 1.1)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); s.collection.objects.link(o)
    s.render.engine = "BLENDER_EEVEE"; s.view_settings.view_transform = "Standard"
def shot(path, loc, look, lens, w, h):
    s = bpy.context.scene; c = bpy.data.objects.get("kam")
    if not c: c = bpy.data.objects.new("kam", bpy.data.cameras.new("kam")); s.collection.objects.link(c); s.camera = c
    c.location = loc; c.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); c.data.lens = lens; c.data.clip_start = .01
    s.render.resolution_x = w; s.render.resolution_y = h; s.render.filepath = path; bpy.ops.render.render(write_still=True)

def main():
    global LOD
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    out = {}; geo = {}
    near = {"e": ("t",), "x": ("t",)}
    print("Modeller:")
    for k, fem in (("M", False), ("F", True)):
        out[k], V, I = pack(k, body(fem), groups=near); geo[k] = (V, I)
    LOD = .5
    for k, fem in (("ML", False), ("FL", True)):
        out[k], V, I = pack(k, body(fem), groups=near); geo[k] = (V, I)
    for st in range(5): out["h%d" % st], V, I = pack("h%d" % st, hair(st), dist=.05); geo["h%d" % st] = (V, I)
    # forma numarası yamaları: forma yüzeyine oturan küçük ızgaralar (omurga kemiğine göre)
    num = {}
    for k in ("M", "F"):
        V, I = geo[k]; t = BVHTree.FromPolygons([v[0] for v in V], [tuple(I[i:i + 3]) for i in range(0, len(I), 3)])
        def patch(cx, cy, w, h, d):
            o = []
            for j in range(5):
                for i in range(7):
                    x = cx + (i / 6 - .5) * w; y = cy + (.5 - j / 4) * h; r = t.ray_cast(Vector((x, y, .6 * d)), Vector((0, 0, -d)))[0]
                    o += [round(x, 4), round(y - 1.1, 4), round((r.z if r else .1 * d) + .006 * d, 4)]
            return o
        num[k] = {"b": patch(0, 1.265, .23, .25, 1), "f": patch(0, 1.275, .115, .125, -1)}
    js = "/* OTOMATİK ÜRETİLDİ – elle düzenleme. Kaynak: tools/blender/oyuncu.py (Blender) */\nconst MODEL3D=" + json.dumps({"scale": 16000, "num": num, "m": out}, separators=(",", ":")) + ";\n"
    with open(os.path.join(ROOT, "src", "models3d.js"), "w", encoding="utf-8", newline="\n") as f: f.write(js)
    print("src/models3d.js: %d bayt" % len(js))
    rd, bl = arg("--render"), arg("--blend")
    if not (rd or bl): return
    scene(); C = {"M": 0, "F": 3}
    def put(k, x, ps, rot=0, hs=None, hy=0):
        V, I = geo[k]; h = C[k] if hs is None else hs; HV = geo["h%d" % h][0] if h < 5 else []; n = len(V)
        A = pose(V + HV, k == "F", PZ[ps], hy); J = list(I) + ([i + n for i in geo["h%d" % h][1]] if h < 5 else []); return to_object("%s_%s_%.1f" % (k, ps, x), A, J, at=(x, 0, 0), rot=rot)
    row = [("M", "dur", 0, 0), ("M", "dur", math.pi, 0), ("M", "smac", -.5, .5), ("M", "blok", math.pi, .5), ("F", "dur", .4, 0), ("F", "hazir", -.6, -.2), ("F", "smac", .6, .5), ("F", "blok", 0, .5)]
    for i, (k, p, r, hy) in enumerate(row): put(k, -4.2 + i * 1.2, p, r, None, hy)
    for i, hs in enumerate((5, 0, 1, 2, 3, 4)): put("MF"[i % 2], 20 + i * .55, "dur", -.5 if i % 2 else .35, hs)
    if rd:
        os.makedirs(rd, exist_ok=True)
        for l in ("ana", "dolgu", "arka"): bpy.data.lights[l].energy *= 3.2; bpy.data.lights[l].size = 5
        shot(os.path.join(rd, "tam.png"), (0, 11, 1.7), (0, 0, 1.22), 40, 1800, 620)
        for l in ("ana", "dolgu", "arka"): bpy.data.objects[l].location.x += 21.4; bpy.data.lights[l].energy *= .5
        shot(os.path.join(rd, "yuz.png"), (21.4, 4.2, 1.72), (21.4, 0, 1.60), 42, 1800, 480)
    if bl: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(bl), compress=True)

if __name__ == "__main__": main()
