import { describe, it, expect } from 'vitest';
import { Decoder, Encoder, Profile, Stream } from '@garmin/fitsdk';
import { PLAN, runMinutes } from '../shared/plan.js';
import { workoutFit, structureTotals, watchName, MAX_STEP_NAME, MAX_WATCH_NAME } from '../shared/fit.js';

const META = { serial: 20270107, created: '2027-01-07T00:00:00Z' };
const WORKOUTS = Object.entries(PLAN.workouts);
const st = (name) => PLAN.workouts[name].structure;
const flatSteps = (structure) => structure.flatMap((s) => (s.repeat ? s.steps : [s]));

function decode(bytes) {
  expect(new Decoder(Stream.fromByteArray(bytes)).isFIT()).toBe(true);
  expect(new Decoder(Stream.fromByteArray(bytes)).checkIntegrity()).toBe(true);
  const { messages, errors } = new Decoder(Stream.fromByteArray(bytes)).read();
  expect(errors).toEqual([]);
  return messages;
}

/** Decodierte FIT-Schritte zurück in die Form von structure (rechnet unabhängig von shared/fit.js). */
function toStructure(fitSteps) {
  const out = [];
  fitSteps.forEach((f, i) => {
    expect(f.messageIndex).toBe(i);
    if (f.durationType === 'repeatUntilStepsCmplt') {
      const start = out.findIndex((s) => s.index === f.durationValue);
      expect(start).toBeGreaterThanOrEqual(0);
      const steps = out.splice(start);
      out.push({ index: f.durationValue, repeat: f.targetValue, steps });
      return;
    }
    const s = { index: i, name: f.wktStepName, intensity: f.intensity };
    if (f.durationType === 'time') s.time = f.durationValue / 1000;
    else if (f.durationType === 'distance') s.km = f.durationValue / 100000;
    else { expect(f.durationType).toBe('open'); s.open = true; }
    if (f.targetType === 'heartRate') {
      expect(f.targetValue).toBe(0);
      s.hr = [f.customTargetValueLow - 100, f.customTargetValueHigh - 100];
    } else if (f.targetType === 'speed') {
      expect(f.targetValue).toBe(0);
      s.paceSec = [1000 / (f.customTargetValueHigh / 1000), 1000 / (f.customTargetValueLow / 1000)];
    } else expect(f.targetType).toBe('open');
    out.push(s);
  });
  return out;
}

const sec = (p) => Number(p.split(':')[0]) * 60 + Number(p.split(':')[1]);

function compare(decoded, wanted) {
  expect(decoded.length).toBe(wanted.length);
  decoded.forEach((d, i) => {
    const w = wanted[i];
    if (w.repeat) {
      expect(d.repeat).toBe(w.repeat);
      compare(d.steps, w.steps);
      return;
    }
    const { index, paceSec, ...rest } = d;
    const { pace, ...want } = w;
    expect(rest).toEqual(want);
    expect(!!paceSec).toBe(!!pace);
    if (pace) pace.forEach((p, k) => expect(Math.abs(paceSec[k] - sec(p))).toBeLessThan(0.1));
  });
}

/** Liest Zeiten, Strecken und Ziele aus den Text-Schritten der App. */
function fromText(workout) {
  const t = { seconds: 0, km: 0, hr: [], pace: [] };
  let reps = 1;
  const toSec = (n, unit) => (unit === 's' ? Number(n) : n.includes(':') ? sec(n) : Number(n) * 60);
  for (const text of workout.steps) {
    for (const m of text.matchAll(/Puls(?: bei)? (\d+)–(\d+)/g)) t.hr.push([Number(m[1]), Number(m[2])]);
    for (const m of text.matchAll(/Puls unter (\d+)/g)) t.hr.push([120, Number(m[1])]);
    for (const m of text.matchAll(/Tempo (\d:\d\d)–(\d:\d\d)/g)) t.pace.push([m[1], m[2]]);
    if (/^Lauf locker weiter|^Merk|^Gib|^Halte|^Drück|^Werd langsamer/.test(text)) continue;
    const rep = /(\d+)× (?:je )?([\d:]+) (min|s)/.exec(text);
    if (rep) { reps = Number(rep[1]); t.seconds += reps * toSec(rep[2], rep[3]); }
    const pyr = /Lauf ((?:\d, )+\d und \d) min/.exec(text);
    if (pyr) { const l = pyr[1].match(/\d/g).map(Number); reps = l.length - 1; t.seconds += l.reduce((a, b) => a + b, 0) * 60; continue; }
    const jog = /(?:Trab|trab|Lauf) (nach jedem Stück|danach|dazwischen)(?: je)? ([\d:]+) (min|s)/.exec(text);
    if (jog) t.seconds += (jog[1] === 'dazwischen' ? reps - 1 : reps) * toSec(jog[2], jog[3]);
    if (rep || jog) continue;
    const km = /([\d,]+) km/.exec(text);
    if (km) { t.km += Number(km[1].replace(',', '.')); continue; }
    const time = /Lauf ([\d:]+) (min|s)/.exec(text);
    if (time) t.seconds += toSec(time[1], time[2]);
  }
  return t;
}

describe('FIT-Workouts', () => {
  it('jedes Workout hat structure', () => {
    expect(WORKOUTS.length).toBeGreaterThanOrEqual(18);
    for (const [name, w] of WORKOUTS) expect(w.structure?.length, name).toBeGreaterThan(0);
  });

  describe.each(WORKOUTS)('%s', (name, w) => {
    it('ergibt eine gültige FIT-Datei mit genau diesen Schritten', () => {
      const m = decode(workoutFit(name, w.structure, META));
      expect(m.fileIdMesgs).toHaveLength(1);
      expect(m.fileIdMesgs[0]).toMatchObject({ type: 'workout', serialNumber: META.serial, timeCreated: new Date(META.created) });
      expect(m.workoutMesgs).toHaveLength(1);
      expect(m.workoutMesgs[0]).toMatchObject({ wktName: name, sport: 'running', numValidSteps: m.workoutStepMesgs.length });
      compare(toStructure(m.workoutStepMesgs), w.structure);
    });

    it('je Schritt höchstens ein Ziel, kurze Namen, Tempo oder Puls sinnvoll', () => {
      for (const s of flatSteps(w.structure)) {
        expect(!!s.hr && !!s.pace).toBe(false);
        expect(s.name.length).toBeLessThanOrEqual(MAX_STEP_NAME);
        if (s.hr) expect(s.hr[0]).toBeLessThan(s.hr[1]);
        if (s.pace) expect(sec(s.pace[0])).toBeLessThan(sec(s.pace[1]));
      }
    });

    it('Summen und Ziele passen zu den Text-Schritten und zur Dauer in der App', () => {
      const text = fromText(w);
      const total = structureTotals(w.structure);
      expect(total.seconds).toBe(text.seconds);
      expect(total.km).toBeCloseTo(text.km, 5);
      if (w.kind === 'long') expect(total.km).toBe(w.km);
      expect(Math.abs(total.estMinutes - runMinutes(name))).toBeLessThanOrEqual(5);

      const steps = flatSteps(w.structure);
      const uniq = (list) => [...new Set(list.map(String))].sort();
      expect(uniq(steps.filter((s) => s.pace).map((s) => s.pace))).toEqual(uniq(text.pace));
      if (!['Locker (frei)', 'Do Takt-Lauf'].includes(name)) expect(uniq(steps.filter((s) => s.hr).map((s) => s.hr))).toEqual(uniq(text.hr));
      const reps = w.structure.find((s) => s.repeat)?.repeat;
      if (reps) expect(reps).toBe(w.reps);
    });
  });

  it('Locker (frei): endet per Runden-Taste, Uhr piept erst über 164', () => {
    expect(st('Locker (frei)')).toEqual([{ name: 'Locker', intensity: 'active', open: true, hr: [145, 164] }]);
    expect(PLAN.workouts['Locker (frei)'].steps.join(' ')).toContain('über 164 piept');
  });

  it('Roh-Werte: bpm + 100, m/s × 1000, ms, cm, Wiederholung zeigt auf den ersten Schritt', () => {
    const raw = (name) => decode(workoutFit(name, st(name), META)).workoutStepMesgs;
    expect(raw('Lang 9 km')[1]).toMatchObject({ durationValue: 750000, customTargetValueLow: 245, customTargetValueHigh: 262 });
    const fast = raw('Di Schnell 8x1 min');
    expect(fast[1]).toMatchObject({ durationValue: 60000, customTargetValueLow: 3509, customTargetValueHigh: 3704 });
    expect(fast[3]).toMatchObject({ durationType: 'repeatUntilStepsCmplt', durationValue: 1, targetValue: 8 });
    const strides = raw('Di Steigerungen');
    expect(strides[4]).toMatchObject({ durationType: 'repeatUntilStepsCmplt', durationValue: 2, targetValue: 6 });
  });

  it('gleicher Input → gleiche Bytes, andere Nummer → andere Bytes', () => {
    const make = (serial) => Array.from(workoutFit('X', st('Di Steigerungen'), { ...META, serial }));
    expect(make(1)).toEqual(make(1));
    expect(make(1)).not.toEqual(make(2));
  });

  it('lehnt Unsinn ab', () => {
    const one = (s) => () => workoutFit('X', [{ name: 'A', intensity: 'active', ...s }], META);
    expect(one({ time: 60, hr: [145, 162], pace: ['5:00', '5:10'] })).toThrow(/höchstens ein Ziel/);
    expect(one({ time: 60, km: 1 })).toThrow(/genau eines/);
    expect(one({})).toThrow(/genau eines/);
    expect(one({ time: 60, pace: ['5:10', '5:00'] })).toThrow(/schnell, langsam/);
    expect(one({ time: 60, name: 'Viel zu langer Name' })).toThrow(/länger/);
    expect(() => workoutFit('X', st('Lang 9 km'), { serial: 0, created: 0 })).toThrow(/serial/);
    expect(() => workoutFit('X', st('Lang 9 km'), { serial: 1 })).toThrow(/created/);
    expect(() => workoutFit('X', undefined, META)).toThrow(/structure/);
  });
});

describe('watchName', () => {
  it('Datum vorn, Tag aus dem Datum', () => {
    expect(watchName('2027-01-07', 'Locker (frei)')).toBe('Do 7.1. Locker');
    expect(watchName('2027-01-10', 'Lang 13 km')).toBe('So 10.1. Lang 13 km');
    expect(watchName('2027-01-06', 'Di Schnell 4x2:30 min')).toBe('Mi 6.1. Schnell 4x2:30');
    expect(watchName('2027-01-05', 'Di Schwelle 2x10 min (Check)')).toBe('Di 5.1. Schwelle 2x10');
    expect(watchName('2027-01-12', 'Di Schwelle 20 min')).toBe('Di 12.1. Schwelle 20min');
  });

  it('jeder Name ist kurz genug, eindeutig und nicht abgeschnitten', () => {
    const names = WORKOUTS.map(([n]) => watchName('2026-12-29', n));
    expect(new Set(names).size).toBe(names.length);
    for (const n of names) {
      expect(n.length).toBeLessThanOrEqual(MAX_WATCH_NAME);
      expect(n).toMatch(/^Di 29\.12\. \S/);
      expect(n).not.toMatch(/ (Di|Do) /);
    }
    expect(names).toContain('Di 29.12. Schwelle 20min');
  });
});

describe('eigener Schreiber = Garmin-Encoder', () => {
  const read = (bytes) => { const d = new Decoder(Stream.fromByteArray([...bytes])); expect(d.checkIntegrity()).toBe(true); const r = d.read(); expect(r.errors).toEqual([]); return r.messages; };
  for (const [n, w] of Object.entries(PLAN.workouts)) {
    it(n, () => {
      const mine = read(workoutFit('Zügig Öl', w.structure, { serial: 4294967295, created: '2027-01-05T00:00:00Z' }));
      const e = new Encoder(); // dieselben Nachrichten noch einmal durch den Encoder von Garmin
      e.onMesg(Profile.MesgNum.FILE_ID, mine.fileIdMesgs[0]); e.onMesg(Profile.MesgNum.WORKOUT, mine.workoutMesgs[0]);
      for (const s of mine.workoutStepMesgs) e.onMesg(Profile.MesgNum.WORKOUT_STEP, s);
      expect(read(e.close())).toEqual(mine);
      expect(mine.workoutMesgs[0]).toMatchObject({ wktName: 'Zügig Öl', sport: 'running' });
      expect(mine.fileIdMesgs[0]).toMatchObject({ type: 'workout', manufacturer: 'development', serialNumber: 4294967295 });
    });
  }
});
it('der Server lädt keine Garmin-Bibliothek', async () => { const { readFileSync } = await import('node:fs'); expect(readFileSync('shared/fit.js', 'utf8')).not.toMatch(/^import/m); });
