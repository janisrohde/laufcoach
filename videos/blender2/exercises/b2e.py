"""B2 ab Woche 9: Wadenheben mit krummem Knie auf EINEM Bein (plan.json, 3×15 einbeinig).
Wie B2, aber der hintere Fuß (rechts) hängt frei in der Luft und das Standbein steht unter dem Körper."""
import math
import base, stand, b2

SECONDS = b2.SECONDS
PLAN = b2.PLAN
SHIFT = -0.05   # Körper über das Standbein (links)


def pose_fn(sec, rig):
    bones, root = b2.pose_fn(sec, rig)
    R = stand.rest(rig)['R']
    root = (SHIFT,) + tuple(root[1:])
    ab = math.degrees(math.asin(-SHIFT / (R['lt'] + R['ls'])))
    tx, ty, tz = bones['thigh.L']; bones['thigh.L'] = (tx, ty, ab)
    bones['foot.L'] = (bones['foot.L'][0], bones['foot.L'][1], -ab)
    # freies Bein: Knie etwas höher und vorn, Fuß in der Luft
    t = min(bones['thigh.R'][0], tx) - 14
    bones['thigh.R'] = (t, 0, 2); bones['shin.R'] = (52, 0, 0); bones['foot.R'] = (8, 0, 0)
    return bones, root


KEYS = None
CAMS = b2.CAMS
FEHLER_ZEIT = [(13.6, 16.0, ['shin.L', 'thigh.L'])]
ANKER = dict(b2.ANKER); ANKER.update({'zehe': ('toes.L', (0, 0.03, 0)), 'huefte': ('thigh.L', (0, 0, 0)), 'fuss': ('foot.L', (0, 0, 0))})
setup = b2.setup
