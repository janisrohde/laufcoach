// Monatsansicht, Streak (Flamme), Soll/Ist und automatische Coach-Kurzfassung.
// Reine Funktionen ohne Datenbank: der Worker liefert Plan-Tage, Haken und Läufe, hier wird gerechnet.
import { PLAN, addDays, diffDays, weekday, berlinDate } from './plan.js';
import { isSickNote, isOkNote, fitAfter } from './coach.js';

const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export const isMonth = (m) => typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m);
export const isDateStr = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;

/** Monatsgrenzen: { first, last, days }. */
export function monthRange(m) {
  const first = `${m}-01`;
  const next = Number(m.slice(5)) === 12 ? `${Number(m.slice(0, 4)) + 1}-01-01` : `${m.slice(0, 5)}${String(Number(m.slice(5)) + 1).padStart(2, '0')}-01`;
  const last = addDays(next, -1);
  return { first, last, days: diffDays(last, first) + 1 };
}

/** Manuelle Overrides (Tabelle overrides) eines Tages in das Format von getDay(ctx.overrides) – ohne Ampel-Logik. */
export function manualOverrides(rows, date) {
  const ov = { reasons: [] };
  for (const m of (rows || []).filter((x) => x.date === date)) {
    if (m.field === 'workout' && PLAN.workouts[m.value]) ov.workout = m.value;
    if (m.field === 'pause') ov.pause = m.value === '1';
    if (m.field === 'moved') ov.moved = true;
    if (m.field === 'addRun' && PLAN.workouts[m.value]) ov.addRun = m.value;
    if (m.field === 'addSession') { try { ov.addSession = JSON.parse(m.value); } catch { /* alt */ } }
    if (m.field === 'runNote') ov.runNote = m.value;
  }
  return ov;
}

/**
 * Krankheitstage zwischen from und to (JJJJ-MM-TT, inklusive).
 * Krank = Override „pause“ mit Grund „krank …“, oder Notiz von Janis „ich bin krank“ (ohne spätere „alles gut“-Notiz am selben Tag).
 */
export function sickDays(rows, notes, from, to) {
  const out = new Set();
  const pauses = {}; // nur die letzte Pause-Zeile je Tag gilt („0“ nimmt sie zurück)
  for (const m of rows || []) if (m.field === 'pause') pauses[m.date] = m;
  for (const m of Object.values(pauses)) {
    if (m.value === '1' && /krank/i.test(m.reason || '') && m.date >= from && m.date <= to && !fitAfter(notes, m)) out.add(m.date);
  }
  const byDate = {};
  for (const n of notes || []) if (n.date >= from && n.date <= to) (byDate[n.date] ||= []).push(n);
  for (const [d, list] of Object.entries(byDate)) {
    list.sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || '')));
    let sick = false;
    for (const n of list) { if (isSickNote(n.text)) sick = true; else if (isOkNote(n.text)) sick = false; }
    if (sick) out.add(d);
  }
  return out;
}

const isTraining = (type) => type === 'run' || type === 'strength';
const letterOf = (type) => (type === 'run' ? 'R' : type === 'strength' ? 'K' : '–');

/** Ist ein Lauf-Tag/Kraft-Tag/Lockern-Tag erledigt? Gleiche Regel wie isItemDone in der App. */
/** Ab diesem Anteil erledigter Übungen gilt ein Kraft-/FP-Tag als erledigt (überall gleich). */
export const KRAFT_SCHWELLE = 0.6;

export function dayDone(day, doneMap = {}, runs = []) {
  if (!day) return false;
  if (day.type === 'run') return (runs || []).some((r) => r.date === day.date);
  if (doneMap['day:mini']) return true; // Kurze Version komplett geschafft
  const lessons = day.type === 'fp';
  const items = (day.items || []).filter((it) => (lessons ? it.kind === 'lesson' : it.kind === 'exercise'));
  if (!items.length) return false;
  const ok = items.filter((it) => {
    if (lessons) return !!doneMap[it.id];
    const v = doneMap[it.id] || 0;
    const n = (it.setList || []).length;
    return n > 1 ? v >= n : v > 0;
  }).length;
  return ok >= Math.ceil(items.length * KRAFT_SCHWELLE);
}

/** Pulsbereich und Strecke eines Laufs für die Anzeige. */
export function runFacts(workout) {
  const w = PLAN.workouts[workout];
  if (!w) return { hr: null, km: null, kmText: null };
  if (w.kind === 'long') return { hr: '145–162', km: w.km, kmText: String(w.km).replace('.', ',') };
  if (w.kind === 'easy') return { hr: '145–162', km: 8, kmText: '6–8' };
  if (/Test/.test(workout)) return { hr: null, km: 5, kmText: '5' };
  if (/Fahrtspiel|Pyramide|Berg/.test(workout)) return { hr: null, km: null, kmText: null }; // nach Gefühl und Tempo
  if (/Schwelle/.test(workout)) return { hr: '172–180', km: null, kmText: null };
  if (/Zügig/.test(workout)) return { hr: '163–171', km: null, kmText: null };
  if (/Schnell/.test(workout)) return { hr: 'ab 181', km: null, kmText: null };
  return { hr: '145–162', km: null, kmText: null }; // Steigerungen: locker mit kurzen Spurts
}
const shortOf = (day) => {
  if (day.type === 'run') { const k = PLAN.workouts[day.workout]?.kind; return k === 'long' ? 'Langer Lauf' : k === 'tempo' ? 'Tempo-Lauf' : 'Lockerer Lauf'; }
  if (day.type === 'strength') return day.strengthKey ? `Kraft ${day.strengthKey}` : 'Kraft';
  if (day.type === 'fp') return 'Lockern';
  if (day.type === 'before') return '';
  return 'Ruhetag';
};

/**
 * Ein Tag der Monatsansicht.
 * plan = geplanter Tag (mit Verschiebungen), eff = Tag mit Anpassungen (Titel, Übungen), beide von getDay.
 */
export function monthDay({ date, today, plan, eff, doneMap, runs, sick, paused, done }) {
  const day = eff && eff.type === plan.type ? eff : plan;
  const type = plan.type === 'before' ? 'before' : plan.type;
  const facts = type === 'run' ? runFacts(day.workout || plan.workout) : { hr: null, km: null, kmText: null };
  const exercises = type === 'strength' ? day.items.filter((it) => it.kind === 'exercise').length : type === 'fp' ? day.items.filter((it) => it.kind === 'lesson').length : 0;
  const doneDay = type === 'before' || type === 'rest' ? false : done !== undefined ? !!done : dayDone(eff && eff.type === plan.type ? eff : plan, doneMap, runs);
  return {
    date, weekday: weekday(date), wd: WD[weekday(date)], type, letter: letterOf(type),
    title: type === 'before' ? '' : day.title || plan.title || '', short: shortOf(plan),
    hr: facts.hr, km: facts.km, kmText: facts.kmText,
    minutes: type === 'run' || type === 'strength' || type === 'fp' ? day.minutes || plan.minutes || 0 : 0,
    exercises, done: doneDay, sick: !!sick && !doneDay, paused: !!paused && !doneDay && !sick, today: date === today, past: date < today,
  };
}

/** Fortschritt im Monat (Soll/Ist). Krankheitstage zählen nicht. */
export function monthProgress(days, today) {
  const train = days.filter((d) => isTraining(d.type));
  const counted = train.filter((d) => !d.sick && !d.paused);
  const expected = counted.filter((d) => d.date < today || (d.date === today && d.done)).length;
  return { done: train.filter((d) => d.done).length, expected, total: counted.length, sickDays: days.filter((d) => d.sick).length };
}

/** Streak: Trainings (Lauf/Kraft) in Folge erledigt, rückwärts ab heute. */
export function computeStreak(days, today) {
  // days: [{date, type, done, sick}] aufsteigend, mindestens bis heute
  const list = days.filter((d) => d.date <= today);
  let count = 0;
  for (let i = list.length - 1; i >= 0; i--) {
    const d = list[i];
    if (!isTraining(d.type) || ((d.sick || d.paused) && !d.done)) continue;
    if (d.date === today && !d.done) continue; // heute zählt erst, wenn erledigt
    if (d.done) count++;
    else break;
  }
  let best = 0; let run = 0;
  for (const d of list) {
    if (!isTraining(d.type) || ((d.sick || d.paused) && !d.done)) continue;
    if (d.done) { run++; best = Math.max(best, run); } else if (d.date !== today) run = 0;
  }
  return { count, best: Math.max(best, count) };
}

// ---------- Coach in 4 Zeilen ----------
const cut = (s, n = 120) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };
export const BRIEF_KEYS = ['gestern', 'geaendert', 'heute', 'achten'];

/** Eingabe für POST /coach/brief prüfen. Fehler → { error }. */
export function validateBrief(b) {
  if (!b || typeof b !== 'object') return { error: 'Body fehlt' };
  const out = {};
  for (const k of BRIEF_KEYS) {
    if (typeof b[k] !== 'string' || !b[k].trim()) return { error: `${k} fehlt (Text, höchstens 120 Zeichen)` };
    if (b[k].length > 120) return { error: `${k} ist zu lang (höchstens 120 Zeichen)` };
    out[k] = b[k].trim();
  }
  if (b.date != null && !isDateStr(b.date)) return { error: 'date muss JJJJ-MM-TT sein' };
  return { ok: true, date: b.date || null, brief: out };
}

/**
 * Automatische Kurzfassung, wenn der Coach noch keine geschrieben hat.
 * in: { today, yesterday: {day, done, runs}, todayDay, reasons[], focus[] }
 */
export function autoBrief({ today, yesterday, todayDay, recentReasons = [], focus = [] }) {
  let gestern = 'Gestern war frei.';
  const y = yesterday?.day;
  if (y && y.type === 'run') {
    const r = (yesterday.runs || [])[0];
    gestern = r ? `Gestern: ${y.workout}${r.distance_m ? `, ${(r.distance_m / 1000).toFixed(1).replace('.', ',')} km` : ''}${r.hr_avg ? `, Puls ${r.hr_avg}` : ''}.` : `Gestern war ${y.workout} geplant, noch kein Lauf eingetragen.`;
  } else if (y && y.type === 'strength') gestern = yesterday.done ? `Gestern: ${y.title} geschafft.` : `Gestern war ${y.title} geplant, nicht ganz geschafft.`;
  else if (y && y.type === 'fp') gestern = yesterday.done ? 'Gestern: Lockern gemacht.' : 'Gestern war Lockern dran.';
  const geaendert = recentReasons.length ? cut(String(recentReasons[0]).replace(/^Coach:\s*/, '')) : 'Nichts geändert, der Plan läuft.';
  let heute = 'Heute ist Ruhetag.';
  if (todayDay) {
    if (todayDay.type === 'run') { const f = runFacts(todayDay.workout); heute = `Heute: ${todayDay.workout}${f.hr ? `, Puls ${f.hr}` : ''}.`; }
    else if (todayDay.type === 'strength') heute = `Heute: ${todayDay.title}, ${todayDay.items.filter((i) => i.kind === 'exercise').length} Übungen, ca. ${todayDay.minutes} min.`;
    else if (todayDay.type === 'fp') heute = `Heute: Ruhetag mit ${todayDay.minutes || 12} min Lockern.`;
    else if (todayDay.type === 'before') heute = 'Dein Plan startet bald.';
  }
  let achten = 'Locker bleiben und genug schlafen.';
  if (focus.length) achten = `Achte auf ${focus.join(' und ')}. Melde dich, wenn es zwickt.`;
  else if (todayDay?.type === 'run') achten = PLAN.workouts[todayDay.workout]?.kind === 'tempo' ? 'Erst gut einlaufen, in den Pausen wirklich traben.' : 'Puls unter 164 halten, lieber langsamer.';
  else if (todayDay?.type === 'strength') achten = 'Sauber machen ist wichtiger als schnell.';
  return { date: today, gestern: cut(gestern), geaendert: cut(geaendert), heute: cut(heute), achten: cut(achten) };
}

export { berlinDate };
