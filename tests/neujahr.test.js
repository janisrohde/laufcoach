// Neujahr 2027: neue Übungen, Wechsel-System, Dehnen, Teil 2 des Plans
import { describe, it, expect } from 'vitest';
import { PLAN, getDay, strengthSession, addDays, weekday, weekLabel, workoutFor, runMinutes, LAST_WEEK } from '../shared/plan.js';
import { adjust, exerciseSwaps, zonesFromVdot, vdot } from '../shared/coach.js';
import { effectiveStructure } from '../shared/watch.js';
import { watchName, workoutFit } from '../shared/fit.js';
import { dayDone } from '../shared/month.js';
import { exerciseIds, knownExId, applyExTexts } from '../shared/extexts.js';
import { planChange } from '../shared/planchange.js';

const ids = (k, w, c) => strengthSession(k, w, c).items.map((i) => i.exId);
const fb = (id, list) => list.map(([date, value], i) => ({ id: i, date, ex_id: id, value }));

describe('Kraft: Wechsel-System', () => {
  it('jede Einheit bis Woche 24 höchstens 60 min, auch mit Extras, Stufen und Rücktausch', () => {
    const swap = Object.fromEntries(PLAN.newExercises.map((e) => [e.id, e.replaces]));
    const all = (v) => Object.fromEntries([...PLAN.newExercises, ...PLAN.strength.A.exercises, ...PLAN.strength.B.exercises].map((e) => [e.id, v]));
    const extras = [{ area: 'knie', side: 'links', count: 2, level: 3 }, { area: 'huefte', count: 1, level: 1 }, { area: 'wade', count: 1, level: 2 }];
    for (let w = 0; w <= 25; w++) for (const k of ['A', 'B']) for (const c of [{}, { extras }, { exSwap: swap }, { exSwap: swap, extras }, { exShift: all(1) }, { exShift: all(-1) }, { level1: true, noJumps: true }, { mini: true }]) {
      const s = strengthSession(k, w, c);
      expect(s.minutes, `${k} W${w} ${JSON.stringify(c)}`).toBeLessThanOrEqual(60);
      expect(s.items.length, `${k} W${w}`).toBeGreaterThanOrEqual(c.mini ? 3 : 5);
      expect(new Set(s.items.map((i) => i.exId)).size).toBe(s.items.length);
      for (const i of s.items) expect(i.doseText, i.exId).toBeTruthy();
    }
  });
  it('höchstens eine neue Übung pro Einheit, nie in einer leichten Woche neu', () => {
    const seen = new Set();
    for (let w = 1; w <= LAST_WEEK; w++) for (const k of ['A', 'B']) {
      const it = strengthSession(k, w).items;
      expect(it.filter((i) => i.fresh).length).toBeLessThanOrEqual(1);
      const neu = it.filter((i) => i.isNew && !seen.has(i.exId));
      expect(neu.length).toBeLessThanOrEqual(1);
      if (PLAN.weeks[w - 1].easy) expect(neu).toEqual([]);
      neu.forEach((i) => seen.add(i.exId));
    }
    expect([...seen].sort()).toEqual(['N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7', 'N8']);
  });
  it('Woche 8 bleibt wie bisher, ab Woche 9 Po und Rückseite', () => {
    expect(ids('A', 8).some((i) => i.startsWith('N'))).toBe(false);
    expect(ids('A', 9)).toContain('N2'); expect(ids('A', 9)).not.toContain('A4');
    expect(ids('B', 9)).toContain('N5'); expect(ids('B', 9)).not.toContain('B1');
  });
  it('zu leicht = nächste Stufe, zu schwer = leichter, nie die leichte Woche als Stufe', () => {
    const d = (w, s) => strengthSession('A', w, { exShift: { N3: s } }).items.find((i) => i.exId === 'N3').doseText;
    expect(d(18, 0)).toBe('3×10'); expect(d(18, 1)).toContain('3×12'); expect(d(18, -1)).toBe('2×10'); expect(d(19, 1)).toContain('3×12');
    expect(d(20, 1)).toContain('leichte Woche');
    const a6 = (s) => strengthSession('A', 15, { exShift: { A6: s } }).items.find((i) => i.exId === 'A6').doseText;
    expect(a6(-1)).not.toBe(a6(0));
  });
  it('Rückmeldungen: 2x Daumen runter, tut weh, Coach', () => {
    expect(exerciseSwaps('2027-01-20', { feedback: fb('N2', [['2027-01-13', 'runter']]) })).toEqual({});
    expect(exerciseSwaps('2027-01-27', { feedback: fb('N2', [['2027-01-13', 'runter'], ['2027-01-20', 'runter']]) })).toEqual({ N2: 'A4' });
    expect(exerciseSwaps('2027-01-27', { feedback: fb('N2', [['2027-01-13', 'runter'], ['2027-01-20', 'hoch']]) })).toEqual({});
    const stop = { feedback: fb('N2', [['2027-01-13', 'stopp']]) };
    expect(exerciseSwaps('2027-01-20', stop)).toEqual({ N2: 'A4' });
    expect(exerciseSwaps('2027-02-03', stop)).toEqual({});
    const coach = { coachPlan: [{ date: '2027-02-10', kind: 'strength', data: JSON.stringify({ exSwap: { N1: 'A3', N6: 'A1' }, days: 7 }) }] };
    expect(exerciseSwaps('2027-02-10', coach)).toEqual({ N1: 'A3' });
    expect(exerciseSwaps('2027-02-17', coach)).toEqual({});
    const day = getDay('2027-01-20', { overrides: adjust('2027-01-20', stop).overrides });
    expect(day.items.map((i) => i.exId)).toContain('A4');
    expect(day.items.find((i) => i.exId === 'A4').swapNote).toContain('wegrutschen');
  });
  it('Knie tat weh: Ausfallschritt mit Fuß hinten oben wartet, ohne Angabe nicht', () => {
    const run = { id: 1, date: '2027-02-07', workout: 'Lang 9 km', distance_m: 9000, pain: 3, pain_where: 'knie', pain_gone: 'schnell' };
    expect(exerciseSwaps('2027-02-10', { runs: [run] }).N1).toBe('A3');
    expect(exerciseSwaps('2027-02-10', { runs: [{ ...run, pain: 1 }] }).N1).toBeUndefined();
    expect(exerciseSwaps('2027-02-10', {})).toEqual({});
    expect(exerciseSwaps('2027-02-10', { athleteNotes: [{ date: '2027-02-08', text: 'Knie tut nicht mehr weh' }] })).toEqual({});
    expect(exerciseSwaps('2027-02-10', { athleteNotes: [{ date: '2027-02-08', text: 'linkes Knie zieht' }] }).N1).toBe('A3');
  });
  it('Daumen verändern die Stufe nicht, „zu leicht“ davor zählt weiter', () => {
    const f = [...fb('N5', [['2027-01-15', 'leicht'], ['2027-01-15', 'hoch'], ['2027-01-22', 'leicht'], ['2027-01-22', 'hoch']])];
    expect(adjust('2027-01-29', { feedback: f }).overrides.exShift).toEqual({ N5: 1 });
  });
  it('Coach kennt alle neuen Übungen', () => {
    for (const e of [...PLAN.newExercises, ...PLAN.stretch.exercises]) { expect(knownExId(e.id)).toBe(true); expect(exerciseIds().some((x) => x.startsWith(`${e.id} `))).toBe(true); }
  });
});

describe('Dehnen', () => {
  it('genau Montag und Samstag, 8–15 min, beide Seiten mit Timer', () => {
    for (let d = '2027-01-01'; d < '2027-05-03'; d = addDays(d, 1)) {
      const s = getDay(d).stretch;
      expect(!!s, d).toBe([1, 6].includes(weekday(d)));
      if (!s) continue;
      expect(s.minutes).toBeGreaterThanOrEqual(8); expect(s.minutes).toBeLessThanOrEqual(15);
      for (const i of s.items) { expect(i.setList.length).toBe(i.sets * 2); expect(i.setList.every((x) => x.hold >= 30)).toBe(true); expect(i.id.startsWith('dehnen:')).toBe(true); }
    }
    expect(getDay('2026-12-28').stretch).toBeUndefined();
  });
  it('nicht bei krank und zählt nie für geschafft', () => {
    expect(getDay('2027-01-04', { overrides: { sick: true } }).stretch).toBeUndefined();
    const mon = getDay('2027-01-04');
    const lessons = Object.fromEntries(mon.items.filter((i) => i.kind === 'lesson').map((i) => [i.id, 1]));
    expect(dayDone(mon, lessons)).toBe(true);
    expect(dayDone(mon, Object.fromEntries(mon.stretch.items.map((i) => [i.id, 9])))).toBe(false);
  });
});

describe('Teil 2 des Plans', () => {
  const W = PLAN.weeks.filter((w) => w.n > 12);
  it('12 Wochen, jede 4. leicht, höchstens 2 harte Läufe, Donnerstag locker', () => {
    expect(W.map((w) => w.n)).toEqual(Array.from({ length: 12 }, (_, i) => 13 + i));
    for (const w of W) {
      expect(w.easy).toBe(w.n % 4 === 0);
      for (const k of ['tue', 'thu', 'sun']) expect(PLAN.workouts[w[k]], w[k]).toBeTruthy();
      expect(PLAN.workouts[w.sun].kind).toBe('long');
      expect(['easy']).toContain(PLAN.workouts[w.thu].kind);
      expect(PLAN.workouts[w.sun].km).toBeLessThanOrEqual(13);
      expect(runMinutes(w.tue)).toBeLessThanOrEqual(55);
    }
  });
  it('alle Läufe gehen auf die Uhr, Namen passen und sind eindeutig', () => {
    for (let d = '2027-02-08'; d < '2027-05-03'; d = addDays(d, 1)) {
      const x = getDay(d); if (x.type !== 'run') continue;
      expect(watchName(d, x.workout).length).toBeLessThanOrEqual(24);
      expect(workoutFit(watchName(d, x.workout), effectiveStructure(x.workout, {}), { serial: 5, created: '2027-01-01T00:00:00Z' }).length).toBeGreaterThan(50);
    }
  });
  it('Wochen-Name', () => {
    expect([0, 5, 12, 13, 24, 25].map(weekLabel)).toEqual(['Vorbereitung', 'Woche 5/12', 'Woche 12/12 · leicht', 'Teil 2 · Woche 1/12', 'Teil 2 · Woche 12/12 · leicht', 'Nach dem Plan']);
  });
  it('langer Lauf holt den Plan in kleinen Schritten ein, bleibt nie hängen', () => {
    const runs = [{ id: 0, date: '2027-02-09', workout: 'Locker (frei)', distance_m: 8700, rpe: 4 }];
    let max = 8.7;
    for (let i = 0; i < 11; i++) {
      const d = addDays('2027-02-14', i * 7);
      const o = adjust(d, { runs, today: d }).overrides;
      const w = o.workout || getDay(d).workout;
      const km = PLAN.workouts[w].km ?? o.limitKm;
      expect(km, d).toBeLessThanOrEqual(max * 1.1 + 0.001);
      max = Math.max(max, km); runs.push({ id: i + 1, date: d, workout: w, distance_m: km * 1000, rpe: 5 });
    }
    expect(max).toBeGreaterThanOrEqual(12);
  });
  it('neue Tempo-Werte nach dem 5-km-Test in Text und Uhr, unplausible nicht', () => {
    const test = (t) => ({ runs: [{ id: 1, date: '2027-02-02', workout: 'Di Test 5 km', distance_m: 5000, test_value: t, rpe: 8 }, { id: 2, date: '2027-02-11', workout: 'Locker (frei)', distance_m: 7000, rpe: 3 }] });
    const o = adjust('2027-02-16', test('22:30')).overrides;
    const day = getDay('2027-02-16', { overrides: o });
    const txt = day.items.find((i) => i.kind === 'watch').steps.join(' ');
    expect(txt).toContain(o.watch.zones.schwelle);
    expect(JSON.stringify(effectiveStructure(day.workout, o.watch))).toContain(o.watch.zones.schwelle.split('–')[0]);
    expect(workoutFor('Di Schwelle 3x8 min', { schwelle: '3:00–3:10' })).toBe(PLAN.workouts['Di Schwelle 3x8 min']);
    expect(workoutFor('Di Schwelle 3x6 min', o.watch.zones)).toBe(PLAN.workouts['Di Schwelle 3x6 min']);
  });
});

describe('Fehler aus der Prüfung am 31.12.', () => {
  const man = (date, value) => ({ date, field: 'workout', value, reason: 'Coach', created_at: '2027-02-01T10:00:00Z' });
  it('gelb: Wunsch-Lauf vom Coach darf nicht härter machen, grün schon', () => {
    const d = '2027-02-23'; const manual = [man(d, 'Di Schnell 5x2 min')];
    const yellow = adjust(d, { manual, checks: [{ date: d, squat: 4, shin: 4, hop: 0 }], today: d });
    expect(yellow.ampel).toBe('gelb'); expect(yellow.overrides.workout).toBe('Locker (frei)');
    expect(adjust(d, { manual, checks: [{ date: d, squat: 0, shin: 0, hop: 0 }], today: d }).overrides.workout).toBe('Di Schnell 5x2 min');
  });
  it('rot + verschobene Kraft A: keine Beinübung', () => {
    const day = getDay('2027-02-11', { overrides: { pause: true, moved: true, reasons: [], addSession: { key: 'A' } } });
    expect(day.items.length).toBeGreaterThan(0);
    expect(day.items.filter((i) => i.kind === 'exercise').every((i) => ['B0', 'B4', 'B5', 'B6', 'N6', 'N7'].includes(i.exId))).toBe(true);
  });
  it('Tempo-Werte nie mit 60 Sekunden', () => {
    for (let t = 1080; t < 1800; t++) for (const v of Object.values(zonesFromVdot(vdot(t)))) expect(String(v)).not.toContain(':60');
  });
  it('„zu schwer“ ist nie schwerer, leichte Wochen bleiben leicht', () => {
    const kg = (i) => { const m = /(\d+) × (\d+) kg/.exec(i.weight); return m ? m[1] * m[2] : 0; };
    for (const e of PLAN.newExercises) for (let w = 9; w <= 24; w++) {
      const f = (s) => strengthSession(e.session, w, { exShift: { [e.id]: s } }).items.find((i) => i.exId === e.id);
      const a = f(0); if (!a) continue; const b = f(-1);
      expect(kg(b), `${e.id} W${w}`).toBeLessThanOrEqual(kg(a));
      if (PLAN.weeks[w - 1].easy) expect(b.doseText).toBe(a.doseText);
    }
  });
  it('leichte Wochen ab 12: höchstens 2 Sätze', () => {
    for (const w of [12, 16, 20, 24]) for (const k of ['A', 'B']) for (const i of strengthSession(k, w).items) expect(i.sets, `${k} ${w} ${i.exId}`).toBeLessThanOrEqual(2);
  });
  it('alter Coach-Text für zwei Beine erscheint nicht bei der Übung auf einem Bein', () => {
    const tx = { B2: { start: 'BEIDE FÜSSE', updated: '2026-11-21T06:02:46.141Z' }, A6: { steps: ['Zieh hoch.', 'Nicht aufhören, bis es vorne am Schienbein brennt.'], name: 'Fußspitzen hoch an der Wand', updated: '2026-12-16T21:01:53Z' } };
    expect(applyExTexts(getDay('2027-01-15'), tx).items.find((i) => i.exId === 'B2').start).not.toBe('BEIDE FÜSSE');
    expect(applyExTexts(getDay('2026-11-27'), tx).items.find((i) => i.exId === 'B2').start).toBe('BEIDE FÜSSE');
    const steps = applyExTexts(getDay('2027-01-13'), tx).items.find((i) => i.exId === 'A6').steps.join(' ');
    expect(steps).not.toContain('Nicht aufhören'); expect(steps).toContain('sofort aufhören');
  });
  it('Dehnen lässt gereizte Stellen weg', () => {
    const f = (o) => getDay('2027-01-09', { overrides: o }).stretch.items.map((i) => i.exId);
    expect(f({ extras: [{ area: 'schienbein' }] })).toEqual(['D3', 'D4', 'D5', 'D6', 'D7']);
    expect(f({ extras: [{ area: 'knie' }] })).toEqual(['D1', 'D2', 'D4', 'D6', 'D7']);
  });
  it('Schmerz am Oberschenkel: dort nicht dehnen', () => {
    const d = '2027-01-09';
    const ids = (runs) => getDay(d, { overrides: adjust(d, { runs, today: d }).overrides }).stretch.items.map((i) => i.exId);
    expect(ids([{ date: '2027-01-07', pain: 4, pain_where: 'oberschenkel' }])).toEqual(['D1', 'D2', 'D3', 'D6', 'D7']);
    expect(ids([{ date: '2027-01-07', pain: 0, pain_where: '' }])).toContain('D5');
  });
  it('Rudern auf einem Bein erst ab Woche 12, Text passt zur Woche', () => {
    const b4 = (w) => strengthSession('B', w, { fpFree: 12 }).items.find((i) => i.exId === 'B4');
    expect(b4(10).start).toContain('einer hinten'); expect(b4(14).start).toContain('auf ein Bein'); expect(b4(14).start).not.toContain('Wochen');
  });
  it('Coach darf eine leichte Woche nicht hart machen', () => {
    const c = (workout) => planChange({ action: 'set_workout', date: '2027-03-02', workout }, { today: '2027-03-01', shifts: [], manual: [], notes: [] }).ok;
    expect(c('Di Schwelle 2x12 min')).toBe(false); expect(c('Di Test 5 km')).toBe(false); expect(c('Locker (frei)')).toBe(true);
  });
});
