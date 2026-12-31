"""Posen-Werkzeug 2 (19.12.2026): Haltungen in Weltkoordinaten. Hände und Füße bleiben per IK exakt am Ziel.
Figur schaut nach -Y, Z oben, links = +X. Ein Zustand ist ein dict:
  P Hüftmitte | up, fr Becken oben/vorn | cup, cfr Brustkorb | hup, hfr Kopf
  a<S> Knöchel (flach stehend z=.085) | f<S> Zehenrichtung | n<S> Fuß-oben | b<S> Ferse hoch (Grad, negativ = Spitze hoch um die Ferse)
  t<S> Zehen hoch (Grad) | k<S> Knie-Richtung
  w<S> Handgelenk Welt ODER c<S> relativ zur Schulter im Brustkorb (außen, vorn, oben) | e<S> Ellbogen-Richtung Welt | o<S> Ellbogen im Brustkorb
  h<S> Fingerrichtung | p<S> Handfläche zeigt nach | s<S> Schulter-Versatz (außen, vorn, oben)
  B1..B5<S> Zehen einzeln hoch (Grad, nur mit toes5) ; alles andere = freie Zahlen fuer Requisiten
"""
import bpy, math, json, os, sys
from mathutils import Vector, Matrix, Quaternion
from bpy_extras.object_utils import world_to_camera_view
import scene, mannequin, base
from base import ease

V = Vector
FPS = 30
J0 = mannequin.joints()
SG = {'L': 1, 'R': -1}


def body_frame(up, fr):
    u = V(up).normalized(); f = V(fr); f = (f - u * f.dot(u)).normalized()
    x = u.cross(f)
    return Matrix((x, -f, u)).transposed()


def ortho(d, s):
    d = d.normalized(); s = s - d * s.dot(d)
    if s.length < 1e-5:
        s = d.orthogonal()
    s.normalize()
    return Matrix((d, s, d.cross(s))).transposed()


def fmap(d0, s0, d, s):
    return ortho(V(d), V(s)) @ ortho(V(d0), V(s0)).transposed()


def slerp(A, B, t):
    return A.to_quaternion().slerp(B.to_quaternion(), t).to_matrix()


def ik(a, target, l1, l2, pole):
    d = target - a; D = min(max(d.length, abs(l1 - l2) + 1e-3), l1 + l2 - 1e-4)
    d = d.normalized(); p = V(pole); p = p - d * p.dot(d)
    if p.length < 1e-4: p = d.orthogonal()
    p.normalize()
    c = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D); c = max(-1, min(1, c))
    mid = a + d * (l1 * c) + p * (l1 * math.sqrt(1 - c * c))
    end = a + d * D
    return mid, end


STAND = dict(P=(0, 0, .925), up=(0, 0, 1), fr=(0, -1, 0),
             aL=(.10, .015, .085), aR=(-.10, .015, .085), fL=(.06, -1, 0), fR=(-.06, -1, 0), nL=(0, 0, 1), nR=(0, 0, 1),
             bL=0, bR=0, tL=0, tR=0, kL=(0, -1, 0), kR=(0, -1, 0),
             cL=(.06, .04, -.52), cR=(.06, .04, -.52), oL=(.5, -.8, 0), oR=(.5, -.8, 0))


def S(b=None, **k):
    d = dict(STAND if b is None else b)
    for key, v in k.items():
        # wX ersetzt cX und umgekehrt; 'x2'-Kurzform: aLR=(x,y,z) spiegelt auf beide Seiten
        if len(key) == 3 and key[1:] == 'LR':
            q = key[0]
            items = [(q + 'L', v), (q + 'R', v if (not isinstance(v, tuple) or q in 'cos') else (-v[0], v[1], v[2]))]
        else:
            items = [(key, v)]
        for kk, vv in items:
            if kk in ('wL', 'wR'): d.pop('c' + kk[1], None)
            if kk in ('cL', 'cR'): d.pop('w' + kk[1], None)
            if kk in ('eL', 'eR'): d.pop('o' + kk[1], None)
            if vv is None: d.pop(kk, None)
            else: d[kk] = vv
    return d


def mix(a, b, t):
    o = {}
    for k in set(a) | set(b):
        x, y = a.get(k), b.get(k)
        if x is None and isinstance(y, (int, float)): x = 0.0
        if y is None and isinstance(x, (int, float)): y = 0.0
        if x is None or y is None:
            o[k] = x if (y is None and t < .999) or (x is not None and t < .5) else (y if y is not None else x); continue
        o[k] = tuple(p + (q - p) * t for p, q in zip(x, y)) if isinstance(x, tuple) else x + (y - x) * t
    return o


def _welt(a, q):
    a = dict(a)
    if 'w' + q not in a:
        J = solve(a)[1]; a['w' + q] = tuple(J['wrist' + q]); a.pop('c' + q, None)
    if 'e' + q not in a:
        Rc = body_frame(a.get('cup', a['up']), a.get('cfr', a['fr'])); c = a.get('o' + q, STAND['o' + q])
        a['e' + q] = tuple(Rc @ V((c[0] * SG[q], -c[1], c[2]))); a.pop('o' + q, None)
    return a


def norm_keys(keys):
    """Mischt eine Uebung Welt- und Brustkorb-Angaben, alles auf Welt umrechnen (sonst Sprung)."""
    for q in 'LR':
        if len({('w' + q) in k[1] for k in keys}) == 2 or len({('e' + q) in k[1] for k in keys}) == 2:
            keys = [(t, _welt(a, q)) for t, a in keys]
        if len({('l' + q) in k[1] for k in keys}) == 2:
            def bein(a):
                if 'l' + q not in a: return a
                ss = solve(a)[1]['s']; a = dict(a); a.pop('l' + q)
                for c in 'afnkb': a[c + q] = ss[c + q]
                return a
            keys = [(t, bein(a)) for t, a in keys]
    return keys


def state_at(keys, sec):
    if sec <= keys[0][0]: return dict(keys[0][1])
    for (t0, a), (t1, b) in zip(keys, keys[1:]):
        if t0 <= sec <= t1:
            return mix(a, b, ease((sec - t0) / max(1e-6, t1 - t0)))
    return dict(keys[-1][1])


def solve(st):
    """-> (Matrizen je Knochen in Figur-Koordinaten als (R, head)), Gelenke J"""
    s = dict(STAND); s.update(st)
    for q in 'LR':
        if 'w' + q in st: s.pop('c' + q, None)
        if 'e' + q in st: s.pop('o' + q, None)
    J, M = {}, {}
    P = V(s['P'])
    Rp = body_frame(s['up'], s['fr'])
    Rc = body_frame(s.get('cup', s['up']), s.get('cfr', s['fr']))
    Rh = body_frame(s.get('hup', s.get('cup', s['up'])), s.get('hfr', s.get('cfr', s['fr'])))
    Rs = slerp(Rp, Rc, .5); Rn = slerp(Rc, Rh, .5)
    J['P'] = P
    M['hips'] = (Rp, P + Rp @ V((0, 0, .03)))
    sp = P + Rp @ V((0, 0, .17)); M['spine'] = (Rs, sp)
    ch = sp + Rs @ V((0, 0, .20)); M['chest'] = (Rc, ch)
    nk = ch + Rc @ V((0, 0, .17)); M['neck'] = (Rn, nk)
    hb = nk + Rn @ V((0, -.005, .08)); M['head'] = (Rh, hb)
    J.update(spine=sp, chest=ch, neck=nk, head=hb + Rh @ V((0, 0, .10)), brust=ch + Rc @ V((0, -.12, .03)),
             bauch=sp + Rs @ V((0, -.11, 0)), kreuz=sp + Rs @ V((0, .10, 0)), po=P + Rp @ V((0, .12, -.03)), vorn=P + Rp @ V((0, -.11, 0)))
    warn = []
    for q in 'LR':
        g = SG[q]
        # Bein
        hip = P + Rp @ V((.095 * g, 0, 0))
        if 'l' + q in s:       # freies Bein: (außen, vorn, runter) im Becken-Rahmen; q = Spitze strecken (Grad)
            c = V(s['l' + q]); s['a' + q] = tuple(hip + Rp @ V((c.x * g, -c.y, -c.z))); d_ = -(V(s['a' + q]) - hip).normalized()
            s['k' + q] = tuple(Rp @ V((s.get('y' + q, 0) * g, -1, 0))); fr_ = Rp @ V((0, -1, 0)); pl = math.radians(s.get('q' + q, 15)); fr_ = (fr_ - d_ * fr_.dot(d_)).normalized()
            s['f' + q] = tuple(fr_ * math.cos(pl) - d_ * math.sin(pl)); s['n' + q] = tuple(d_ * math.cos(pl) + fr_ * math.sin(pl)); s['b' + q] = 0
        n = V(s['n' + q]).normalized(); Rf = body_frame(n, s['f' + q])
        flat = V(s['a' + q]); lift = s['b' + q]
        ank0 = J0['ankle.' + q]; ballv = J0['ball.' + q] - ank0; ballv.x = 0
        side = Rf @ V((1, 0, 0))
        if lift > 0 or s.get('BP'):
            piv = flat + Rf @ ballv
            R = Matrix.Rotation(math.radians(lift), 3, side); ank = piv + R @ (flat - piv); RfT = R @ Rf
        else:
            piv = flat + Rf @ V((0, .05, -.085))
            R = Matrix.Rotation(math.radians(lift), 3, side); ank = piv + R @ (flat - piv); RfT = R @ Rf
        l1 = (J0['knee.' + q] - J0['hip.' + q]).length; l2 = (ank0 - J0['knee.' + q]).length
        pole = V(s['k' + q])
        knee, end = ik(hip, ank, l1, l2, pole)
        if (end - ank).length > .012: warn.append(f'Bein {q} {(end - ank).length * 100:.0f}cm')
        dk = (end - hip).normalized(); pp = pole - dk * pole.dot(dk)
        M['thigh.' + q] = (fmap(J0['knee.' + q] - J0['hip.' + q], (0, -1, 0), knee - hip, pp), hip)
        M['shin.' + q] = (fmap(ank0 - J0['knee.' + q], (0, -1, 0), end - knee, pp), knee)
        M['foot.' + q] = (RfT, end)
        ball = end + RfT @ (J0['ball.' + q] - ank0)
        Rt = Matrix.Rotation(math.radians(-(lift if s.get('BP') else max(lift, 0)) - s['t' + q]), 3, side) @ RfT
        M['toes.' + q] = (Rt, ball)
        J.update({'hip' + q: hip, 'knee' + q: knee, 'ankle' + q: end, 'ball' + q: ball, 'toe' + q: ball + Rt @ V((0, -.06, 0)),
                  'heel' + q: end + RfT @ V((0, .05, -.06)), 'mid' + q: end + RfT @ V((0, -.07, -.045)), 'arch' + q: end + RfT @ V((-.035 * g, -.05, -.05)),
                  'calf' + q: knee.lerp(end, .35) - pp.normalized() * .05, 'shin' + q: knee.lerp(end, .4) + pp.normalized() * .045,
                  'thigh' + q: hip.lerp(knee, .5), 'ham' + q: hip.lerp(knee, .5) - pp.normalized() * .07, 'seite' + q: hip + Rp @ V((.07 * g, .02, .03))})
        J['Rf' + q] = RfT; J['Rt' + q] = Rt
        # Arm
        so = V(s.get('s' + q, (0, 0, 0)))
        cl0 = J0['clav.' + q]; sh0 = J0['shoulder.' + q]
        clh = ch + Rc @ (cl0 - J0['chest'])
        sh = ch + Rc @ (sh0 - J0['chest'] + V((so.x * g, -so.y, so.z)))
        dc0 = sh0 - cl0
        M['clav.' + q] = (fmap(dc0, (0, 0, 1), sh - clh, Rc @ V((0, 0, 1))), clh)
        sh = clh + (sh - clh).normalized() * dc0.length
        if 'w' + q in s: wr = V(s['w' + q])
        else:
            c = V(s['c' + q]); wr = sh + Rc @ V((c.x * g, -c.y, c.z))
        if 'e' + q in s: po = V(s['e' + q])
        else:
            c = V(s['o' + q]); po = Rc @ V((c.x * g, -c.y, c.z))
        u0 = J0['elbow.' + q] - sh0; f0 = J0['wrist.' + q] - J0['elbow.' + q]
        el, we = ik(sh, wr, u0.length, f0.length, po)
        if (we - wr).length > .012: warn.append(f'Arm {q} {(we - wr).length * 100:.0f}cm')
        da = (we - sh).normalized(); pe = po - da * po.dot(da)
        if pe.length < 1e-3: pe = da.orthogonal()
        M['upperarm.' + q] = (fmap(u0, (0, 1, 0), el - sh, pe), sh)
        if s.get('u' + q): M['upperarm.' + q] = (Matrix.Rotation(math.radians(s['u' + q]), 3, el - sh) @ M['upperarm.' + q][0], sh)   # Oberarm weniger verdreht (Grad), sonst knickt die Schulter ein
        fd = we - el
        Rfa = fmap(f0, (0, 1, 0), fd, pe)
        hd0 = J0['palm.' + q] - J0['wrist.' + q]
        if 'h' + q in s or 'p' + q in s:
            hd = V(s.get('h' + q, tuple(fd))); pn = V(s.get('p' + q, tuple(Rfa @ V((-g, 0, 0)))))
            Rha = fmap(hd0, (-g, 0, 0), hd, pn)
            # Unterarm halb mitdrehen
            tw = fmap(f0, (-g, 0, 0), fd, pn) if abs(pn.normalized().dot(fd.normalized())) < .9 else Rfa
            Rfa2 = slerp(Rfa, tw, .6)
        else:
            Rha = fmap(hd0, (0, 1, 0), fd, pe); Rfa2 = Rfa
        M['forearm.' + q] = (Rfa2, el); M['hand.' + q] = (Rha, we)
        J.update({'sh' + q: sh, 'elbow' + q: el, 'wrist' + q: we, 'hand' + q: we + Rha @ (hd0 * 1.0) + Rha @ V((-.02 * g, 0, 0)),
                  'achsel' + q: sh.lerp(ch, .45)})
        J['Rh' + q] = Rha
    J['warn'] = warn; J['s'] = s
    return M, J


_rest = {}


def apply(rig, M):
    if not _rest:
        for b in rig.data.bones: _rest[b.name] = b.matrix_local.copy()
    G = {}
    for b in rig.data.bones:           # Eltern kommen vor Kindern
        R0 = _rest[b.name]
        if b.name in M:
            R, h = M[b.name]
            W = Matrix.Translation(h) @ (R @ R0.to_3x3()).to_4x4()
        elif b.parent: W = G[b.parent.name] @ _rest[b.parent.name].inverted() @ R0
        else: W = R0
        G[b.name] = W
        loc = (G[b.parent.name] @ _rest[b.parent.name].inverted() @ R0) if b.parent else R0
        rig.pose.bones[b.name].matrix_basis = loc.inverted() @ W


# ---------- Requisiten ----------
BAND = '#FFC400'
def _m(c, rough=.6, emit=0): return scene.mat('M' + c + str(emit), scene.srgb(c), rough=rough, emit=emit)


def box(loc, size, color='#2A6FB5', bevel=.008, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.active_object
    o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = 3
    o.rotation_euler[2] = math.radians(rot); o.data.materials.append(_m(color)); return o


def mat_(y=0, l=2.0, w=.8, x=0): return box((x, y, .006), (w, l, .012), '#123A66', .004)
def _ns(o): o.visible_shadow = False; return o
def wall_y(y): return _ns(box((0, y + .1, 1.4), (4.5, .2, 2.8), '#2A6FB5', 0))
def wall_y_vorn(y): return _ns(box((0, y - .1, 1.4), (4.5, .2, 2.8), '#2A6FB5', 0))
def wall_x(x): return _ns(box((x + (.1 if x > 0 else -.1), .3, 1.4), (.2, 3.6, 2.8), '#2A6FB5', 0))


def rod(a, b, r=.014, color='#C9D6E6'):
    a, b = V(a), V(b); bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=(b - a).length, location=(a + b) / 2)
    o = bpy.context.active_object; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (b - a).to_track_quat('Z', 'Y')
    for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    o.data.materials.append(_m(color, .35)); o['len'] = (b - a).length; return o


def set_rod(o, a, b):
    a, b = V(a), V(b); o.location = (a + b) / 2; o.rotation_quaternion = (b - a).to_track_quat('Z', 'Y')


def ball(r=.033, color='#D8F032'):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=32, ring_count=16); o = bpy.context.active_object
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(_m(color, .7, .15)); return o


def band(n, r=.008, color=BAND):
    cu = bpy.data.curves.new('band', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3
    sp = cu.splines.new('POLY'); sp.points.add(n - 1)
    o = bpy.data.objects.new('band', cu); bpy.context.collection.objects.link(o); o.data.materials.append(_m(color, .5, .25)); return o


def set_band(o, pts):
    sp = o.data.splines[0]; n = len(sp.points)
    for i in range(n):
        p = pts[min(i, len(pts) - 1)]; sp.points[i].co = (p[0], p[1], p[2], 1)


def loop2(c1, r1, c2, r2, up, n=24):
    """Schlaufe um zwei runde Teile (z. B. beide Unterschenkel), Ebene senkrecht zu up."""
    c1, c2, u = V(c1), V(c2), V(up).normalized(); d = (c2 - c1); d = (d - u * d.dot(u)).normalized(); s = u.cross(d); P = []
    for i in range(n // 2 + 1):
        a = math.pi / 2 + math.pi * i / (n // 2); P.append(c1 + d * math.cos(a) * r1 + s * math.sin(a) * r1)
    for i in range(n // 2 + 1):
        a = -math.pi / 2 + math.pi * i / (n // 2); P.append(c2 + d * math.cos(a) * r2 + s * math.sin(a) * r2)
    return P + [P[0]]


def ring_pts(c, axis, r, n=24, r2=None):
    ax = V(axis).normalized(); a = ax.orthogonal().normalized(); b = ax.cross(a)
    return [V(c) + a * math.cos(2 * math.pi * i / n) * r + b * math.sin(2 * math.pi * i / n) * (r2 or r) for i in range(n + 1)]


def dumbbell(r=.045, color='#FFC400'):
    h = rod((0, 0, -.085), (0, 0, .085), .014, '#E9EEF5')
    for z in (-.075, .075):
        d = rod((0, 0, z - .025), (0, 0, z + .025), r, color); d.parent = h
    return h


def set_db(o, c, axis):
    o.location = c; o.rotation_quaternion = V(axis).to_track_quat('Z', 'Y')


def chair(x, y, back=1, h=.45):
    """Hocker/Stuhl, Lehne bei y+back*.2"""
    c = '#2E7BC0'; box((x, y, h - .02), (.44, .42, .04), c)
    for dx in (-.18, .18):
        for dy in (-.17, .17): box((x + dx, y + dy, (h - .04) / 2), (.035, .035, h - .04), c, .004)
    if back:
        for dx in (-.18, .18): box((x + dx, y + back * .19, h + .22), (.035, .03, .46), c, .004)
        box((x, y + back * .19, h + .36), (.40, .025, .16), c)


# ---------- Rendern ----------
def anchor_pos(a, J):
    if isinstance(a, str): return J[a]
    if callable(a): return V(a(J))
    if isinstance(a[0], str): return J[a[0]] + V(a[1])
    return V(a)


ERR = {'bein': ['thigh', 'shin'], 'fuss': ['foot', 'toes'], 'arm': ['upperarm', 'forearm']}


def render(ex, out, res=720, frames=None, preview=False, meta_only=False, samples=32):
    os.makedirs(out, exist_ok=True)
    scene.reset(); cam = scene.studio(res=res); bpy.data.objects['Boden'].scale.x = 25; sc = bpy.context.scene
    nt = sc.world.node_tree; lp = nt.nodes.new('ShaderNodeLightPath'); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'FLOAT'
    mx.inputs[2].default_value = .35; mx.inputs[3].default_value = .16; nt.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); nt.links.new(mx.outputs[0], nt.nodes['Background'].inputs['Strength'])
    if 'licht' in ex:
        L = bpy.data.lights.new('Zusatz', 'AREA'); L.energy = ex.get('watt', 170); L.size = 3; L.specular_factor = 0; lo = bpy.data.objects.new('Zusatz', L); bpy.context.collection.objects.link(lo); scene.look_at(lo, ex['licht'], (0, 0, .7))
    fl = bpy.data.materials['Boden'].node_tree.nodes['Principled BSDF']; fl.inputs['Roughness'].default_value = .55; fl.inputs['Coat Weight'].default_value = 0
    sc.eevee.taa_render_samples = 8 if preview else samples
    rig, body, _ = mannequin.build(toes5=ex.get('toes5', False))
    ex = dict(ex, keys=norm_keys(ex['keys']))
    ctx = {}
    if 'setup' in ex: ex['setup'](ctx)
    toes = mannequin.toe_objects(body) if ex.get('toes5') else None
    belly = mannequin.belly_key(body) if ex.get('belly') else None
    rot = base.error_material(body, rig); last = None
    anc = dict(ex.get('anchors', {}))
    for key in ('ring', 'arrow', 'line', 'x'):
        for e in ex.get(key, []):
            for n in (e[2] if isinstance(e[2], (list, tuple)) else [e[2]]): anc.setdefault(n, n)
    arch = mannequin.arch_keys(body) if ex.get('toes5') else None
    total = int(ex['sec'] * FPS); meta = {'fps': FPS, 'res': res, 'frames': []}; warns = {}
    rng = list(frames) if frames is not None else range(total)
    for f in rng:
        sec = f / FPS
        st = state_at(ex['keys'], sec)
        if 'mod' in ex: st = ex['mod'](sec, st) or st
        M, J = solve(st); apply(rig, M)
        for w in J['warn']: warns.setdefault(w.split()[0] + w.split()[1], []).append((round(sec, 1), w))
        base.cam_at(cam, ex['cams'], sec); cam.data.lens *= ex.get('zoom', 1)
        if 'folge' in ex:      # Kamera geht mit: geglättete Becken-Position, Schnitte als Grenzen
            lo = max([c for c in ex['folge'] if c <= sec] + [0]); hi = min([c for c in ex['folge'] if c > sec] + [ex['sec']]) - .03
            W_ = [state_at(ex['keys'], min(hi, max(lo, sec + d * .1)))['P'][1] for d in range(-7, 8)]; cam.location.y += sum(W_) / len(W_)
        amt, parts = 0, None
        for (a, b, ps) in ex.get('err', []):
            if a - .4 <= sec <= b + .4: parts = ps; amt = min(ease((sec - a + .4) / .4), ease((b + .4 - sec) / .4))
        if parts and parts != last: base.set_error_parts(body, parts); last = parts
        rot.outputs[0].default_value = amt * .9
        if 'frame' in ex: ex['frame'](sec, st, J, ctx)
        if arch:
            for q in 'LR': arch[q].value = st.get('AR' + q, 0)
        if belly: belly.value = st.get('BELLY', 0)
        if toes: mannequin.place_toes(toes, st, J, {q: amt if parts and 'toes.' + q in parts else 0 for q in 'LR'})
        bpy.context.view_layer.update()
        pts = {}
        for name, a in anc.items():
            c = world_to_camera_view(sc, cam, anchor_pos(a, J)); pts[name] = [round(c.x, 4), round(1 - c.y, 4)]
        meta['frames'].append(pts)
        if not meta_only:
            sc.render.filepath = os.path.join(out, f'{f:04d}.png'); bpy.ops.render.render(write_still=True)
    if frames is None or meta_only: json.dump(meta, open(os.path.join(out, 'meta.json'), 'w'))
    for k, v in warns.items(): print('WARN', k, v[0], '...', v[-1], len(v))
    print('FERTIG', out, len(meta['frames']))


# ---------- Haltungs-Helfer ----------
KNIE = dict(nLR=(0, 0, -1), fLR=(0, 1, 0))
def vis(objs, on):
    for o in objs: o.hide_render = not on


def cut(t, a, b): return [(t, a), (t + .02, b)]


def hang(st, q, l=.52, d=(0, 0, -1)):
    sh = solve(st)[1]['sh' + q]; w = sh + V(d).normalized() * l
    r = S(st, **{'w' + q: tuple(w)}); return r


def bein_schwung(sec, t0, t1, freq=.8, amp=(28, 34)):
    """Schwungwinkel (Grad): weich an- und abgeschwellt"""
    if not t0 < sec < t1: return 0.0
    env = ease((sec - t0) / .5) * ease((t1 - sec) / .5); x = math.sin((sec - t0) * 2 * math.pi * freq)
    return env * x * (amp[1] if x > 0 else amp[0])


def brett(ank, ang, L=1.29, sag=0.0, fr_up=False):
    """gerade Linie Knöchel->Schulter, Kopf Richtung -Y, Bauch unten. ang = Winkel über dem Boden"""
    a = math.radians(ang); u = V((0, -math.cos(a), math.sin(a))); A = V((0, ank[0], ank[1]))
    sh = A + u * L; P = sh - u * .462 + V((0, 0, -sag)); cu = (sh - P).normalized(); pu = ((P - A).normalized() + cu) * .5
    dn = V((0, -math.sin(a), -math.cos(a)))
    return S(P=tuple(P), up=tuple(pu), fr=tuple(dn), cup=tuple(cu), cfr=tuple(dn), hup=tuple(cu), hfr=tuple(dn), aLR=(.09, ank[0], ank[1]), fLR=(0, -.25, -.97), nLR=(0, -.97, .25),
                tLR=72, kLR=tuple(dn)), sh


def N(*v): return tuple(V(v).normalized())
kn = S(P=(0, 0, .475), aLR=(.11, .42, .05), kLR=(0, -1, -.4), **KNIE)
sitz = S(P=(0, .02, .55), aLR=(.10, -.42, .085), up=(0, .02, 1), kLR=(0, -1, .6), cLR=(.02, .26, -.33), oLR=(.6, -.8, -.2))
lHip = dict(cL=(.10, .22, -.30), oL=(.9, -.6, -.2))
