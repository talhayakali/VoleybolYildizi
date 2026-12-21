"""Voleybol hareketlerini Blender'da kare kare hesaplar -> src/hareket3d.js
   blender --background --factory-startup --python-exit-code 1 --python tools/blender/hareket.py -- pozlar.json
   Anahtar pozlar arena3d.js'ten gelir (pozlar.js). Burada eklenenler:
   1) ayak sabitleme: basan ayak yerde kalır, bacak iki kemikli IK ile çözülür, gerekince topuk kalkar / adım atılır
   2) ağırlık merkezi: kalça, gövdenin ağırlığı ayakların üstünde kalacak kadar kayar
   3) kinetik zincir: kalça ve gövde önce, dirsek ve bilek sonra döner (vuruş anında kayma 0: temas noktası korunur)
   4) iniş: ayak yere uzanmış değer, dizler sönümlenerek yaylanır"""
import bpy, json, math, sys, zlib, base64, os
from mathutils import Matrix, Vector

D = json.load(open(sys.argv[sys.argv.index("--") + 1], encoding="utf-8"))
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "src", "hareket3d.js")
FPS, BONES, PAR, POS = 40, D["bones"], D["parent"], {k: Vector(v) for k, v in D["pos"].items()}
TH, SH, ANK = .42, .41, .075                       # uyluk, baldır, bileğin yerden yüksekliği
TOE = Vector((0, -ANK, -.105))                     # topuk kalkınca dönülen nokta (bileğe göre)
LEAD = dict(hips=-.035, spine=-.018, head=.02, laL=.016, laR=.016, haL=.03, haR=.03)
MASS = dict(trunk=.5, head=.08, th=.1, sh=.046, ft=.014, ua=.027, la=.022)
# basış planı: [başlangıç, bitiş, poz sırası] ; poz sırası klipteki anahtar no. Aradaki boşlukta ayak adım atar ya da havadadır.
PLAN = dict(
    idle=[(0, 9, 0)], netidle=[(0, 9, 0)], stand=[(0, 9, 0)], dig=[(0, 9, 0)], fist=[(0, 9, 1)], clap=[(0, 9, 0)], sad=[(0, 9, 0)],
    dive=[(0, .14, 0), (1.62, 9, -1)], set=[(0, .66, 0), (.96, 9, -1)], jumpset=[(0, "J0", 0), ("J1", 9, -1)], block=[(0, "J0", 0), ("J1", 9, -1)],
    spike=[(.52, "J0", 3), ("J1", 9, -1)], jumpserve=[(0, .3, 1), (1.18, "J0", 5), ("J1", 9, -1)], cheer=[(0, "J0", 0), ("J1", 9, -1)],
    serve=[(0, 1.02, 1), (1.2, 1.62, 5), (1.95, 9, -1)])


def smooth(x): x = max(0, min(1, x)); return x * x * (3 - 2 * x)
def lerp(a, b, t): return a + (b - a) * t


def three(r):
    """three.js Euler XYZ matrisi: Rx*Ry*Rz"""
    return Matrix.Rotation(r[0], 3, "X") @ Matrix.Rotation(r[1], 3, "Y") @ Matrix.Rotation(r[2], 3, "Z")


def unthree(m):
    y = math.asin(max(-1, min(1, m[0][2])))
    return [math.atan2(-m[1][2], m[2][2]), y, math.atan2(-m[0][1], m[0][0])]


def fk(r, hip):
    M, P = {"root": Matrix.Identity(3)}, {"root": Vector((0, 0, 0))}
    for b in BONES[1:]:
        p = PAR[b]; off = POS[b] - POS[p]
        P[b] = Vector(hip) if b == "hips" else P[p] + M[p] @ off
        M[b] = M[p] @ three(r[b])
    return M, P


def ground(r):
    """en alçak taban noktasını yere oturtan kalça farkı (oyundaki groundHip)"""
    M, P = fk(r, (0, 0, 0)); return -min((P["ft" + s] + M["ft" + s] @ Vector((0, -ANK, z))).y for s in "LR" for z in (.055, -.16)) - .95


def com(M, P):
    c = P["hips"].lerp(P["head"], .45) * MASS["trunk"] + (P["head"] + M["head"] @ Vector((0, .13, 0))) * MASS["head"]
    for s in "LR":
        c += P["th" + s].lerp(P["sh" + s], .43) * MASS["th"] + P["sh" + s].lerp(P["ft" + s], .43) * MASS["sh"] + P["ft" + s] * MASS["ft"]
        c += P["ua" + s].lerp(P["la" + s], .45) * MASS["ua"] + P["la" + s].lerp(P["ha" + s], .6) * MASS["la"]
    return c / (MASS["trunk"] + MASS["head"] + 2 * sum(MASS[k] for k in ("th", "sh", "ft", "ua", "la")))


def curves(name, C):
    """Anahtar pozları boş nesnelere yazar; Blender'ın taşmasız Bezier eğrileri ara kareleri verir."""
    act = {}
    for b in BONES[1:] + ["kalca"]:
        ob = bpy.data.objects.new(f"{name}_{b}", None); bpy.context.collection.objects.link(ob); ob.rotation_mode = "ZYX"
        for k in C["keys"]:
            if b == "kalca": ob.location = (k["g"], 0, 0 if k["g"] else k["h"]); ob.keyframe_insert("location", frame=k["t"] * 1000)
            else: ob.rotation_euler = k["r"][b]; ob.keyframe_insert("rotation_euler", frame=k["t"] * 1000)
        a = ob.animation_data; F = a.action.layers[0].strips[0].channelbag(a.action_slot).fcurves
        for f in F:
            for p in f.keyframe_points: p.interpolation = "BEZIER"; p.handle_left_type = p.handle_right_type = "AUTO_CLAMPED"
            f.update()
        act[b] = [F.find("location", index=2), F.find("location", index=0)] if b == "kalca" else [F.find("rotation_euler", index=i) for i in range(3)]
    return act


def leg(hipM, hipP, s, target, yaw, pitch):
    """Bileği hedefe götüren uyluk/diz/ayak açıları. pitch: topuk kalkışı"""
    R = Matrix.Rotation(yaw, 3, "Y") @ Matrix.Rotation(-pitch, 3, "X")
    v = hipM.transposed() @ (target - hipP); d = min(max(v.length, .3), TH + SH - .004)
    kn = math.acos(max(-1, min(1, (TH * TH + SH * SH - d * d) / (2 * TH * SH)))); b = math.pi - kn       # diz bükülmesi
    w = Vector((0, -TH - SH * math.cos(b), SH * math.sin(b))); v = v.normalized() * w.length
    rz = math.asin(max(-1, min(1, v.x / -w.y))); wy = w.y * math.cos(rz)
    rx = math.atan2(v.z, v.y) - math.atan2(w.z, wy)
    rx = (rx + math.pi) % (2 * math.pi) - math.pi
    th = [rx, 0, rz]; M = hipM @ three(th) @ three([-b, 0, 0])
    return th, [-b, 0, 0], unthree(M.transposed() @ R)


def bake(name, C):
    F, keys, J = curves(name, C), C["keys"], C["jump"]; j0, j1 = (J[0], J[1]) if J else (None, None)
    N = round(C["dur"] * FPS); hit, dur = C["hit"], C["dur"]
    plan = [tuple(j0 if x == "J0" else j1 if x == "J1" else x for x in p) for p in PLAN.get(name, [])]
    anch = []
    for a, b, k in plan:
        q = keys[k]; M, P = fk(q["r"], (0, .95 + q["h"], 0)); wide = {}
        for s in "LR":
            f = M["ft" + s] @ Vector((0, 0, -1)); yaw = math.atan2(-f.x, -f.z); side = -1 if s == "L" else 1
            wide[s] = (Vector((P["ft" + s].x, ANK, P["ft" + s].z)), max(-.5, min(.5, yaw * .5 - side * (.10 + .5 * max(0, abs(P["ft" + s].x) - .12)))))
        anch.append((a, b, wide))

    def ev(b, i, t):
        L = LEAD.get(b, 0)
        if L and not C["loop"]:
            w = smooth(min(t, dur - t) / .15)
            if hit: w *= smooth(abs(t - hit) / .12)
            t = max(0, min(dur, t - L * w))
        return F[b][i].evaluate(t * 1000)

    rows, slide = [], []
    for n in range(N + 1):
        t = min(dur, n / FPS); r = {"root": [0, 0, 0]}
        for b in BONES[1:]: r[b] = [ev(b, i, t) for i in range(3)]
        h, g = (f.evaluate(t * 1000) for f in F["kalca"]); h += (ground(r) - h) * g
        if J:                                                   # iniş: bacak uzanmış değer, sonra yaylanır
            q = t - j1
            if -.12 < q < .2: h = lerp(h, -.045 if q < 0 else lerp(-.045, h, smooth(q / .15)), smooth((q + .12) / .12) if q < 0 else 1)
            if q > 0:
                sp = math.exp(-7 * q) * math.sin(15 * q); h -= .055 * sp; r["spine"][0] -= .10 * sp; r["head"][0] += .07 * sp
                for s in "LR": r["ua" + s][0] -= .16 * sp
        # ayak hedefleri
        w, tgt = 0, None
        for i, (a, b, A) in enumerate(anch):
            fade = .12
            ww = 1 if a <= t <= b else smooth(1 - (a - t) / fade) if a - fade < t < a else (smooth(1 - (t - b) / (.05 if J and b == j0 else fade)) if b < t < b + fade else 0)
            if ww > w: w, tgt = ww, {s: (A[s][0].copy(), A[s][1], 0) for s in "LR"}
            if i + 1 < len(anch) and b < t < anch[i + 1][0] and not (J and b <= j0 < anch[i + 1][0]) and anch[i + 1][0] - b < .4:
                a2, A2, tgt, w = anch[i + 1][0], anch[i + 1][2], {}, 1  # adım: önce sol, sonra sağ
                for s, (u0, u1) in (("L", (0, .6)), ("R", (.4, 1))):
                    u = max(0, min(1, ((t - b) / (a2 - b) - u0) / (u1 - u0))); e = smooth(u)
                    p = A[s][0].lerp(A2[s][0], e); p.y += .055 * math.sin(math.pi * u); tgt[s] = (p, lerp(A[s][1], A2[s][1], e), .35 * math.sin(math.pi * u))
        hx = hz = 0
        if tgt and w > 0:
            for _ in range(3):                                  # ağırlık merkezini ayak ortasına taşı
                M, P = fk(r, (hx, .95 + h, hz)); c = com(M, P); m = (tgt["L"][0] + tgt["R"][0]) / 2
                hx += (m.x - c.x) * .6 * w; hz += (m.z - .045 - c.z) * .6 * w
            hx = max(-.09, min(.09, hx)) * w; hz = max(-.13, min(.13, hz)) * w
            top = .95 if J and j0 - .09 < t <= j0 else .55       # itiş anında topuk çok, dururken az kalkar
            for _ in range(80):                                  # bacak yetmiyorsa kalça alçalır
                M, P = fk(r, (hx, .95 + h, hz)); need = 0
                for s in "LR":
                    p, yaw, pit = tgt[s]; R = Matrix.Rotation(yaw, 3, "Y"); hp = P["th" + s]
                    need = max(need, (p + R @ TOE + R @ (Matrix.Rotation(-max(pit, top), 3, "X") @ -TOE) - hp).length - (TH + SH - .012))
                if need <= 0: break
                h -= max(.002, need * .8) * w
            for s in "LR":
                p, yaw, pit = tgt[s]; hp = P["th" + s]; base = p.copy()
                R = Matrix.Rotation(yaw, 3, "Y")
                for k in range(60):                             # bacak yetmiyorsa topuk kalkar (parmak ucu yerde kalır)
                    ph = pit + k * .02; off = R @ (Matrix.Rotation(-ph, 3, "X") @ -TOE); p = base + R @ TOE + off
                    if (p - hp).length < TH + SH - .012 or ph > 1.05: break
                a, b_, f = leg(M["hips"], hp, s, p, yaw, ph)
                for nm, v in (("th", a), ("sh", b_), ("ft", f)): r[nm + s] = [lerp(o, x, w) for o, x in zip(r[nm + s], v)]
            if w == 1:
                M, P = fk(r, (hx, .95 + h, hz)); slide.append([(P["ft" + s] + M["ft" + s] @ TOE) for s in "LR"])
            else: slide.append(None)
        else: slide.append(None)
        rows.append([v for b in BONES[1:] for v in r[b]] + [h, hx, hz])
    if C["loop"]: rows[-1] = rows[0][:]
    mx = max([(a[k] - b[k]).length for a, b in zip(slide, slide[1:]) if a and b for k in (0, 1)] or [0])
    print(f"{name:10s} kare {len(rows):3d}  basan ayakta kare başına en çok kayma {mx * 100:.2f} cm")
    return rows


def pack(all_rows):
    q, vals = 2000, []
    for c in range(len(all_rows[0])):
        a = b = 0
        for row in all_rows:
            v = round(row[c] * q); d = v - 2 * a + b; b, a = a, v; vals.append((d << 1) ^ (d >> 31))   # ikinci fark, zikzak
    assert max(vals) < 65536
    raw = bytes(v & 255 for v in vals) + bytes(v >> 8 for v in vals)
    z = zlib.compressobj(9, zlib.DEFLATED, -15, 9); return base64.b64encode(z.compress(raw) + z.flush()).decode(), len(raw)


ALL, IDX = [], {}
for name, C in D["clips"].items():
    rows = bake(name, C); IDX[name] = [len(ALL), len(rows)]; ALL += rows
d, z = pack(ALL)
open(OUT, "w", encoding="utf-8", newline="\n").write('"use strict";\n/* tools/blender/hareket.py üretir, elle düzenlemeyin. Klip kareleri: 15 kemik × 3 açı + kalça (y, x, z) */\n'
    + "const MOTION3D=" + json.dumps(dict(fps=FPS, q=2000, n=len(ALL), c=len(ALL[0]), k=IDX, z=z, d=d), separators=(",", ":")) + ";\n")
print("yazıldı", len(ALL), "kare", len(d) // 1024, "KB")
