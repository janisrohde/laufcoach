import { describe, it, expect } from 'vitest';
import { getDay } from '../shared/plan.js';
import { KINDS, MAX_PER_DAY, MERGE_MIN, cleanNotify, daySchedule, messageFor, mergeMessages, daySig, minutes, pushErrorText } from '../shared/notify.js';

const settings = { morningWeek: '06:45', morningWeekend: '08:30', notify: cleanNotify() };
const sched = (date, over = {}) => daySchedule({ date, settings, day: getDay(date), caps: { am: 3, pm: 1, any: true }, ...over });
const kinds = (s) => s.flatMap((x) => x.kinds);

describe('Nachrichten-Plan', () => {
  it('jeden Tag höchstens 5, nie zwei innerhalb von 15 min', () => {
    for (let i = 4; i <= 31; i++) {
      const s = sched(`2027-01-${String(i).padStart(2, '0')}`, { stretch: true });
      expect(s.length).toBeLessThanOrEqual(MAX_PER_DAY);
      for (let k = 1; k < s.length; k++) expect(s[k].at - s[k - 1].at).toBeGreaterThan(MERGE_MIN);
    }
  });
  it('Kapseln morgens und Training sind eine Nachricht', () => expect(sched('2027-01-05')[0]).toEqual({ at: minutes('06:45'), kinds: ['morning', 'capsAM'] }));
  it('Samstag: Kapseln wecken nicht vor der Morgen-Zeit', () => expect(sched('2027-01-09')[0]).toEqual({ at: minutes('08:30'), kinds: ['morning', 'capsAM'] }));
  it('Sonntag: keine Kapseln, aber Box füllen', () => { const k = kinds(sched('2027-01-10')); expect(k).toContain('box'); expect(k).not.toContain('capsAM'); expect(k).not.toContain('capsPM'); });
  it('Kapseln und Dehnen fallen nie weg', () => { const k = kinds(sched('2027-01-04', { stretch: true })); for (const x of ['capsAM', 'capsPM', 'stretch']) expect(k).toContain(x); });
  it('jede Art lässt sich abschalten', () => { for (const x of Object.keys(KINDS)) for (const d of ['2027-01-04', '2027-01-05', '2027-01-10']) expect(kinds(daySchedule({ date: d, settings: { ...settings, notify: cleanNotify({ off: [x] }) }, day: getDay(d), caps: { am: 1, pm: 1, any: true }, stretch: true }))).not.toContain(x); });
  it('ohne Produkte keine Kapsel-Nachricht', () => expect(kinds(sched('2027-01-05', { caps: {} })).some((k) => k.startsWith('caps'))).toBe(false));
  it('Müll in den Einstellungen wird verworfen', () => expect(cleanNotify({ off: ['x', 'box', '__proto__'], times: { box: '99:00', capsAM: '07:15', morning: '01:00' } })).toEqual({ off: ['box'], times: { capsAM: '07:15' } }));
});
describe('Texte', () => {
  const day = getDay('2027-01-05');
  it('Abgehakt = keine Erinnerung', () => {
    const f = { date: '2027-01-05', day, capsAM: [], capsPM: [], doneCount: 1, ran: true, checked: true, boxFilled: true, stretch: { minutes: 12, done: true } };
    for (const k of ['capsAM', 'capsPM', 'remind', 'runlog', 'precheck', 'box', 'stretch']) expect(messageFor(k, f)).toBeNull();
  });
  it('geänderter Lauf steht in der Nachricht', () => {
    const d = getDay('2027-01-05', { overrides: { workout: 'Locker (frei)', reasons: ['Du bist müde.'] } });
    const m = messageFor('morning', { date: '2027-01-05', day: d });
    expect(m.title).toContain('Locker (frei)'); expect(m.title).toContain('angepasst'); expect(m.body).toContain('müde');
    expect(daySig(d)).not.toBe(daySig(day));
  });
  it('Zusammenfassen behält beide Inhalte', () => { const m = mergeMessages([{ title: 'A', body: 'a', url: '1' }, { title: 'B', body: 'b', url: '2' }]); expect(m).toEqual({ title: 'A', body: 'a\nB: b', url: '1' }); });
  it('Fehlertexte für alle Fälle', () => { for (const s of ['none', 400, 403, 404, 410, 413, 429, 500, 0]) expect(pushErrorText(s).length).toBeGreaterThan(20); });
});
