// Tests: Plan-Verschiebung (shifts), Monat, Streak, Soll/Ist, Krankheitstage, Coach-Kurzfassung.
import { describe, it, expect } from 'vitest';
import { getDay, addDays, shiftedPlanDate, PLAN } from '../shared/plan.js';
import { adjust } from '../shared/coach.js';
import { monthRange, isMonth, isDateStr, manualOverrides, sickDays, dayDone, KRAFT_SCHWELLE, runFacts, monthDay, monthProgress, computeStreak, validateBrief, autoBrief } from '../shared/month.js';

const TODAY = '2026-12-18'; // Freitag, Woche 5

describe('Plan-Verschiebung in getDay', () => {
  it('ohne shifts bleibt alles wie vorher', () => {
    for (let i = 0; i < 90; i++) {
      const d = addDays('2026-11-10', i);
      expect(getDay(d, { shifts: [] })).toEqual(getDay(d));
      expect(getDay(d, { shifts: undefined })).toEqual(getDay(d));
    }
  });
  it('shiftedPlanDate: davor unverändert, Lücke, danach um n Tage zurück', () => {
    const s = [{ from_date: '2026-12-21', days: 2 }];
    expect(shiftedPlanDate('2026-12-20', s)).toEqual({ planDate: '2026-12-20', gap: false });
    expect(shiftedPlanDate('2026-12-21', s)).toMatchObject({ gap: true });
    expect(shiftedPlanDate('2026-12-22', s)).toMatchObject({ gap: true });
    expect(shiftedPlanDate('2026-12-23', s)).toEqual({ planDate: '2026-12-21', gap: false });
    expect(shiftedPlanDate('2026-12-24', s)).toEqual({ planDate: '2026-12-22', gap: false });
  });
  it('Plan ab 21.12. um 2 Tage nach hinten: Lücke = frei, danach alles später', () => {
    const shifts = [{ from_date: '2026-12-21', days: 2 }];
    expect(getDay('2026-12-20', { shifts })).toEqual(getDay('2026-12-20'));
    for (const d of ['2026-12-21', '2026-12-22']) expect(getDay(d, { shifts })).toMatchObject({ date: d, type: 'rest', shifted: true, minutes: 0 });
    const fp = getDay('2026-12-23', { shifts });
    expect(fp.type).toBe('fp'); expect(fp.date).toBe('2026-12-23'); expect(fp.label).toContain('23.');
    const run = getDay('2026-12-24', { shifts });
    expect(run.type).toBe('run'); expect(run.workout).toBe(getDay('2026-12-22').workout); expect(run.date).toBe('2026-12-24');
    expect(getDay('2026-12-25', { shifts }).strengthKey).toBe('A');
  });
  it('zwei Verschiebungen nacheinander', () => {
    const shifts = [{ from_date: '2026-12-21', days: 2 }, { from_date: '2026-12-21', days: 1 }];
    expect(getDay('2026-12-23', { shifts }).type).toBe('rest');
    expect(getDay('2026-12-24', { shifts }).type).toBe('fp');
    expect(getDay('2026-12-25', { shifts }).workout).toBe(getDay('2026-12-22').workout);
  });
  it('Overrides gelten für das echte Datum', () => {
    const shifts = [{ from_date: '2026-12-21', days: 1 }];
    const d = getDay('2026-12-23', { shifts, overrides: { workout: 'Locker (frei)', reasons: [] } });
    expect(d.workout).toBe('Locker (frei)');
  });
  it('adjust() kennt die Verschiebung (Planlauf des Tages)', () => {
    const shifts = [{ from_date: '2026-12-21', days: 1 }];
    // 23.12. ist Dienstags-Lauf aus dem Plan; Gelb: Tempo → Locker
    const checks = [{ date: '2026-12-23', squat: 3, shin: 0, hop: 0 }];
    const withS = adjust('2026-12-23', { checks, shifts });
    expect(withS.overrides.workout).toBe('Locker (frei)');
    // ohne shifts ist der 23.12. ein Mittwoch mit Kraft: kein Lauf-Override
    expect(adjust('2026-12-23', { checks }).overrides.workout).toBeUndefined();
  });
});

describe('Monat', () => {
  it('monthRange und Formate', () => {
    expect(monthRange('2026-12')).toEqual({ first: '2026-12-01', last: '2026-12-31', days: 31 });
    expect(monthRange('2027-02').last).toBe('2027-02-28');
    expect(monthRange('2028-02').days).toBe(29);
    expect(isMonth('2026-12')).toBe(true);
    for (const x of ['2026-13', '2026-00', '26-12', '2026-12-01', '', null, "2026-12'; DROP"]) expect(isMonth(x)).toBe(false);
    expect(isDateStr('2026-02-30')).toBe(false);
    expect(isDateStr('2026-12-18')).toBe(true);
  });
  it('manualOverrides', () => {
    const rows = [{ date: '2026-12-19', field: 'moved', value: '1' }, { date: '2026-12-19', field: 'addRun', value: 'Locker (frei)' }, { date: '2026-12-19', field: 'pause', value: '0' }, { date: '2026-12-20', field: 'workout', value: 'Unsinn' }];
    expect(manualOverrides(rows, '2026-12-19')).toMatchObject({ moved: true, addRun: 'Locker (frei)', pause: false });
    expect(manualOverrides(rows, '2026-12-20').workout).toBeUndefined();
  });
  it('sickDays: Pause mit Grund krank und Notizen', () => {
    const rows = [{ date: '2026-12-10', field: 'pause', value: '1', reason: 'Krank: Grippe' }, { date: '2026-12-11', field: 'pause', value: '1', reason: 'Will Pause' }];
    const notes = [{ date: '2026-12-12', text: 'Ich bin krank', created_at: '2026-12-12T08:00:00Z' }, { date: '2026-12-13', text: 'Ich bin krank', created_at: '2026-12-13T08:00:00Z' }, { date: '2026-12-13', text: 'alles normal, kann laufen', created_at: '2026-12-13T16:00:00Z' }];
    expect([...sickDays(rows, notes, '2026-12-01', '2026-12-31')].sort()).toEqual(['2026-12-10', '2026-12-12']);
  });
  it('KRAFT_SCHWELLE: einheitlich 60 %, dayDone nutzt sie', () => {
    expect(KRAFT_SCHWELLE).toBe(0.6);
    const k = getDay('2026-12-16');
    const ex = k.items.filter((i) => i.kind === 'exercise');
    const need = Math.ceil(ex.length * KRAFT_SCHWELLE);
    const mk = (n) => Object.fromEntries(ex.slice(0, n).map((i) => [i.id, Math.max(1, (i.setList || []).length)]));
    expect(dayDone(k, mk(need), [])).toBe(true);
    expect(dayDone(k, mk(need - 1), [])).toBe(false);
  });
  it('dayDone: Lauf, Kraft ab Schwelle, Sätze einzeln', () => {
    const run = getDay('2026-12-15');
    expect(dayDone(run, {}, [])).toBe(false);
    expect(dayDone(run, {}, [{ date: '2026-12-15' }])).toBe(true);
    const k = getDay('2026-12-16');
    const ex = k.items.filter((i) => i.kind === 'exercise');
    const full = Object.fromEntries(ex.map((i) => [i.id, Math.max(1, (i.setList || []).length)]));
    expect(dayDone(k, full, [])).toBe(true);
    const part = { ...full }; for (const i of ex.slice(0, Math.ceil(ex.length * 0.5))) delete part[i.id];
    expect(dayDone(k, part, [])).toBe(false);
    const half = { ...full }; const multi = ex.find((i) => (i.setList || []).length > 1); half[multi.id] = 1;
    expect(dayDone(k, half, [])).toBe(true); // 1 Übung von vielen unvollständig = noch über der Schwelle
    expect(dayDone(getDay('2026-12-19'), {}, [])).toBe(false);
  });
  it('runFacts', () => {
    expect(runFacts('Locker (frei)')).toMatchObject({ hr: '145–162', km: 8 });
    expect(runFacts('Lang 12 km')).toMatchObject({ hr: '145–162', km: 12 });
    expect(runFacts('Di Schwelle 3x6 min').hr).toBe('172–180');
    expect(runFacts('gibt es nicht')).toEqual({ hr: null, km: null, kmText: null });
  });
  const mk = (date, over = {}) => {
    const plan = getDay(date);
    return monthDay({ date, today: TODAY, plan, eff: plan, doneMap: {}, runs: [], sick: false, ...over });
  };
  it('monthDay: Typ, Buchstabe, Werte', () => {
    expect(mk('2026-12-15')).toMatchObject({ type: 'run', letter: 'R', short: 'Tempo-Lauf', past: true, today: false, done: false, weekday: 2, wd: 'Di' });
    expect(mk('2026-12-16')).toMatchObject({ type: 'strength', letter: 'K', short: 'Kraft A', exercises: 7 + 1 });
    expect(mk('2026-12-14')).toMatchObject({ type: 'fp', letter: '–', short: 'Lockern' });
    expect(mk('2026-12-19')).toMatchObject({ type: 'rest', letter: '–', minutes: 0 });
    expect(mk('2026-12-18')).toMatchObject({ today: true, past: false });
    expect(mk('2026-11-01')).toMatchObject({ type: 'before', letter: '–', title: '' });
    expect(mk('2026-12-20')).toMatchObject({ type: 'run', hr: '145–162', km: 12, short: 'Langer Lauf' });
    expect(mk('2026-12-15', { sick: true })).toMatchObject({ sick: true, done: false, letter: 'R' });
    expect(mk('2026-12-15', { runs: [{ date: '2026-12-15' }] }).done).toBe(true);
  });
  it('Soll/Ist: krank zählt nicht, heute nur wenn erledigt, Ruhe zählt nicht', () => {
    const days = [];
    for (let d = '2026-12-14'; d <= '2026-12-20'; d = addDays(d, 1)) {
      const sick = d === '2026-12-16';
      const done = d === '2026-12-15' || d === '2026-12-18';
      days.push({ ...mk(d, { sick }), done });
    }
    // Trainings: Di R(done), Mi K(krank), Do R(nicht), Fr K(heute, done), So R(Zukunft)
    expect(monthProgress(days, TODAY)).toEqual({ done: 2, expected: 3, total: 4, sickDays: 1 });
    const heuteOffen = days.map((x) => (x.date === TODAY ? { ...x, done: false } : x));
    expect(monthProgress(heuteOffen, TODAY)).toMatchObject({ done: 1, expected: 2 });
  });
});

describe('Streak', () => {
  const t = (date, type, done, sick = false) => ({ date, type, done, sick });
  it('zählt erledigte Trainings rückwärts; Ruhe und krank überspringen', () => {
    const days = [t('2026-12-13', 'run', true), t('2026-12-14', 'fp', false), t('2026-12-15', 'run', true), t('2026-12-16', 'strength', false, true), t('2026-12-17', 'run', true), t('2026-12-18', 'strength', false)];
    expect(computeStreak(days, '2026-12-18').count).toBe(3); // heute offen zählt nicht, bricht aber nicht ab
  });
  it('heute erledigt zählt mit', () => {
    const days = [t('2026-12-17', 'run', true), t('2026-12-18', 'strength', true)];
    expect(computeStreak(days, '2026-12-18')).toEqual({ count: 2, best: 2 });
  });
  it('ein verpasstes Training beendet die Serie', () => {
    const days = [t('2026-12-14', 'run', true), t('2026-12-15', 'run', true), t('2026-12-16', 'strength', false), t('2026-12-17', 'run', true), t('2026-12-18', 'strength', true)];
    expect(computeStreak(days, '2026-12-18')).toEqual({ count: 2, best: 2 });
  });
  it('best ist die längste frühere Serie', () => {
    const days = [t('2026-12-01', 'run', true), t('2026-12-02', 'run', true), t('2026-12-03', 'run', true), t('2026-12-04', 'run', false), t('2026-12-05', 'run', true)];
    expect(computeStreak(days, '2026-12-05')).toEqual({ count: 1, best: 3 });
  });
  it('leer = 0, nur Zukunft wird ignoriert', () => {
    expect(computeStreak([], TODAY)).toEqual({ count: 0, best: 0 });
    expect(computeStreak([t('2026-12-19', 'run', true)], TODAY).count).toBe(0);
  });
});

describe('Coach in 4 Zeilen', () => {
  const ok = { gestern: 'a', geaendert: 'b', heute: 'c', achten: 'd' };
  it('validateBrief', () => {
    expect(validateBrief(ok)).toMatchObject({ ok: true, brief: ok });
    expect(validateBrief({ ...ok, achten: 'x'.repeat(121) }).error).toMatch(/zu lang/);
    expect(validateBrief({ ...ok, heute: '' }).error).toMatch(/fehlt/);
    expect(validateBrief({ ...ok, date: '18.12.' }).error).toMatch(/date/);
    expect(validateBrief({ ...ok, date: '2026-12-18' }).date).toBe('2026-12-18');
    expect(validateBrief(null).error).toBeTruthy();
    expect(validateBrief({ ...ok, gestern: 5 }).error).toBeTruthy();
  });
  it('autoBrief: immer 4 kurze Zeilen', () => {
    const y = getDay('2026-12-15');
    const b = autoBrief({ today: TODAY, yesterday: { day: y, done: true, runs: [{ distance_m: 8200, hr_avg: 151 }] }, todayDay: getDay(TODAY), recentReasons: ['Coach: ' + 'sehr lang '.repeat(30)], focus: ['Schienbein'] });
    expect(b.gestern).toContain('8,2 km');
    for (const k of ['gestern', 'geaendert', 'heute', 'achten']) { expect(b[k].length).toBeGreaterThan(0); expect(b[k].length).toBeLessThanOrEqual(120); }
    expect(b.achten).toContain('Schienbein');
    expect(autoBrief({ today: TODAY, yesterday: null, todayDay: getDay('2026-12-19') }).heute).toContain('Ruhetag');
  });
});

describe('Plan-Daten', () => {
  it('PLAN hat die erwarteten Workouts', () => expect(Object.keys(PLAN.workouts).length).toBeGreaterThan(10));
});
