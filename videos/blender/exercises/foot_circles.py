"""Exercise 'Fußkreise mit Band' - pose(t) + phase table (the "keyframe table").

PHASES: (name, start_s, end_s, mode, camera_key)
  mode 'rest'   : leg up, still
  mode 'ankle'  : only the foot circles at the ankle (RIGHT)
  mode 'leg'    : whole leg circles from the hip (WRONG, leg turns red)
"""
import math
from mathutils import Matrix
from rig import *

TITLE = "Fußkreise mit Band"
FPS = 30
DURATION = 9.6
PERIOD = 1.05             # seconds per circle
ANKLE_DEG = 34.0          # circle amplitude of the foot (about the ankle)
LEG_DEG = 21.0            # circle amplitude of the leg (about the hip, wrong version)

PHASES = [
    ("title",  0.0, 1.5, "rest",  "wide"),
    ("right1", 1.5, 4.2, "ankle", "close"),
    ("wrong",  4.2, 7.0, "leg",   "mid"),
    ("right2", 7.0, 9.6, "ankle", "close"),
]
# Camera: target (x,y,z), distance, azimuth deg (0 = from -Y), elevation deg, focal mm
CAMS = {
    "wide":  dict(target=(-0.02, 0.0, 0.32), dist=3.1, az=-18, el=24, focal=50),
    "close": dict(target=(-0.10, -0.09, 0.70), dist=1.6, az=-14, el=17, focal=50),
    "mid":   dict(target=(-0.05, -0.05, 0.40), dist=2.8, az=-18, el=22, focal=50),
}
CAM_BLEND = 0.55   # s for the camera move at each phase start

HAND_L = V(-0.27, -0.17, 0.48); HAND_R = V(-0.27, -0.015, 0.50)
LEG_UP = 0.82

def phase_at(t):
    for i, p in enumerate(PHASES):
        if p[1] <= t < p[2]: return i, p
    return len(PHASES) - 1, PHASES[-1]

def amp(t, p):
    """ease in/out of the circling inside a phase"""
    _, s, e, mode, _ = p
    return smooth((t - s) / 0.3) * smooth((e - t) / 0.25) if mode != 'rest' else 0.0

def pose(t):
    i, p = phase_at(t); name, s, e, mode, _ = p
    a = amp(t, p)
    phi = 2 * math.pi * ((t - s) / PERIOD) - math.pi / 2
    th_leg = math.radians(LEG_DEG) * a if mode == 'leg' else 0.0
    th_ank = math.radians(ANKLE_DEG) * a if mode == 'ankle' else 0.0
    # tiny settle so the title pose is not frozen
    J = lying_base(); flat_leg_R(J)
    H = J['hip_L']
    Rl = rot_axis(th_leg, phi); Ra = rot_axis(th_ank, phi)
    u = Rl @ V(0, 0, 1)
    K = H + 0.42 * u; A = K + 0.40 * u
    J['knee_L'] = K; J['ankle_L'] = A
    off = lambda v: A + Rl @ (Ra @ V(v))
    J['heel_L'] = off((0.045, 0, 0.045)); J['toe_L'] = off((-0.17, 0, 0.105))
    J['side_L'] = Rl @ (Ra @ V(0, 1, 0))
    wrap = off((-0.10, 0, 0.082))       # band loop sits on the ball of the foot
    foot_axis = (Rl @ (Ra @ V(-1, 0, 0.35)))
    arms(J, HAND_L, HAND_R)
    meta = dict(name=name, mode=mode, amp=a, phi=phi, th_leg=th_leg, wrap=wrap, foot_axis=foot_axis,
                err=smooth((t - s) / 0.25) * smooth((e - t) / 0.2) if mode == 'leg' else 0.0)
    J['_meta'] = meta
    return J

def cam_at(t):
    """interpolated camera params at time t"""
    i, p = phase_at(t)
    cur = CAMS[p[4]]
    prev = CAMS[PHASES[i - 1][4]] if i > 0 else cur
    k = smooth((t - p[1]) / CAM_BLEND) if i > 0 else 1.0
    out = {}
    for key in cur:
        if key == 'target': out[key] = tuple(prev[key][j] * (1 - k) + cur[key][j] * k for j in range(3))
        else: out[key] = prev[key] * (1 - k) + cur[key] * k
    out['az'] += 3.0 * math.sin(t * 0.7)   # gentle drift so it never feels frozen
    return out

# On-screen texts per phase (read by the Remotion overlay via export_config.py)
CAPTIONS = {
    "title":  dict(big="Fußkreise mit Band", small=""),
    "right1": dict(badge="RICHTIG", big="Nur der Fuß kreist", small=""),
    "wrong":  dict(badge="FALSCH", big="Nicht das ganze Bein drehen", small=""),
    "right2": dict(badge="RICHTIG", big="Nur der Fuß kreist", small="3 × 15 je Seite"),
}
