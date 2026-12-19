"""Shared skeleton helpers: lying-on-back base pose + 2-bone arm IK."""
import math
from mathutils import Vector, Matrix

def V(*a):
    return Vector(a[0]) if len(a) == 1 else Vector(a)

def ik2(S, T, l1, l2, pole):
    S, T, pole = V(S), V(T), V(pole)
    d = (T - S); dist = min(d.length, l1 + l2 - 1e-4); u = d.normalized()
    a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist)
    h = math.sqrt(max(l1 * l1 - a * a, 0.0))
    p = (pole - pole.dot(u) * u).normalized()
    return S + u * a + p * h

def smooth(x):
    x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)

def lying_base():
    """Static joints for a figure lying on its back, head at -X, feet toward +X, camera looks from -Y."""
    J = {}
    J['pelvis'] = V(0, 0, 0.115); J['chest'] = V(-0.40, 0, 0.14)
    J['neck0'] = V(-0.58, 0, 0.125); J['neck1'] = V(-0.68, 0, 0.115); J['head'] = V(-0.80, 0, 0.100)
    J['shoulder_L'] = V(-0.55, -0.205, 0.15); J['shoulder_R'] = V(-0.55, 0.205, 0.15)
    J['hip_L'] = V(0, -0.10, 0.12); J['hip_R'] = V(0, 0.10, 0.10)
    return J

def flat_leg_R(J):
    """Resting leg (R) lying on the mat, relaxed foot."""
    J['knee_R'] = V(0.42, 0.105, 0.078); J['ankle_R'] = V(0.82, 0.12, 0.062)
    J['heel_R'] = V(0.85, 0.12, 0.045); J['toe_R'] = V(0.83, 0.22, 0.225)
    J['side_R'] = V(1, 0, 0)

def arms(J, handL, handR):
    for k, h in (('L', handL), ('R', handR)):
        sgn = -1 if k == 'L' else 1
        S = J['shoulder_' + k]
        E = ik2(S, h, 0.29, 0.27, (0, sgn * 0.6, -0.5))
        J['elbow_' + k] = E; J['wrist_' + k] = V(h)
        J['handend_' + k] = V(h) + (V(h) - E).normalized() * 0.09

def rot_axis(theta, phi):
    """Rotation by theta about a horizontal axis at angle phi: tilts +Z toward direction phi (conical motion)."""
    return Matrix.Rotation(theta, 3, V((-math.sin(phi), math.cos(phi), 0)))
