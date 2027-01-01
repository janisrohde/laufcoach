// Kapseln: Wochen-Box, Einnahme, Bestand und feste Sicherheitsregeln. Reine Logik ohne Datenbank.
// Die Produktliste selbst ist privat und liegt nur in der Datenbank (settings.kapseln), nie im Code.
import { addDays, weekday, mondayOf, diffDays } from './plan.js';

export const SLOTS = { am: 'Nach dem Frühstück', pm: 'Am Abend' };
const num = (v) => { const n = Number(String(v ?? '').replace(',', '.')); return v === '' || v == null || !Number.isFinite(n) ? null : n; };
const ids = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 20) : []);

/** Produktliste aus der Datenbank prüfen und mit sicheren Werten füllen. */
export function cleanProducts(list) {
  return (Array.isArray(list) ? list : []).filter((p) => p && /^[a-z0-9]{1,12}$/.test(p.id) && typeof p.name === 'string').slice(0, 20).map((p) => {
    const q = {
      id: p.id, name: p.name.slice(0, 40), slot: p.slot === 'pm' ? 'pm' : 'am', unit: String(p.unit || 'Kapsel').slice(0, 12), units: String(p.units || 'Kapseln').slice(0, 12),
      days: Array.isArray(p.days) ? p.days.filter((d) => Number.isInteger(d) && d >= 1 && d <= 6) : [1, 2, 3, 4, 5, 6],
      amount: Math.max(1, Math.min(3, num(p.amount) || 1)), amountSport: num(p.amountSport) ? Math.min(3, num(p.amountSport)) : null,
      unitMg: num(p.unitMg), limitMg: num(p.limitMg), maxPerWeek: num(p.maxPerWeek),
      substances: ids(p.substances), conflicts: ids(p.conflicts), needsOk: !!p.needsOk, ok: !!p.ok, blocked: String(p.blocked || '').slice(0, 200), needsLabel: !!p.needsLabel, needsEvery: !!p.needsEvery, everyDays: num(p.everyDays), since: /^\d{4}-\d\d-\d\d$/.test(p.since) ? p.since : null, label: String(p.label || '').slice(0, 80),
      advice: String(p.advice || '').slice(0, 300), why: String(p.why || '').slice(0, 300), stock: num(p.stock), on: !!p.on,
    };
    if (lockReason(q)) q.on = false; // Sicherung: nie an, wenn etwas ungeklärt ist
    return q;
  });
}
/** Warum lässt sich ein Produkt nicht einschalten? null = geht. */
export function lockReason(p) {
  if (p.blocked) return p.blocked; // steht so auf dem Etikett: kein Haken in der App hebt das auf
  if (p.needsOk && !p.ok) return 'Erst mit deinen Eltern oder einem Arzt klären und den Haken setzen.';
  if (p.needsLabel && !p.label.trim()) return 'Erst die Dosis vom Etikett eintragen.';
  if (p.needsEvery && !p.everyDays) return 'Erst eintragen, alle wie viele Tage es laut Etikett dran ist.';
  return null;
}
/** Depot: nur in jeder n-ten Woche. Aufgerundet, also nie öfter als auf dem Etikett. */
const everyWeeks = (p) => Math.max(1, Math.ceil(p.everyDays / 7));
const depotDue = (p, date) => !p.needsEvery || (!!p.since && date >= p.since && (diffDays(p.since, mondayOf(date)) / 7) % everyWeeks(p) === 0);
/** Menge an einem Tag. Mehr an Sporttagen nur, wenn das Etikett eingetragen ist und die Grenze hält. */
export function amountOn(p, sport) {
  if (sport && p.amountSport && p.amountSport > p.amount && p.unitMg && p.limitMg && p.unitMg * p.amountSport <= p.limitMg) return p.amountSport;
  return p.amount;
}
/** Welche Kapseln an einem Datum? Sonntag ist frei. */
export function capsFor(date, products, sport = false) {
  const wd = weekday(date);
  if (wd === 0) return [];
  return products.filter((p) => p.on && !lockReason(p) && p.days.includes(wd) && depotDue(p, date) && !(p.unitMg && p.limitMg && !p.maxPerWeek && p.unitMg * p.amount > p.limitMg))
    .filter((p) => !p.maxPerWeek || p.days.filter((d) => d <= wd).length <= p.maxPerWeek)
    .map((p) => ({ id: p.id, name: p.name, slot: p.slot, unit: p.unit, units: p.units, amount: amountOn(p, sport), sport: amountOn(p, sport) > p.amount }));
}
/** Doppelte Stoffe und verbotene Paare unter den eingeschalteten Produkten. */
export function warningsFor(products) {
  const on = products.filter((p) => p.on);
  const out = [];
  for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) {
    const a = on[i]; const b = on[j];
    const same = a.substances.filter((s) => b.substances.includes(s));
    if (same.length) out.push(`${a.name} und ${b.name} enthalten beide ${same.join(' und ')}. Das ist doppelt. Schalte eins davon aus.`);
  }
  for (const p of on) if (p.unitMg && p.limitMg && !p.maxPerWeek && p.unitMg * p.amount > p.limitMg) out.push(`${p.name}: Laut Etikett sind es ${p.unitMg} mg pro ${p.unit}. Das ist mehr als ${p.limitMg} mg am Tag. Darum steht es nicht im Plan. Frag deine Eltern oder in der Apotheke.`);
  return out;
}

/** Änderung aus der App prüfen. Rückgabe { products } oder { error }. */
export function changeProduct(products, id, b, today = null) {
  const p = products.find((x) => x.id === id);
  if (!p) return { error: 'Dieses Produkt gibt es nicht.' };
  const n = { ...p };
  if ('ok' in b) n.ok = b.ok === true;
  if ('label' in b) n.label = String(b.label || '').slice(0, 80);
  if ('unitMg' in b) { const v = num(b.unitMg); if (v != null && (v <= 0 || v > 5000)) return { error: 'Der Wert vom Etikett passt nicht.' }; n.unitMg = v; }
  if ('stock' in b) { const v = num(b.stock); if (v != null && (v < 0 || v > 2000)) return { error: 'Der Bestand passt nicht.' }; n.stock = v; }
  if ('everyDays' in b && p.needsEvery) { const v = num(b.everyDays); if (v != null && (!Number.isInteger(v) || v < 1 || v > 365)) return { error: 'Bitte die Tage vom Etikett eintragen, zum Beispiel 20.' }; n.everyDays = v; }
  if ('on' in b) n.on = b.on === true;
  // Start ist ein Montag. Ändert sich der Abstand später, zählt er ab der letzten möglichen Einnahme neu.
  if (n.needsEvery && n.everyDays && today) {
    if (n.on && !p.since) n.since = weekday(today) === 1 ? today : addDays(mondayOf(today), 7);
    else if (p.since && n.everyDays !== p.everyDays) n.since = addDays(mondayOf(today), 7 * everyWeeks(n));
  }
  if (n.on) {
    const lock = lockReason(n);
    if (lock && b.on === true) return { error: lock };
    if (lock) n.on = false;
    const clash = products.find((x) => x.id !== id && x.on && (n.conflicts.includes(x.id) || x.conflicts.includes(id)));
    if (clash && n.on) return { error: `${n.name} und ${clash.name} dürfen nicht zusammen an sein. Schalte erst ${clash.name} aus.` };
  }
  return { products: products.map((x) => (x.id === id ? n : x)) };
}

/** Darf heute abgehakt werden? taken = Zeilen { date, product } dieser Woche. */
export function takeError({ date, today, product, products, taken, sport }) {
  if (date !== today) return date < today ? 'Verpasst ist verpasst. Nicht nachholen.' : 'Das ist erst an dem Tag dran.';
  const p = products.find((x) => x.id === product);
  if (!p || !capsFor(date, products, sport).some((c) => c.id === product)) return 'Das ist heute nicht dran.';
  const week = taken.filter((t) => t.product === product && t.date !== date && mondayOf(t.date) === mondayOf(date));
  if (p.maxPerWeek && week.length >= p.maxPerWeek) return `${p.name} nur ${p.maxPerWeek}× pro Woche. Diese Woche ist schon alles genommen.`;
  if (taken.some((t) => t.date === date && t.product !== product && (p.conflicts.includes(t.product) || products.find((x) => x.id === t.product)?.conflicts.includes(product)))) return `${p.name} passt nicht zu etwas, das du heute schon genommen hast.`;
  return null;
}

/** Montag der Woche, die gefüllt wird: sonntags die nächste, sonst die laufende. */
export const boxWeek = (today) => (weekday(today) === 0 ? addDays(today, 1) : mondayOf(today));
/** Inhalt der Box Mo–Sa. sportOf(date) → bool */
export function boxContent(week, products, sportOf) {
  return Array.from({ length: 6 }, (_, i) => { const date = addDays(week, i); return { date, items: capsFor(date, products, sportOf(date)) }; });
}
const sigOf = (items) => items.map((c) => `${c.id}:${c.amount}`).sort().join(',');
export const boxSnapshot = (days) => Object.fromEntries(days.map((d) => [d.date, sigOf(d.items)]));
/** Tage ab heute, deren Inhalt sich seit dem Füllen geändert hat. */
export function boxChanged(days, snapshot, today) {
  return snapshot ? days.filter((d) => d.date >= today && snapshot[d.date] !== sigOf(d.items)).map((d) => d.date) : [];
}
/** Packliste: wie viele Kapseln insgesamt in die Box kommen (ab heute). */
export function packList(days, today) {
  const m = new Map();
  for (const d of days) if (d.date >= today) for (const c of d.items) { const x = m.get(c.id) || { id: c.id, name: c.name, unit: c.unit, units: c.units, total: 0 }; x.total += c.amount; m.set(c.id, x); }
  return [...m.values()];
}
/** Reicht noch bis zu welchem Tag? Rechnet den echten Plan voraus (höchstens 180 Tage). */
export function stockDays(p, today, sportOf = () => false) {
  if (p.stock == null || !p.on) return null;
  let left = p.stock;
  for (let i = 0; i <= 180; i++) {
    const c = capsFor(addDays(today, i), [p], i < 14 ? sportOf(addDays(today, i)) : !!p.amountSport)[0];
    if (c) { if (left < c.amount) return i; left -= c.amount; }
  }
  return 180;
}
