// Tests: Plan-Änderungen durch den Coach (Whitelist + Sicherheitsregeln)
import { describe, it, expect } from 'vitest';
import { getDay, PLAN } from '../shared/plan.js';
import { planChange } from '../shared/planchange.js';
import { manualOverrides } from '../shared/month.js';

const TODAY = '2026-12-14'; // Montag, Woche 5. Di Schwelle (hart), Mi Kraft A, Do Locker, Fr Kraft B, Sa frei, So Lang 12 (hart)
const ctx = (extra = {}) => ({ today: TODAY, shifts: [], manual: [], notes: [], ...extra });
const rows = (ops) => ops.filter((o) => o.table === 'overrides').map((o, i) => ({ id: i, date: o.date, field: o.field, value: o.value, reason: o.reason }));
const dayAfter = (res, date, base = ctx()) => getDay(date, { shifts: base.shifts, overrides: manualOverrides([...base.manual, ...rows(res.ops)], date) });

describe('Eingabe prüfen', () => {
  it('unbekannte Aktion, Felder und Datumsformate', () => {
    expect(planChange({ action: 'delete_all' }, ctx())).toMatchObject({ ok: false, invalid: true });
    expect(planChange(null, ctx()).invalid).toBe(true);
    expect(planChange([], ctx()).invalid).toBe(true);
    expect(planChange({ action: 'rest', date: '2026-12-15', sql: 'DROP TABLE runs' }, ctx()).refused[0]).toMatch(/Unbekanntes Feld/);
    expect(planChange({ action: 'rest', date: '15.12.2026' }, ctx()).invalid).toBe(true);
    expect(planChange({ action: 'rest', date: '2026-02-30' }, ctx()).invalid).toBe(true);
    expect(planChange({ action: 'rest', date: "2026-12-15'; --" }, ctx()).invalid).toBe(true);
    expect(planChange({ action: 'rest', date: '2026-12-15', reason: 5 }, ctx()).invalid).toBe(true);
  });
  it('reason wird gekürzt und von Steuerzeichen befreit', () => {
    const r = planChange({ action: 'rest', date: '2026-12-15', reason: `Müde\n\t${'x'.repeat(500)}` }, ctx());
    expect(r.ok).toBe(true);
    expect(r.ops[0].reason.length).toBeLessThanOrEqual(200);
    expect(r.ops[0].reason).not.toMatch(/[\n\t]/);
  });
});

describe('rest', () => {
  it('Lauftag wird Ruhetag', () => {
    const r = planChange({ action: 'rest', date: '2026-12-15', reason: 'Müde' }, ctx());
    expect(r).toMatchObject({ ok: true, refused: [] });
    expect(r.ops).toEqual([{ table: 'overrides', date: '2026-12-15', field: 'pause', value: '1', reason: 'Müde' }]);
    expect(dayAfter(r, '2026-12-15').type).toBe('rest');
  });
  it('Ruhetag, Vergangenheit, doppelt', () => {
    expect(planChange({ action: 'rest', date: '2026-12-19' }, ctx()).refused[0]).toMatch(/sowieso frei/);
    expect(planChange({ action: 'rest', date: '2026-12-13' }, ctx()).refused[0]).toMatch(/Vergangenheit/);
    const manual = [{ date: '2026-12-15', field: 'pause', value: '1', reason: 'x' }];
    expect(planChange({ action: 'rest', date: '2026-12-15' }, ctx({ manual })).refused[0]).toMatch(/schon Pause/);
  });
});

describe('set_workout', () => {
  it('nur Namen aus PLAN.workouts', () => {
    expect(planChange({ action: 'set_workout', date: '2026-12-20', workout: 'Marathon 42 km' }, ctx()).invalid).toBe(true);
    expect(planChange({ action: 'set_workout', date: '2026-12-20', workout: 5 }, ctx()).invalid).toBe(true);
  });
  it('Sonntag kürzer: erlaubt und wirkt in getDay', () => {
    const r = planChange({ action: 'set_workout', date: '2026-12-20', workout: 'Lang 9 km' }, ctx());
    expect(r.ok).toBe(true);
    expect(dayAfter(r, '2026-12-20').workout).toBe('Lang 9 km');
  });
  it('kein Lauftag, gleiches Workout, Beinkraft am Vortag', () => {
    expect(planChange({ action: 'set_workout', date: '2026-12-16', workout: 'Locker (frei)' }, ctx()).refused[0]).toMatch(/kein Lauf/);
    expect(planChange({ action: 'set_workout', date: '2026-12-20', workout: 'Lang 12 km' }, ctx()).refused[0]).toMatch(/schon geplant/);
    const r = planChange({ action: 'set_workout', date: '2026-12-17', workout: 'Di Schnell 5x2 min' }, ctx());
    expect(r.ok).toBe(false);
    expect(r.refused.join(' ')).toMatch(/mehr als geplant/);
  });
});

describe('move', () => {
  it('Locker-Lauf Do → Sa: erlaubt, Do frei, Sa Lauf', () => {
    const r = planChange({ action: 'move', date: '2026-12-17', to: '2026-12-19' }, ctx());
    expect(r.ok).toBe(true);
    expect(dayAfter(r, '2026-12-17').type).toBe('rest');
    expect(dayAfter(r, '2026-12-19')).toMatchObject({ type: 'run', workout: 'Locker (frei)' });
  });
  it('harter Lauf neben hartem Lauf: abgelehnt (Di Schwelle → Sa, So ist Lang)', () => {
    const r = planChange({ action: 'move', date: '2026-12-15', to: '2026-12-19' }, ctx());
    expect(r.ok).toBe(false);
    expect(r.refused.join(' ')).toMatch(/hart/);
    expect(r.ops).toEqual([]);
  });
  it('Ziel besetzt, zu weit, Vergangenheit, gleicher Tag', () => {
    expect(planChange({ action: 'move', date: '2026-12-15', to: '2026-12-16' }, ctx()).refused[0]).toMatch(/schon etwas geplant/);
    expect(planChange({ action: 'move', date: '2026-12-15', to: '2026-12-25' }, ctx()).refused[0]).toMatch(/7 Tage/);
    expect(planChange({ action: 'move', date: '2026-12-13', to: '2026-12-19' }, ctx()).refused[0]).toMatch(/Vergangenheit/);
    expect(planChange({ action: 'move', date: '2026-12-15', to: '2026-12-15' }, ctx()).refused[0]).toMatch(/gleich/);
    expect(planChange({ action: 'move', date: '2026-12-19', to: '2026-12-18' }, ctx()).refused[0]).toMatch(/kein Lauf- oder Krafttraining/);
  });
  it('nicht zweimal verschieben', () => {
    const first = planChange({ action: 'move', date: '2026-12-17', to: '2026-12-19' }, ctx());
    const manual = rows(first.ops);
    expect(planChange({ action: 'move', date: '2026-12-19', to: '2026-12-18' }, ctx({ manual })).refused[0]).toMatch(/schon einmal verschoben/);
  });
  it('Kraft verschieben bleibt ≤ 60 min', () => {
    const r = planChange({ action: 'move', date: '2026-12-18', to: '2026-12-19' }, ctx());
    expect(r.ok).toBe(true);
    const d = dayAfter(r, '2026-12-19');
    expect(d.type).toBe('strength'); expect(d.minutes).toBeLessThanOrEqual(60);
  });
  it('ausgewähltes Ziel krank: abgelehnt', () => {
    const manual = [{ date: '2026-12-19', field: 'pause', value: '1', reason: 'Krank: Grippe' }];
    expect(planChange({ action: 'move', date: '2026-12-17', to: '2026-12-19' }, ctx({ manual })).refused[0]).toMatch(/Pause\/krank/);
  });
});

describe('swap', () => {
  it('Kraft A und B tauschen', () => {
    const r = planChange({ action: 'swap', date: '2026-12-16', to: '2026-12-18' }, ctx());
    // Beinkraft A am Fr, Sa frei, So Lang: erlaubt (nicht am Tag vor hartem Lauf)
    expect(r.ok).toBe(true);
    expect(dayAfter(r, '2026-12-16').strengthKey).toBe('B');
    expect(dayAfter(r, '2026-12-18').strengthKey).toBe('A');
  });
  it('Di Schwelle ↔ Do Locker scheitert an Beinkraft vor hartem Lauf', () => {
    const r = planChange({ action: 'swap', date: '2026-12-15', to: '2026-12-17' }, ctx());
    expect(r.ok).toBe(false);
    expect(r.refused.join(' ')).toMatch(/Beinkraft/);
  });
  it('Lauf ↔ Lauf (Di ↔ So) wirkt auf beide Tage', () => {
    const r = planChange({ action: 'swap', date: '2026-12-15', to: '2026-12-20' }, ctx());
    expect(r.ok).toBe(true);
    expect(dayAfter(r, '2026-12-15').workout).toBe('Lang 12 km');
    expect(dayAfter(r, '2026-12-20').workout).toBe('Di Schwelle 3x6 min');
  });
  it('mit Ruhetag: move benutzen', () => {
    expect(planChange({ action: 'swap', date: '2026-12-17', to: '2026-12-19' }, ctx()).refused[0]).toMatch(/move/);
  });
});

describe('shift', () => {
  it('Plan 3 Tage nach hinten', () => {
    const r = planChange({ action: 'shift', from: '2026-12-17', days: 3, reason: 'Krank gewesen' }, ctx());
    expect(r).toMatchObject({ ok: true });
    expect(r.ops).toEqual([{ table: 'plan_shifts', from_date: '2026-12-17', days: 3, reason: 'Krank gewesen' }]);
    const shifts = [{ from_date: '2026-12-17', days: 3 }];
    for (const d of ['2026-12-17', '2026-12-18', '2026-12-19']) expect(getDay(d, { shifts })).toMatchObject({ type: 'rest', shifted: true });
    expect(getDay('2026-12-20', { shifts }).workout).toBe(getDay('2026-12-17').workout);
    expect(getDay('2026-12-23', { shifts }).workout).toBe(getDay('2026-12-20').workout);
  });
  it('Grenzen: 1–14 ganze Tage, nicht rückwirkend, Summe ≤ 28', () => {
    for (const days of [0, 15, 1.5, '3', -1, null]) expect(planChange({ action: 'shift', from: '2026-12-17', days }, ctx()).invalid).toBe(true);
    expect(planChange({ action: 'shift', from: '2026-12-13', days: 2 }, ctx()).refused[0]).toMatch(/Vergangenheit/);
    const shifts = [{ from_date: '2026-12-17', days: 14 }, { from_date: '2026-12-17', days: 10 }];
    expect(planChange({ action: 'shift', from: '2026-12-17', days: 5 }, ctx({ shifts })).refused[0]).toMatch(/höchstens 28/);
  });
  it('einzeln verschobene Tage ab dem Datum blockieren die Verschiebung', () => {
    const manual = [{ date: '2026-12-19', field: 'addRun', value: 'Locker (frei)', reason: 'x' }];
    expect(planChange({ action: 'shift', from: '2026-12-17', days: 2 }, ctx({ manual })).refused[0]).toMatch(/einzeln verschoben/);
  });
});

describe('sick', () => {
  it('trägt jeden Tag ein und senkt den harten Lauf danach auf locker', () => {
    const r = planChange({ action: 'sick', from: '2026-12-18', to: '2026-12-19', reason: 'Grippe' }, ctx());
    expect(r.ok).toBe(true);
    expect(r.ops.filter((o) => o.field === 'pause')).toHaveLength(2);
    expect(r.ops.every((o) => o.reason.startsWith('Grippe') || /krank/i.test(o.reason))).toBe(true);
    // So 20.12. = Lang 12 → nach Krankheit nur locker
    expect(r.ops.find((o) => o.field === 'workout')).toMatchObject({ date: '2026-12-20', value: 'Locker (frei)' });
    expect(dayAfter(r, '2026-12-20').workout).toBe('Locker (frei)');
  });
  it('reason enthält immer „krank“ (für die Monatsansicht)', () => {
    const r = planChange({ action: 'sick', from: '2026-12-15', to: '2026-12-15' }, ctx());
    expect(r.ops[0].reason).toMatch(/krank/i);
  });
  it('Grenzen', () => {
    expect(planChange({ action: 'sick', from: '2026-12-16', to: '2026-12-15' }, ctx()).refused[0]).toMatch(/vor from/);
    expect(planChange({ action: 'sick', from: '2026-12-14', to: '2027-01-05' }, ctx()).refused[0]).toMatch(/Höchstens/);
    expect(planChange({ action: 'sick', from: '2026-11-20', to: '2026-11-21' }, ctx()).refused[0]).toMatch(/zurück/);
    const manual = [{ date: '2026-12-15', field: 'pause', value: '1', reason: 'Krank' }];
    expect(planChange({ action: 'sick', from: '2026-12-15', to: '2026-12-15' }, ctx({ manual })).refused[0]).toMatch(/schon/);
  });
});

describe('Regel: kein harter Lauf nach Krankheit', () => {
  it('Do 24.12. auf Tempo stellen, wenn Mi 23.12. krank ist: abgelehnt', () => {
    const manual = [{ date: '2026-12-23', field: 'pause', value: '1', reason: 'Krank: Fieber' }];
    const r = planChange({ action: 'set_workout', date: '2026-12-24', workout: 'Di Schnell 5x2 min' }, ctx({ manual }));
    expect(r.ok).toBe(false);
    expect(r.refused.join(' ')).toMatch(/mehr als geplant/);
    // Tempo auf den Tag nach der Krankheit tauschen: auch nicht
    const s = planChange({ action: 'swap', date: '2026-12-22', to: '2026-12-24' }, ctx({ manual }));
    expect(s.refused.join(' ')).toMatch(/Krankheitstag/);
  });
  it('krank per Notiz zählt auch', () => {
    const notes = [{ date: '2026-12-14', text: 'Ich bin krank', created_at: '2026-12-14T07:00:00Z' }];
    // Mo 14.12. krank → Di 15.12. (Schwelle, schon geplant) kann nicht per set_workout auf Lang gestellt werden… aber Locker geht
    expect(planChange({ action: 'set_workout', date: '2026-12-15', workout: 'Locker (frei)' }, ctx({ notes })).ok).toBe(true);
    expect(planChange({ action: 'set_workout', date: '2026-12-15', workout: 'Lang 9 km' }, ctx({ notes })).refused.join(' ')).toMatch(/mehr als geplant/);
  });
});

describe('Sicherheit allgemein', () => {
  it('Whitelist: nur bekannte Aktionen und Workouts, keine SQL-Strings in den ops', () => {
    for (const a of ['move', 'swap', 'set_workout', 'rest', 'shift', 'sick']) expect(planChange({ action: a }, ctx()).ok).toBe(false);
    const r = planChange({ action: 'rest', date: '2026-12-15', reason: "'); DROP TABLE overrides; --" }, ctx());
    expect(r.ops[0]).toMatchObject({ table: 'overrides', field: 'pause' }); // Wert bleibt reiner Text für bind()
    expect(Object.keys(PLAN.workouts)).toContain('Locker (frei)');
  });
});

describe('Pause zurücknehmen, undo, Wünsche wandern mit', () => {
  const row = (id, date, field, value, reason = 'x', created_at = '2026-12-14T08:00:00Z') => ({ id, date, field, value, reason, created_at });
  it('zurückgenommene Pause blockiert keine neue', () => {
    const manual = [row(1, '2026-12-20', 'pause', '1', 'Krank'), row(2, '2026-12-20', 'pause', '0')];
    expect(planChange({ action: 'rest', date: '2026-12-20' }, ctx({ manual })).ok).toBe(true);
    expect(planChange({ action: 'sick', from: '2026-12-19', to: '2026-12-21' }, ctx({ manual })).ops.filter((o) => o.field === 'pause')).toHaveLength(3);
  });
  it('mehr km als geplant: abgelehnt, zurück zum Plan: erlaubt', () => {
    expect(planChange({ action: 'set_workout', date: '2026-12-20', workout: 'Lang 14 km' }, ctx()).refused[0]).toMatch(/mehr als geplant/);
    const manual = [row(1, '2026-12-20', 'workout', 'Lang 9 km')];
    expect(planChange({ action: 'set_workout', date: '2026-12-20', workout: 'Lang 12 km' }, ctx({ manual })).ok).toBe(true);
  });
  it('undo nimmt beide Tage eines Tauschs zurück', () => {
    const manual = [row(1, '2026-12-17', 'moved', '1'), row(2, '2026-12-19', 'addRun', 'Locker (frei)')];
    expect(planChange({ action: 'undo', date: '2026-12-17' }, ctx({ manual })).ops.map((o) => o.id)).toEqual([1, 2]);
    expect(planChange({ action: 'undo', date: '2026-12-18' }, ctx({ manual })).ok).toBe(false);
  });
  it('shift nimmt „nur 9 km“ mit', () => {
    const manual = [row(7, '2026-12-20', 'workout', 'Lang 9 km')];
    expect(planChange({ action: 'shift', from: '2026-12-19', days: 2 }, ctx({ manual })).ops[1]).toEqual({ table: 'move_override', id: 7, date: '2026-12-22' });
  });
  it('unbekannte Aktion wie „constructor“ stürzt nicht ab', () => { expect(planChange({ action: 'constructor' }, ctx()).invalid).toBe(true); });
});
