// Gelb und Rot machen nie etwas schwerer, Hinweise des Coachs ersetzen nie die Sicherheits-Hinweise (Prüfung 31.12.2026)
import { describe, it, expect } from 'vitest';
import { adjust, weakSpots, strongPain } from '../shared/coach.js';
import { getDay, addDays, PLAN } from '../shared/plan.js';
import { effectiveStructure } from '../shared/watch.js';
import { daySchedule } from '../shared/notify.js';

const day = (date, data) => getDay(date, { overrides: adjust(date, data).overrides });
const ex = (d) => d.items.filter((i) => i.kind === 'exercise');

describe('Gelb/Rot bei Kraft', () => {
  it('nie schwerer: Stufe hoch (Coach oder „zu leicht“) ändert an Gelb nichts, nie mehr Sätze als normal', () => {
    for (let d = '2027-01-04'; d <= '2027-04-30'; d = addDays(d, 1)) {
      if (getDay(d).type !== 'strength') continue;
      const checks = [{ date: d, shin: 3, squat: 0 }];
      const gelb = ex(day(d, { checks }));
      const ids = Object.fromEntries(gelb.map((i) => [i.exId, 3]));
      const hoch = ex(day(d, { checks, coachPlan: [{ date: d, kind: 'strength', data: JSON.stringify({ exShift: ids }) }] }));
      expect(hoch.map((i) => [i.exId, i.name, i.doseText])).toEqual(gelb.map((i) => [i.exId, i.name, i.doseText]));
      const normal = Object.fromEntries(ex(getDay(d)).map((i) => [i.exId, i]));
      for (const i of gelb) if (normal[i.exId] && !i.extra) expect(i.sets, `${d} ${i.exId}`).toBeLessThanOrEqual(normal[i.exId].sets);
    }
  });
});
describe('Hinweise am Lauf-Tag', () => {
  const note = (date) => [{ date, kind: 'run', data: JSON.stringify({ runNote: 'Lauf voll, Puls egal.' }) }];
  it('Rot: Coach-Hinweis und „ein Stück weniger“ erscheinen nicht', () => {
    const runs = [{ date: '2026-12-29', workout: 'Di Schnell 5x2 min', rpe: 10, distance_m: 8000, duration_s: 2700 }];
    const o = adjust('2027-01-05', { checks: [{ date: '2027-01-05', limp: 1 }], runs, coachPlan: note('2027-01-05') }).overrides;
    expect(o.pause).toBe(true); expect(o.runNote).toMatch(/nicht laufen/); expect([o.runNote, ...o.reasons].join(' ')).not.toMatch(/Stück|voll/);
  });
  it('Gelb: Sicherheits-Hinweis bleibt immer dabei', () => {
    const o = adjust('2027-01-05', { checks: [{ date: '2027-01-05', shin: 3 }], coachPlan: note('2027-01-05'), manual: [{ date: '2027-01-05', field: 'runNote', value: 'Gib Gas.' }] }).overrides;
    expect(o.runNote).toMatch(/Puls unter 158/);
  });
  it('Gelb am Puls-Check: lockerer Lauf, und keine Uhr-Datei verlangt mehr als 158', () => {
    expect(day('2027-01-07', { checks: [{ date: '2027-01-07', shin: 3 }] }).workout).toBe('Locker (frei)');
    const hrs = (l) => l.flatMap((s) => (s.repeat ? hrs(s.steps) : s.hr ? [s.hr] : []));
    for (const w of Object.keys(PLAN.workouts)) for (const [lo, hi] of hrs(effectiveStructure(w, { hrMax: 158 }) || [])) { expect(hi, w).toBeLessThanOrEqual(158); expect(lo, w).toBeLessThan(hi - 4); }
  });
});
describe('Schmerz in Nachrichten', () => {
  it('„tut nicht mehr weh“ ist keine Beschwerde, eine andere Stelle im selben Satz schon', () => {
    const s = (text) => weakSpots('2027-01-05', [], [], [{ date: '2027-01-05', text }]).map((x) => x.area);
    for (const t of ['Meine linke Wade ist wieder gut, kein Schmerz mehr', 'Knie schmerzt nicht mehr', 'Das Knie tut nicht mehr weh']) expect(s(t), t).toEqual([]);
    expect(s('Knie ist wieder gut, aber die Wade zwickt')).toEqual(['wade']);
    expect(s('Meine Wade, die tut weh')).toEqual(['wade']); expect(s('Schulter ist verspannt')).toEqual(['schulter']);
  });
  it('starker Schmerz ohne Zahl: gleich leichter, bis „alles gut“ kommt', () => {
    for (const t of ['Mein Schienbein schmerzt stark', 'Der Fuß tut richtig weh', 'habe starke Schmerzen im Rücken', 'Knie tut sehr weh']) expect(strongPain(t), t).toBe(true);
    for (const t of ['Knie tut nicht mehr weh', 'ein bisschen Schmerz', 'tut nicht so stark weh', 'war ein starkes Training']) expect(strongPain(t), t).toBe(false);
    const n = { date: '2027-01-05', text: 'Schienbein schmerzt stark', created_at: '2027-01-05T08:00:00Z' };
    expect(adjust('2027-01-05', { athleteNotes: [n] })).toMatchObject({ ampel: 'gelb', overrides: { workout: 'Locker (frei)' } });
    expect(adjust('2027-01-05', { athleteNotes: [n, { date: '2027-01-05', text: 'alles wieder gut', created_at: '2027-01-05T09:00:00Z' }] }).ampel).toBe('gruen');
  });
});
it('Nachricht kurz vor Mitternacht kommt noch am selben Tag', () => {
  const s = daySchedule({ date: '2027-01-05', day: getDay('2027-01-05'), caps: { pm: 1 }, settings: { morningWeek: '06:45', morningWeekend: '08:30', notify: { off: [], times: { capsPM: '23:59' } } } });
  expect(Math.max(...s.map((x) => x.at))).toBeLessThanOrEqual(23 * 60 + 45);
});
