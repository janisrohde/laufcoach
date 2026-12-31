// Uhr: aus dem wirksamen Plan (gleiche Quelle wie die App) wird, was die Uhr laden soll.
import { workoutFor } from './plan.js';

/** Kurze Prüfsumme (FNV-1a, 8 Hex-Zeichen). Kein Geheimnis, nur zum Erkennen von Änderungen. */
export function hash8(text) {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(text)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

/** Seriennummer der Datei: ändert sich der Lauf, ist es für die Uhr eine neue Datei. */
export const serialOf = (date, st) => parseInt(hash8(JSON.stringify([date, st])), 16) || 1;
/** Name des Laufs an diesem Tag (auch verschobene Läufe am Kraft-Tag). */
export const runOf = (day) => (day.items || []).find((i) => i.kind === 'watch')?.workout || null;

const LOW = 120;
/** Schritte für die Uhr mit den Anpassungen von heute (kürzer, Puls niedriger, ein Stück weniger). */
export function effectiveStructure(workout, lim = {}) {
  const w = workoutFor(workout, lim.zones);
  if (!w?.structure) return null;
  const top = Math.min(162, lim.hrMax || 162);
  const easy = (x) => [{ name: 'Locker', intensity: 'active', ...x, hr: [LOW, top] }];
  if (lim.maxMin) return easy({ time: lim.maxMin * 60 });
  if (lim.maxKm && w.kind === 'easy') return easy({ km: lim.maxKm });
  let dropped = !lim.dropRep;
  const walk = (list) => list.flatMap((s) => {
    if (s.repeat) {
      let n = s.repeat;
      if (!dropped && n > 1) { n -= 1; dropped = true; }
      return n > 1 ? { ...s, repeat: n, steps: walk(s.steps) } : walk(s.steps); // einmal = keine Wiederholung
    }
    if (!s.hr) return { ...s };
    // Locker darf nie „zu langsam“ piepen: Untergrenze 120 (sonst treibt die Uhr ihn an)
    // Muss der Puls heute niedriger bleiben als der Bereich, gilt nur die Obergrenze
    const lo = s.hr[0] <= 145 || (lim.hrMax && lim.hrMax < s.hr[0] + 5) ? LOW : s.hr[0];
    return { ...s, hr: [lo, lim.hrMax ? Math.min(s.hr[1], Math.max(lo + 5, lim.hrMax)) : s.hr[1]] };
  });
  return walk(structuredClone(w.structure));
}

const TYPE = { run: 'Lauf', strength: 'Kraft', fp: 'Lockern', rest: 'Ruhetag', before: 'Bald' };
/**
 * list = [{ day, limits, sick, paused }] ab heute. nameOf(date, workout) → Anzeigename.
 * Rückgabe: { v, today, runs: [{ d, n, h }], msg }
 */
export function watchPlan(list, nameOf) {
  const runs = [];
  for (const { day, limits } of list) {
    const w = runOf(day);
    const st = w && effectiveStructure(w, limits);
    if (st) runs.push({ d: day.date, n: nameOf(day.date, w), h: hash8(JSON.stringify([day.date, w, st])) });
  }
  const t = list[0]; const r0 = runOf(t.day);
  const today = { d: t.day.date, t: t.sick ? 'Krank' : r0 ? 'Lauf' : TYPE[t.day.type] || '', n: (t.sick ? 'Heute Pause' : r0 || t.day.title || '').slice(0, 40) };
  const msg = t.sick ? 'Kein Training. Ausruhen.' : t.paused ? 'Heute kein Lauf.' : undefined;
  const body = { today, runs, ...(msg ? { msg } : {}) };
  return { v: hash8(JSON.stringify(body)), ...body };
}
