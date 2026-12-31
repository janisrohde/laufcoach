"""Baut script.json (Remotion) aus den kompakten Angaben einer Uebung."""
def build(id, ex):
    E = []; end = ex['sec']; col = {'c': 'cyan', 'g': 'green', 'r': 'red'}
    E.append(dict(type='title', **{'from': .2}, to=2.8, lines=list(ex['title'])))
    ph = ex.get('ph')            # (Fehler ab, Fehler bis)
    if ph:
        f, n = ph
        for at, c in ((2.85, 'cyan'), (f - .25, 'red'), (n - .25, 'green')): E.append(dict(type='wipe', at=at, color=c))
        for a, b, k in ((3.0, f - .3, 'RICHTIG'), (f, n - .3, 'FALSCH'), (n, end, 'RICHTIG')): E.append({'type': 'badge', 'from': a, 'to': b, 'kind': k})
    for t, _, _ in ex.get('teile', [])[1:]: E.append(dict(type='wipe', at=t - .25, color='cyan'))
    for a, b, kd in ex.get('badge', []): E.append({'type': 'badge', 'from': a, 'to': b, 'kind': kd})
    for a, b, txt, c in ex['cap']: E.append({'type': 'caption', 'from': a, 'to': b, 'text': txt, 'color': col[c]})
    for a, b, anc, c, label, lx, ly, r in ex.get('ring', []):
        E.append({'type': 'ring', 'from': a, 'to': b, 'anchor': anc, 'r': r, 'color': col[c], **({'label': label} if label else {}), 'lx': lx, 'ly': ly})
    for a, b, anc, c, ox, oy, dx, dy, bend in ex.get('arrow', []):
        E.append({'type': 'arrow', 'from': a, 'to': b, 'anchor': anc, 'fix': True, 'ox': ox, 'oy': oy, 'dx': dx, 'dy': dy, 'bend': bend, 'color': col[c]})
    for a, b, anc, c, label, lx, ly in ex.get('line', []):
        E.append({'type': 'line', 'from': a, 'to': b, 'anchors': anc, 'color': col[c], **({'label': label} if label else {}), 'lx': lx, 'ly': ly})
    for a, b, anc, ox, oy in ex.get('x', []): E.append({'type': 'x', 'from': a, 'to': b, 'anchor': anc, 'ox': ox, 'oy': oy})
    if 'kapitel' in ex: kap = [dict(t=round(t, 1), label=l, text=x) for t, l, x in ex['kapitel']]      # eigene Kapitel (Sek., Name, Text) statt der 4 festen
    elif ph: kap = [dict(t=round(t, 1), label=l, text=x) for t, l, x in zip([0, 2.7, ph[0] - .5, ph[1] - .4], ['Aufbau', 'Richtig', 'Fehler', 'Nochmal'], ex['kap'])]
    else: kap = [dict(t=max(0, round(t - .2, 1)), label=l, text=x) for t, l, x in ex['teile']]
    assert len(kap) == len(ex.get('kapitel') or ex.get('kap') or ex['teile'])
    for e in E:
        if 'to' in e: assert e['to'] <= end + .01 and e['to'] > e['from'], (id, e)
    return dict(id=id, elements=E, kapitel=kap)
