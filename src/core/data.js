// Daten holen – mit Fallbacks, damit die App auch ohne Server (oder ohne neue Endpunkte) läuft
import { api, AuthError } from '../api.js';
import { PLAN, getDay, addDays, mondayOf } from '../../shared/plan.js';
import { state, today } from './state.js';

// ---------- Haken speichern: der Reihe nach, damit nichts sich überholt ----------
let queue = Promise.resolve();
const newest = {}; // je Punkt: Nummer der letzten Eingabe
/**
 * Haken setzen (sofort sichtbar) und in der richtigen Reihenfolge speichern.
 * Antwort: true = gespeichert (oder von einer neueren Eingabe abgelöst), false = nicht gespeichert und zurückgesetzt.
 */
export function saveDone(data, date, id, value) {
  data.saved ||= { ...data.done };
  data.done[id] = value;
  const key = `${date}|${id}`;
  const my = newest[key] = (newest[key] || 0) + 1;
  const job = queue.then(async () => {
    if (newest[key] !== my) return true;
    try { await api('/done', { method: 'POST', body: { date, item_id: id, value } }); data.saved[id] = value; return true; } catch (e) {
      if (e instanceof AuthError) throw e;
      if (newest[key] !== my) return true;
      data.done[id] = data.saved[id]; // nicht so tun, als wäre es gespeichert
      return false;
    }
  });
  queue = job.catch(() => {});
  return job;
}

// ---------- Letzter bekannter Stand je Tag (für „kein Netz“): mit Anpassungen, Krank-Pause und Haken ----------
const DAY_CACHE = 'laufcoach_days';
const readDays = () => { try { return JSON.parse(localStorage.getItem(DAY_CACHE) || '{}'); } catch { return {}; } };
function keepDay(date, mini, data) {
  try {
    const { chat, notes, myNotes, ...small } = data; // Chat bleibt auf dem Server
    const all = readDays(); all[`${date}|${mini ? 1 : 0}`] = small;
    const keep = Object.keys(all).sort().slice(-8);
    localStorage.setItem(DAY_CACHE, JSON.stringify(Object.fromEntries(keep.map((k) => [k, all[k]]))));
  } catch { /* Speicher voll: egal */ }
}

/** Tag laden (/day). Offline: letzter bekannter Stand, sonst Plan aus shared/plan.js. AuthError geht weiter an den Aufrufer. */
export async function loadDay(date = state.date, mini = state.mini) {
  await Promise.race([queue, new Promise((ok) => { setTimeout(ok, 2500); })]); // erst offene Haken fertig speichern
  try {
    const data = await api(`/day?date=${date}${mini ? '&mini=1' : ''}`);
    data.mini = mini;
    if (date === state.date) state.data = data;
    keepDay(date, mini, data);
    return data;
  } catch (e) {
    if (e instanceof AuthError) throw e;
    const old = readDays()[`${date}|${mini ? 1 : 0}`];
    const data = old?.day ? { notes: [], ...old, offline: true, known: true } : { day: getDay(date, { mini }), done: {}, runs: [], notes: [], messages: [], feedback: {}, ampel: null, offline: true, settings: {}, mini };
    if (date === state.date) state.data = data;
    return data;
  }
}

/** Ob ein Punkt des Tages erledigt ist (gleiche Logik wie bisher). */
export function isItemDone(it, done = {}, runs = [], check = null) {
  if (it.kind === 'check') return !!check;
  if (it.kind === 'runlog') return (runs || []).some((r) => r.rpe);
  if (it.kind === 'lesson') return !!done[it.id];
  const v = done[it.id] || 0;
  const n = (it.setList || []).length;
  return n > 1 ? v >= n : v > 0;
}
/** Übungen fürs Training (Kraft-Übungen + Lockern-Stationen) */
export const trainingItems = (day) => (day.items || []).filter((it) => it.kind === 'exercise' || it.kind === 'lesson');

/** Drei große Werte für die Heute-Karte und das Kalender-Sheet. */
export function dayStats(day) {
  const out = [];
  if (day.type === 'run' && day.workout) {
    const w = PLAN.workouts[day.workout] || {};
    const txt = [...(w.steps || []), w.summary || ''].join(' ');
    const hr = txt.match(/Puls (\d{3}–\d{3})/);
    const pace = txt.match(/Tempo (\d:\d{2}–\d:\d{2})/);
    if (/Berg/.test(day.workout)) out.push({ label: 'Tempo', value: 'zügig' });
    else if (hr) out.push({ label: 'Puls', value: hr[1] });
    if (pace) out.push({ label: 'Tempo', value: pace[1], unit: '/km' });
    if (!hr && !pace && !/Berg/.test(day.workout)) out.push({ label: 'Puls', value: '145–162' });
    const km = w.km ? String(w.km).replace('.', ',') : (w.summary || '').match(/(\d+(?:–\d+)?) km/)?.[1];
    if (km) out.push({ label: 'Strecke', value: km, unit: 'km', pre: w.km ? '' : 'ca.' });
    if (day.minutes) out.push({ label: 'Dauer', value: String(day.minutes), unit: 'min', pre: 'ca.' });
  } else if (day.type === 'strength') {
    const ex = (day.items || []).filter((i) => i.kind === 'exercise');
    out.push({ label: 'Übungen', value: String(ex.length) });
    out.push({ label: 'Dauer', value: String(day.minutes || 0), unit: 'min' });
    const sets = ex.reduce((a, i) => a + Math.max(1, (i.setList || []).length), 0);
    out.push({ label: 'Sätze', value: String(sets) });
  } else if (day.type === 'fp') {
    out.push({ label: 'Stationen', value: String(trainingItems(day).length) });
    out.push({ label: 'Dauer', value: String(day.minutes || 12), unit: 'min' });
  }
  return out.slice(0, 3);
}

export const letterOf = (type) => (type === 'run' ? 'R' : type === 'strength' ? 'K' : '–');

/** Monat laden: /month → sonst aus Plan + /week berechnen. */
export async function loadMonth(m) {
  try {
    const r = await api(`/month?m=${m}`);
    if (r && Array.isArray(r.days)) return r;
    throw new Error('kein Monat');
  } catch (e) {
    if (e instanceof AuthError) throw e;
    return monthFallback(m);
  }
}
async function monthFallback(m) {
  const t = today();
  const first = `${m}-01`;
  const days = [];
  for (let d = first; d.slice(0, 7) === m; d = addDays(d, 1)) {
    const day = getDay(d);
    const s = Object.fromEntries(dayStats(day).map((x) => [x.label, x.value]));
    days.push({ date: d, weekday: day.weekday, type: day.type, letter: letterOf(day.type), title: day.title, hr: s.Puls || null, km: s.Strecke || null, minutes: day.minutes || null, exercises: day.type === 'strength' ? +s['Übungen'] : null, done: false, sick: false, today: d === t, past: d < t });
  }
  // Erledigt-Status aus der bestehenden Wochen-Schnittstelle (wenn online)
  let known = false;
  try {
    const mons = [...new Set(days.map((d) => mondayOf(d.date)))];
    const weeks = await Promise.all(mons.map((mo) => api(`/week?date=${mo}`)));
    const byDate = Object.fromEntries(weeks.flatMap((w) => w.days).map((d) => [d.date, d]));
    for (const d of days) {
      const w = byDate[d.date];
      if (!w) continue;
      d.done = !!w.complete; d.title = w.title || d.title; d.type = w.type || d.type; d.letter = letterOf(d.type);
    }
    known = true;
  } catch (e) { if (e instanceof AuthError) throw e; }
  const tr = days.filter((d) => d.type === 'run' || d.type === 'strength');
  const done = tr.filter((d) => d.done).length;
  const expected = tr.filter((d) => !d.sick && (d.date < t || (d.date === t && d.done))).length;
  return { month: m, days, progress: { done, expected, total: tr.length, sickDays: 0 }, fallback: true, doneKnown: known };
}

export async function loadStreak() {
  try { const r = await api('/streak'); return typeof r?.count === 'number' ? r : null; } catch { return null; }
}
export async function loadBrief(date = today()) {
  try {
    const r = await api('/coach/brief');
    return r && (r.gestern || r.geaendert || r.heute || r.achten) ? r : null;
  } catch { return null; }
}

// Videos: public/videos/index.json (vom Video-Team). Fehlt die Datei → {} und Text-Fallback.
let videoIndex = null;
export function loadVideos() {
  videoIndex ||= fetch('./videos/index.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  return videoIndex;
}
/** Pfad aus index.json auflösen (relativ zu /videos/). */
export function videoUrl(p, fallback) {
  const s = String(p || fallback || '');
  if (!s) return '';
  if (/^https?:\/\//.test(s)) return s;
  const clean = s.replace(/^\.?\//, '');
  return clean.startsWith('videos/') ? `./${clean}` : `./videos/${clean}`;
}
