import { describe, it, expect } from 'vitest';
import { cleanProducts, capsFor, amountOn, warningsFor, changeProduct, takeError, boxWeek, boxContent, boxSnapshot, boxChanged, packList, stockDays } from '../shared/kapseln.js';

// Erfundene Produkte (die echte Liste ist privat)
const P = cleanProducts([
  { id: 'a', name: 'A', on: true, substances: ['X'] },
  { id: 'z', name: 'Z', on: true, days: [1, 4], maxPerWeek: 2, substances: ['Zi'], conflicts: ['s'] },
  { id: 'm', name: 'M', slot: 'pm', on: true, amountSport: 2, limitMg: 250 },
  { id: 'd', name: 'D', on: true, needsOk: true, needsLabel: true, substances: ['Vi'] },
  { id: 's', name: 'S', on: false, needsOk: true, substances: ['X', 'Zi'] },
]);
const withMg = (mg) => P.map((p) => (p.id === 'm' ? { ...p, unitMg: mg } : p));
const names = (d, sport, pr = P) => capsFor(d, pr, sport).map((c) => `${c.id}${c.amount}`).join(' ');

describe('Kapseln', () => {
  it('Woche: So frei, Z nur Mo und Do', () => {
    expect(names('2027-01-04')).toBe('a1 z1 m1'); expect(names('2027-01-05')).toBe('a1 m1'); expect(names('2027-01-07')).toBe('a1 z1 m1'); expect(names('2027-01-10')).toBe('');
  });
  it('ungeklärt ist nie an, auch wenn es so gespeichert wurde', () => expect(P.find((p) => p.id === 'd').on).toBe(false));
  it('zwei an Sporttagen nur mit Etikett und bis zur Grenze', () => {
    const m = (mg) => withMg(mg).find((p) => p.id === 'm');
    expect(amountOn(m(null), true)).toBe(1); expect(amountOn(m(125), true)).toBe(2); expect(amountOn(m(126), true)).toBe(1); expect(amountOn(m(100), false)).toBe(1);
  });
  it('schon eine Kapsel über der Grenze: nicht im Plan, mit Warnung', () => { expect(names('2027-01-05', false, withMg(400))).toBe('a1'); expect(warningsFor(withMg(400)).join()).toContain('250'); });
  it('Einschalten nur mit Haken und Etikett', () => {
    expect(changeProduct(P, 'd', { on: true }).error).toMatch(/Eltern/);
    expect(changeProduct(P, 'd', { on: true, ok: true }).error).toMatch(/Etikett/);
    const r = changeProduct(P, 'd', { on: true, ok: true, label: '1x' }); expect(r.products.find((p) => p.id === 'd').on).toBe(true);
    expect(changeProduct(r.products, 'd', { ok: false }).products.find((p) => p.id === 'd').on).toBe(false);
  });
  it('verbotenes Paar in beide Richtungen, Doppel-Warnung', () => {
    expect(changeProduct(P, 's', { on: true, ok: true }).error).toMatch(/nicht zusammen/);
    const noZ = changeProduct(P, 'z', { on: false }).products; const s = changeProduct(noZ, 's', { on: true, ok: true }).products;
    expect(changeProduct(s, 'z', { on: true }).error).toMatch(/nicht zusammen/); expect(warningsFor(s)[0]).toContain('doppelt');
  });
  it('Mengen und Grenzen lassen sich nicht über die App ändern', () => { const r = changeProduct(P, 'z', { amount: 3, maxPerWeek: 7, days: [1, 2, 3], limitMg: 999 }); expect(r.products.find((p) => p.id === 'z')).toEqual(P.find((p) => p.id === 'z')); });
  it('Abhaken: nur heute, nicht nachholen, höchstens 2× pro Woche', () => {
    const base = { today: '2027-01-07', products: P, taken: [], product: 'z' };
    expect(takeError({ ...base, date: '2027-01-07' })).toBeNull();
    expect(takeError({ ...base, date: '2027-01-04' })).toMatch(/nachholen/);
    expect(takeError({ ...base, date: '2027-01-08' })).toBeTruthy();
    expect(takeError({ ...base, date: '2027-01-06', today: '2027-01-06' })).toMatch(/nicht dran/);
    expect(takeError({ ...base, date: '2027-01-07', taken: [{ date: '2027-01-04', product: 'z' }, { date: '2027-01-05', product: 'z' }] })).toMatch(/2×/);
  });
  it('mehr als maxPerWeek geplante Tage werden abgeschnitten', () => { const q = cleanProducts([{ id: 'z', name: 'Z', on: true, maxPerWeek: 2 }]); expect([4, 5, 6, 7, 8, 9].filter((d) => capsFor(`2027-01-0${d}`, q).length)).toEqual([4, 5]); });
  it('Box: nur trainingsabhängige Fächer ändern sich', () => {
    const pr = withMg(100); const sport = new Set(['2027-01-05', '2027-01-06']);
    const a = boxContent('2027-01-04', pr, (d) => sport.has(d)); const snap = boxSnapshot(a);
    expect(boxChanged(a, snap, '2027-01-04')).toEqual([]); sport.delete('2027-01-06');
    const b = boxContent('2027-01-04', pr, (d) => sport.has(d));
    expect(boxChanged(b, snap, '2027-01-04')).toEqual(['2027-01-06']); expect(boxChanged(b, snap, '2027-01-07')).toEqual([]);
    expect(packList(a, '2027-01-04').map((p) => [p.id, p.total])).toEqual([['a', 6], ['z', 2], ['m', 8]]);
  });
  it('Sonntag füllt die nächste Woche', () => { expect(boxWeek('2027-01-10')).toBe('2027-01-11'); expect(boxWeek('2027-01-09')).toBe('2027-01-04'); });
  it('Bestand rechnet freie Sonntage mit', () => { const p = { ...P[0], stock: 6 }; expect(stockDays(p, '2027-01-04')).toBe(7); expect(stockDays({ ...p, stock: 0 }, '2027-01-04')).toBe(0); expect(stockDays({ ...p, stock: null }, '2027-01-04')).toBeNull(); });
});

describe('gesperrt laut Etikett', () => {
  it('lässt sich auch mit allen Haken nicht einschalten', () => {
    const [p] = cleanProducts([{ id: 'x1', name: 'Test', on: true, ok: true, needsOk: true, label: '5 g', blocked: 'Nicht für Jugendliche.' }]);
    expect(p.on).toBe(false);
    expect(changeProduct([p], 'x1', { ok: true, label: '5 g', on: true }).error).toMatch(/Jugendliche/);
    expect(capsFor('2027-01-04', [p])).toEqual([]);
  });
});

describe('Depot: nie öfter als auf dem Etikett', () => {
  const [d] = cleanProducts([{ id: 'dp', name: 'Depot', days: [1], maxPerWeek: 1, needsOk: true, needsLabel: true, needsEvery: true }]);
  const full = { ok: true, label: '1 Tablette', on: true };
  const due = (p) => Array.from({ length: 84 }, (_, i) => new Date(Date.parse('2027-01-01') + i * 864e5).toISOString().slice(0, 10)).filter((x) => capsFor(x, [p]).length);
  it('ohne Abstand bleibt es aus', () => { expect(changeProduct([d], 'dp', full, '2027-01-01').error).toMatch(/alle wie viele Tage/); expect(changeProduct([d], 'dp', { ...full, everyDays: '0' }, '2027-01-01').error).toBeTruthy(); });
  it('20 Tage = jeder dritte Montag, über den Jahresplan hinweg', () => { const p = changeProduct([d], 'dp', { ...full, everyDays: '20' }, '2027-01-01').products[0]; expect(due(p)).toEqual(['2027-01-04', '2027-01-25', '2027-02-15', '2027-03-08']); });
  it('7 Tage = jeder Montag', () => { const p = changeProduct([d], 'dp', { ...full, everyDays: 7 }, '2027-01-04').products[0]; expect(due(p).slice(0, 2)).toEqual(['2027-01-04', '2027-01-11']); });
  it('aus und wieder an verschiebt nichts nach vorn, neuer Abstand zählt neu', () => {
    let l = changeProduct([d], 'dp', { ...full, everyDays: 20 }, '2027-01-04').products;
    l = changeProduct(changeProduct(l, 'dp', { on: false }, '2027-01-05').products, 'dp', { on: true }, '2027-01-06').products; expect(l[0].since).toBe('2027-01-04');
    l = changeProduct(l, 'dp', { everyDays: 14 }, '2027-01-05').products; expect(due(l[0])[0]).toBe('2027-01-18');
  });
});
