// Jede Übung, die in der App vorkommen kann, hat ein Video (Schlüssel wie in src/views/training.js pickVideo).
import { test, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import PLAN from '../src/data/plan.json';

const idx = JSON.parse(readFileSync('public/videos/index.json', 'utf8'));

function keys() {
  const out = new Set();
  const ex = [...PLAN.strength.A.exercises, ...PLAN.strength.B.exercises, ...Object.values(PLAN.extraExercises).flat()];
  for (const e of ex) for (const d of e.dose?.length ? e.dose : [{}]) {
    const n = d.variant?.name;
    out.add(n && n !== e.name ? `${e.id}:${n}` : e.id);
  }
  for (const w of Object.values(PLAN.fp.byPlanWeek)) {
    (w.stations || []).forEach((s) => out.add(s));
    (w.neu || []).forEach((n) => out.add(String(n.id)));
  }
  Object.keys(PLAN.fp.stations).forEach((s) => out.add(s));
  // Neu ab 2027: Kraft-Übungen N1–N8 und Dehnen
  PLAN.newExercises.forEach((e) => out.add(e.id));
  PLAN.stretch.exercises.forEach((e) => out.add(e.videoKey || e.id));
  return [...out];
}

test('jede Übung und jede Variante hat ein Video', () => {
  // „Brücke langsam“ (Wirbel für Wirbel) geht anders als das Brücken-Video: dafür zeigt die App die Schritte als Liste
  expect(keys().filter((k) => !idx[k])).toEqual(['A4:Brücke langsam']);
});

test('Video, Vorschaubild und Kapitel sind da', () => {
  for (const [k, v] of Object.entries(idx)) {
    expect(existsSync(`public/${v.src}`), `${k} ${v.src}`).toBe(true);
    expect(existsSync(`public/${v.poster}`), `${k} ${v.poster}`).toBe(true);
    expect(v.chapters.length, k).toBeGreaterThanOrEqual(3);
    expect(v.chapters.every((c, i) => c.label && c.text && (i === 0 || c.t > v.chapters[i - 1].t)), k).toBe(true);
  }
});
