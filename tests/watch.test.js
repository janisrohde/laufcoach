import { describe, it, expect } from 'vitest';
import { getDay, addDays, PLAN } from '../shared/plan.js';
import { adjust } from '../shared/coach.js';
import { effectiveStructure, watchPlan, runOf } from '../shared/watch.js';
import { watchName, workoutFit } from '../shared/fit.js';

const plan = (from, data = {}) => watchPlan(Array.from({ length: 8 }, (_, i) => { const date = addDays(from, i); const o = adjust(date, { today: from, ...data }).overrides; return { day: getDay(date, { overrides: o }), limits: o.watch || {}, sick: !!o.sick, paused: !!o.pause }; }), watchName);
const M = (date, field, value, reason = '') => ({ date, field, value, reason, created_at: '2027-01-04T06:00:00Z' });

describe('Uhr bekommt den wirksamen Plan', () => {
  const base = plan('2027-01-04');
  it('gleiche Läufe wie die App, stabile Version, klein genug', () => {
    expect(base.runs.map((r) => r.d)).toEqual(['2027-01-05', '2027-01-07', '2027-01-10']);
    expect(plan('2027-01-04').v).toBe(base.v); expect(JSON.stringify(base).length).toBeLessThan(1500);
  });
  it('verschobener Lauf wandert', () => {
    const p = plan('2027-01-04', { manual: [M('2027-01-05', 'moved', '1'), M('2027-01-06', 'addRun', 'Di Steigerungen')] });
    expect(p.runs.map((r) => r.d)).toEqual(['2027-01-06', '2027-01-07', '2027-01-10']); expect(p.v).not.toBe(base.v);
  });
  it('anderer Lauf ändert Name und Prüfsumme, Rückgängig stellt alles wieder her', () => {
    const p = plan('2027-01-04', { manual: [M('2027-01-05', 'workout', 'Locker (frei)')] });
    expect(p.runs[0].h).not.toBe(base.runs[0].h); expect(p.runs[1].h).toBe(base.runs[1].h);
    expect(plan('2027-01-04', { manual: [] }).v).toBe(base.v);
  });
  it('krank: kein Lauf, Hinweis', () => { const p = plan('2027-01-05', { checks: [{ date: '2027-01-05', sick: 1 }] }); expect(p.today.t).toBe('Krank'); expect(p.runs.some((r) => r.d === '2027-01-05')).toBe(false); expect(p.msg).toBeTruthy(); });
  it('Grenzen kommen auf der Uhr an', () => {
    expect(effectiveStructure('Locker (frei)', { maxKm: 5 })).toEqual([{ name: 'Locker', intensity: 'active', km: 5, hr: [120, 162] }]);
    expect(effectiveStructure('Lang 10 km', { maxMin: 30, hrMax: 158 })).toEqual([{ name: 'Locker', intensity: 'active', time: 1800, hr: [120, 158] }]);
    const rep = (s) => s.find((x) => x.repeat).repeat;
    expect(rep(effectiveStructure('Di Schwelle 3x6 min', { dropRep: 1 }))).toBe(rep(PLAN.workouts['Di Schwelle 3x6 min'].structure) - 1);
    for (const s of effectiveStructure('Lang 10 km', { hrMax: 158 })) if (s.hr) expect(s.hr[1]).toBeLessThanOrEqual(158);
  });
  it('lockere Läufe piepen nie wegen zu niedrigem Puls', () => { for (const w of ['Locker (frei)', 'Lang 12 km']) for (const s of effectiveStructure(w)) if (s.hr) expect(s.hr[0]).toBe(120); });
  it('jede Kombination ergibt eine gültige Datei', () => { for (const w of Object.keys(PLAN.workouts)) for (const l of [{}, { maxKm: 5 }, { maxMin: 30 }, { dropRep: 1 }, { hrMax: 158 }]) expect(workoutFit('Test', effectiveStructure(w, l), { serial: 1, created: new Date('2027-01-01') }).length).toBeGreaterThan(80); });
  it('verschobener Lauf am Kraft-Tag wird erkannt', () => expect(runOf(getDay('2027-01-06', { overrides: { addRun: 'Di Steigerungen', reasons: [] } }))).toBe('Di Steigerungen'));
});
