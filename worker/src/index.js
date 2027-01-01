// Laufcoach-API (Cloudflare Worker + D1)
import { getDay, berlinDate, berlinTime, addDays, diffDays, weekday, planWeek, PLAN } from '../../shared/plan.js';
import { adjust, baseDay, weekReport, parseNote, weakSpots, AREAS } from '../../shared/coach.js';
import { analyzeRun } from '../../shared/analysis.js';
import { spotStatus, ANSWERS } from '../../shared/followup.js';
import { coachReply } from './ai.js';
import { replyPromise, nextCoachRound, COACH_HOURS } from '../../shared/config.js';
import { monthRange, isMonth, isDateStr, manualOverrides, sickDays, dayDone, monthDay, monthProgress, computeStreak, autoBrief, validateBrief } from '../../shared/month.js';
import { planChange } from '../../shared/planchange.js';
import { applyExTexts, exerciseIds, buildExText, knownExId, normDone } from '../../shared/extexts.js';
import { KINDS, WINDOW_MIN, isTime, cleanNotify, daySchedule, messageFor, mergeMessages, daySig, pushErrorText } from '../../shared/notify.js';
import { cleanProducts, capsFor, warningsFor, changeProduct, takeError, boxWeek, boxContent, boxSnapshot, boxChanged, packList, stockDays, lockReason } from '../../shared/kapseln.js';
import { effectiveStructure, watchPlan, runOf, serialOf } from '../../shared/watch.js';
import { workoutFit, watchName } from '../../shared/fit.js';
import { sendPush, sendOnce, pushStatus, pushHostOk } from './push.js';

const followupsFor = (date, data) => spotStatus(date, weakSpots(date, data.runs, data.checks, data.athleteNotes, data.spotChecks), data.spotChecks);
// Sofort-Antwort von Claude, höchstens ~25 s warten
const askCoach = (env, date, trigger, opts = {}) => {
  const p = coachReply(env, date, trigger, { ...opts, sendPush: (x) => sendPush(env, x) });
  let late = false;
  // Dauert die Antwort länger als 20 s: Worker wartet im Hintergrund weiter, speichert sie und schickt dann einen Push
  if (opts.ctx) opts.ctx.waitUntil(p.then((r) => (late && r?.reply ? sendPush(env, { title: 'Dein Coach', body: r.reply.slice(0, 140), url: './#heute' }) : null)).catch(() => {}));
  return Promise.race([p, new Promise((r) => setTimeout(() => { late = true; r(null); }, 20000))]);
};

const enc = new TextEncoder();
const now = () => new Date().toISOString();

// ---------- Hilfen ----------
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlDecode = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
async function sha256Hex(text) {
  const h = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function hmac(secret, data) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function makeToken(env, scope = 'app', days = 365) {
  const payload = b64url(enc.encode(JSON.stringify({ s: scope, exp: Date.now() + days * 86400000 })));
  return `${payload}.${await hmac(env.SESSION_SECRET, payload)}`;
}
async function verifyToken(env, token) {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!safeEqual(sig, await hmac(env.SESSION_SECRET, payload))) return null;
  try {
    const data = JSON.parse(new TextDecoder().decode(b64urlDecode(payload)));
    return data.exp > Date.now() ? data : null;
  } catch { return null; }
}

function cors(env, req) {
  const origin = req.headers.get('Origin') || '';
  const ok = origin === env.ALLOWED_ORIGIN || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : env.ALLOWED_ORIGIN,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Expose-Headers': 'X-Token',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers } });
/** JSON-Objekt aus der Anfrage; alles andere (auch null) wird zu {}. */
const jsonBody = (req) => req.json().then((b) => (b && typeof b === 'object' ? b : {})).catch(() => ({}));
const isDate = (s) => isDateStr(s) && Math.abs(diffDays(s, berlinDate())) <= 500; // echtes Datum, nicht Jahre entfernt
const int = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Math.round(Number(v)));
const str = (v, max = 2000) => (v == null || v === '' ? null : String(v).slice(0, max));

// ---------- Daten laden ----------
async function loadData(env, until, since = null) {
  const from = [addDays(until, -60), addDays(berlinDate(), -60), since || until].sort()[0]; // auch für spätere Monate die letzten echten Läufe kennen
  const [checks, runs, feedback, manual, coachPlan, athleteNotes, spotChecks, wellness, shifts] = await Promise.all([
    env.DB.prepare('SELECT * FROM checks WHERE date >= ? ORDER BY date').bind(from).all(),
    env.DB.prepare('SELECT * FROM runs WHERE date >= ? ORDER BY date, id').bind(from).all(),
    env.DB.prepare('SELECT * FROM feedback WHERE date >= ? ORDER BY date, id').bind(from).all(),
    env.DB.prepare('SELECT * FROM overrides WHERE date >= ? ORDER BY id').bind(from).all(),
    env.DB.prepare('SELECT * FROM coach_plan WHERE date >= ? ORDER BY date').bind(from).all(),
    env.DB.prepare('SELECT * FROM athlete_notes WHERE date >= ? ORDER BY id').bind(from).all(),
    env.DB.prepare('SELECT * FROM spot_checks WHERE date >= ? ORDER BY date, id').bind(from).all(),
    env.DB.prepare('SELECT * FROM wellness WHERE date >= ? ORDER BY date').bind(from).all(),
    loadShifts(env),
  ]);
  // Der letzte 5-km-Test bestimmt die Tempo-Werte, auch wenn er länger als 60 Tage her ist
  const names = Object.keys(PLAN.workouts).filter((n) => PLAN.workouts[n].test === '5k');
  const oldTest = await env.DB.prepare(`SELECT * FROM runs WHERE date < ? AND test_value IS NOT NULL AND workout IN (${names.map(() => '?').join(',')}) ORDER BY date DESC, id DESC LIMIT 1`).bind(from, ...names).first();
  if (oldTest) runs.results.unshift(oldTest);
  return { checks: checks.results, runs: runs.results, feedback: feedback.results, manual: manual.results, coachPlan: coachPlan.results, athleteNotes: athleteNotes.results, spotChecks: spotChecks.results, wellness: wellness.results, shifts, today: berlinDate() };
}
/** Plan-Verschiebungen (Tabelle plan_shifts). Fehlt die Tabelle noch (Migration nicht gelaufen), gilt: keine Verschiebung. */
async function loadShifts(env) {
  try { return (await env.DB.prepare('SELECT from_date, days, reason FROM plan_shifts ORDER BY id').all()).results; } catch { return []; }
}
async function getSettings(env) {
  const { results } = await env.DB.prepare('SELECT key, value FROM settings').all();
  const s = Object.fromEntries(results.map((r) => [r.key, r.value]));
  return {
    push: s.push !== '0',
    morningWeek: s.morningWeek || '06:45',
    morningWeekend: s.morningWeekend || '08:30',
    fpFree: s.fpFree ? Number(s.fpFree) : null,
    fpLinks: s.fpLinks ? JSON.parse(s.fpLinks) : {},
    onboarded: s.onboarded === '1',
    notify: (() => { try { return cleanNotify(JSON.parse(s.notify || '{}')); } catch { return cleanNotify(); } })(),
    exTexts: (() => { try { return s.exTexts ? JSON.parse(s.exTexts) : {}; } catch { return {}; } })(),
  };
}
/** Chat: Nachrichten von Janis und vom Coach, nach Zeit sortiert (älteste zuerst). */
async function loadChat(env, { before = null, limit = 60 } = {}) {
  const b = before || '9999';
  const [a, c] = await Promise.all([
    env.DB.prepare('SELECT id, date, text, created_at FROM athlete_notes WHERE created_at < ? ORDER BY created_at DESC LIMIT ?').bind(b, limit).all(),
    env.DB.prepare('SELECT id, date, text, created_at FROM coach_notes WHERE created_at < ? ORDER BY created_at DESC LIMIT ?').bind(b, limit).all(),
  ]);
  const all = [...a.results.map((n) => ({ ...n, me: true })), ...c.results.map((n) => ({ ...n, me: false }))]
    .sort((x, y) => y.created_at.localeCompare(x.created_at));
  const page = all.slice(0, limit).reverse();
  return { messages: page, more: all.length > limit || a.results.length === limit || c.results.length === limit };
}
async function dayFor(env, date, data, settings, opts = {}) {
  const a = adjust(date, data);
  const day = applyExTexts(getDay(date, { overrides: a.overrides, fpFree: settings.fpFree ?? undefined, mini: opts.mini, shifts: data.shifts }), settings.exTexts);
  return { day, ampel: a.ampel, messages: a.messages, paused: !!a.overrides.pause, sick: !!a.overrides.sick, limits: a.overrides.watch || {} };
}

// ---------- Monat, Streak, Coach-Kurzfassung ----------
const sickFromChecks = (checks, from, to) => (checks || []).filter((c) => c.sick && c.date >= from && c.date <= to).map((c) => c.date);
const noPause = (ov) => { const o = { ...ov }; delete o.pause; return o; };
/** Geplanter Tag (mit Plan-Verschiebung und einzeln verschobenen Tagen, ohne Absagen/Ampel). */
const planDayOf = (date, manual, shifts) => getDay(date, { overrides: noPause(manualOverrides(manual, date)), shifts });
/** Erledigt? Zählt nach dem geplanten ODER dem angepassten Training. Überall gleich: Kalender, Serie, Woche, Bericht. */
const anyDone = (plan, eff, rows, runs) => (plan.type === 'run' || plan.type === 'strength' || plan.type === 'fp')
  && (dayDone(plan, normDone(plan, rows), runs) || (!!eff && eff.type === plan.type && dayDone(eff, normDone(eff, rows), runs)));
const groupBy = (rows, key) => { const m = {}; for (const r of rows) (m[r[key]] ||= []).push(r); return m; };

async function buildMonth(env, m, today) {
  const { first, last } = monthRange(m);
  const settings = await getSettings(env);
  const data = await loadData(env, addDays(last, 1));
  const { results: doneRows } = await env.DB.prepare('SELECT date, item_id, value, done_at FROM done WHERE date >= ? AND date <= ?').bind(first, last).all();
  const doneBy = groupBy(doneRows, 'date');
  const sick = sickDays(data.manual, data.athleteNotes, first, last);
  for (const d of sickFromChecks(data.checks, first, last)) sick.add(d);
  const days = [];
  for (let d = first; d <= last; d = addDays(d, 1)) {
    const plan = planDayOf(d, data.manual, data.shifts);
    const { day: eff, paused } = await dayFor(env, d, data, settings);
    const runs = data.runs.filter((r) => r.date === d);
    days.push(monthDay({ date: d, today, plan, eff, runs, done: anyDone(plan, eff, doneBy[d] || [], runs), sick: sick.has(d), paused }));
  }
  return { month: m, days, progress: monthProgress(days, today) };
}
/** Von Janis gelöschte Läufe (nicht wieder importieren). */
async function deletedRuns(env) {
  try { return JSON.parse((await env.DB.prepare("SELECT value FROM settings WHERE key = 'deletedRuns'").first())?.value || '[]'); } catch { return []; }
}
/** Plan-Änderung prüfen und speichern. Genutzt von /coach/plan-change, /coach/plan (run) und /coach/override (workout). */
async function changePlan(env, b, date) {
  const since = addDays(date, -30);
  const [man, notes, shifts] = await Promise.all([
    env.DB.prepare('SELECT * FROM overrides WHERE date >= ? ORDER BY id').bind(since).all(),
    env.DB.prepare('SELECT date, text, created_at FROM athlete_notes WHERE date >= ?').bind(since).all(),
    loadShifts(env),
  ]);
  const res = planChange(b, { today: date, shifts, manual: man.results, notes: notes.results });
  if (!res.ok || !res.ops.length) return res;
  const at = now();
  const act = String(b?.action || '');
  // Hinweise und Stufen des Coachs gehören zum Lauf: mit verschieben oder mit zurücknehmen
  const { results: tips } = act === 'shift' ? await env.DB.prepare("SELECT date, kind, data, created_at FROM coach_plan WHERE date >= ? AND kind IN ('run', 'strength')").bind(b.from).all() : { results: [] };
  try {
    const extra = act === 'undo' ? [env.DB.prepare("DELETE FROM coach_plan WHERE date = ? AND kind = 'run'").bind(b.date)]
      : [...tips.map((t) => env.DB.prepare('DELETE FROM coach_plan WHERE date = ? AND kind = ?').bind(t.date, t.kind)), ...tips.map((t) => env.DB.prepare('INSERT OR REPLACE INTO coach_plan (date, kind, data, created_at) VALUES (?, ?, ?, ?)').bind(addDays(t.date, b.days), t.kind, t.data, t.created_at))];
    await env.DB.batch([...extra, ...res.ops.map((o) => {
      if (o.table === 'plan_shifts') return env.DB.prepare('INSERT INTO plan_shifts (from_date, days, reason, created_at) VALUES (?, ?, ?, ?)').bind(o.from_date, o.days, o.reason, at);
      if (o.table === 'move_override') return env.DB.prepare('UPDATE overrides SET date = ? WHERE id = ?').bind(o.date, o.id);
      if (o.table === 'delete_override') return env.DB.prepare('DELETE FROM overrides WHERE id = ?').bind(o.id);
      return env.DB.prepare('INSERT INTO overrides (date, field, value, reason, created_at) VALUES (?, ?, ?, ?, ?)').bind(o.date, o.field, o.value, o.reason, at);
    })]);
  } catch (e) {
    const msg = /plan_shifts/i.test(String(e?.message || e)) ? 'Plan-Verschiebung noch nicht eingerichtet (Migration 0005 fehlt)' : 'Plan-Änderung konnte nicht gespeichert werden';
    return { ok: false, applied: [], refused: [msg] };
  }
  return res;
}
async function buildStreak(env, today) {
  const start = PLAN.week0Start; // immer ab Plan-Start, sonst bleibt die Serie irgendwann stehen
  const data = await loadData(env, addDays(today, 1), addDays(start, -60));
  const settings = await getSettings(env);
  const [shifts, man, notes, chk, dn, rn] = await Promise.all([
    loadShifts(env),
    env.DB.prepare('SELECT * FROM overrides WHERE date >= ? ORDER BY id').bind(start).all(),
    env.DB.prepare('SELECT date, text, created_at FROM athlete_notes WHERE date >= ?').bind(start).all(),
    env.DB.prepare('SELECT date, sick FROM checks WHERE date >= ? AND sick = 1').bind(start).all(),
    env.DB.prepare('SELECT date, item_id, value, done_at FROM done WHERE date >= ? AND date <= ?').bind(start, today).all(),
    env.DB.prepare('SELECT date FROM runs WHERE date >= ? AND date <= ?').bind(start, today).all(),
  ]);
  const sick = sickDays(man.results, notes.results, start, today);
  for (const d of sickFromChecks(chk.results, start, today)) sick.add(d);
  const doneBy = groupBy(dn.results, 'date');
  const runsBy = groupBy(rn.results, 'date');
  const manBy = groupBy(man.results, 'date');
  const days = [];
  for (let d = start; d <= today; d = addDays(d, 1)) {
    // Den ganzen Tag nur bauen, wenn es etwas abzugleichen gibt
    const day = manBy[d] || doneBy[d] || runsBy[d] ? planDayOf(d, manBy[d] || [], shifts) : baseDay(d, shifts);
    if (day.type !== 'run' && day.type !== 'strength') { days.push({ date: d, type: day.type, done: false, sick: sick.has(d) }); continue; }
    let ok = (doneBy[d] || runsBy[d]) ? anyDone(day, null, doneBy[d] || [], runsBy[d] || []) : false;
    // getauschte oder angepasste Übungen zählen wie im Kalender
    if (!ok && doneBy[d] && day.type === 'strength') ok = anyDone(day, (await dayFor(env, d, data, settings)).day, doneBy[d], []);
    // Pause auf Anweisung (Schmerz, Pausen-Wunsch) bricht den Streak nicht
    days.push({ date: d, type: day.type, done: ok, sick: sick.has(d), paused: !ok && !sick.has(d) && !!adjust(d, data).overrides.pause });
  }
  return computeStreak(days, today);
}
/** Kennung des Trainings an einem Tag: ändert sie sich, stimmt eine schon geschriebene Kurzfassung nicht mehr. */
const sigOf = async (env, d) => daySig((await dayFor(env, d, await loadData(env, addDays(d, 1)), await getSettings(env))).day);
async function buildBrief(env, today) {
  const stored = await env.DB.prepare("SELECT data FROM coach_plan WHERE date = ? AND kind = 'brief'").bind(today).first();
  let old = null;
  if (stored) { try { const b = JSON.parse(stored.data); if (b.sig && b.sig !== await sigOf(env, today)) old = b; else return { date: today, gestern: b.gestern, geaendert: b.geaendert, heute: b.heute, achten: b.achten, source: 'coach' }; } catch { /* kaputt: Fallback */ } }
  const settings = await getSettings(env);
  const data = await loadData(env, addDays(today, 1));
  const yDate = addDays(today, -1);
  const y = (await dayFor(env, yDate, data, settings)).day;
  const { results: yDone } = await env.DB.prepare('SELECT item_id, value, done_at FROM done WHERE date = ?').bind(yDate).all();
  const t = await dayFor(env, today, data, settings);
  const yRuns = data.runs.filter((r) => r.date === yDate);
  const recent = data.manual.filter((o) => o.date >= addDays(today, -3) && o.date <= addDays(today, 7) && o.reason).map((o) => o.reason).reverse();
  const focus = [];
  for (const c of data.coachPlan) {
    if (c.kind !== 'focus' || c.date > today || diffDays(today, c.date) > 7) continue;
    let d; try { d = JSON.parse(c.data); } catch { continue; }
    for (const a of d.areas || []) if (AREAS[a.area] && !focus.includes(AREAS[a.area].label)) focus.push(AREAS[a.area].label);
  }
  const b = autoBrief({ today, yesterday: { day: y, done: dayDone(y, normDone(y, yDone), yRuns), runs: yRuns }, todayDay: t.day, recentReasons: [...t.day.reasons, ...recent], focus: focus.slice(0, 2) });
  // Training nach der Kurzfassung geändert (krank, verschoben): nur „Gestern“ vom Coach behalten
  return { ...b, ...(old ? { gestern: old.gestern } : {}), source: 'auto' };
}

// ---------- Kapseln ----------
async function loadProducts(env) {
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'kapseln'").first();
  try { return cleanProducts(JSON.parse(row?.value || '[]')); } catch { return []; }
}
const isSport = (x) => !x.sick && !x.paused && (x.day.type === 'run' || x.day.type === 'strength');
async function buildKapseln(env) {
  const today = berlinDate();
  const week = boxWeek(today);
  const [products, settings, data] = await Promise.all([loadProducts(env), getSettings(env), loadData(env, addDays(today, 14))]);
  const sport = {};
  for (let i = -6; i < 14; i++) { const d = addDays(today, i); sport[d] = isSport(await dayFor(env, d, data, settings)); }
  const sportOf = (d) => !!sport[d];
  const [taken, box] = await Promise.all([
    env.DB.prepare('SELECT date, product, amount FROM caps_taken WHERE date >= ?').bind(addDays(today, -7)).all().then((r) => r.results),
    env.DB.prepare('SELECT content, filled_at FROM caps_box WHERE week = ?').bind(week).first(),
  ]);
  const days = boxContent(week, products, sportOf);
  let snap = null; try { snap = box ? JSON.parse(box.content) : null; } catch { /* neu füllen */ }
  return {
    today, week, sunday: weekday(today) === 0, sportOf, takenRows: taken, raw: products,
    items: capsFor(today, products, sportOf(today)).map((c) => ({ ...c, taken: taken.some((t) => t.date === today && t.product === c.id) })),
    days, pack: packList(days, today), filledAt: snap ? box.filled_at : null, changed: boxChanged(days, snap, today), warnings: warningsFor(products),
    products: products.map((p) => ({ ...p, lock: lockReason(p), daysLeft: stockDays(p, today, sportOf) })),
  };
}
const saveProducts = (env, list) => env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('kapseln', ?)").bind(JSON.stringify(list)).run();
const publicKapseln = ({ sportOf, takenRows, raw, ...k }) => k;

// ---------- Uhr ----------
/** Heute bis +7 Tage, wirksam (gleiche Quelle wie die App). */
async function watchDays(env, n = 8) {
  const today = berlinDate();
  const [settings, data] = [await getSettings(env), await loadData(env, addDays(today, n))];
  const list = [];
  for (let i = 0; i < n; i++) list.push(await dayFor(env, addDays(today, i), data, settings));
  return list;
}
const buildWatchPlan = async (env) => watchPlan(await watchDays(env), watchName);
/** Für die App: Ist der Lauf von `date` auf der Uhr? null = kein Lauf oder zu weit weg. */
async function watchStatus(env, date) {
  try {
    const plan = await buildWatchPlan(env);
    const run = plan.runs.find((r) => r.d === date);
    if (!run) return null;
    const [row, any] = await Promise.all([env.DB.prepare('SELECT hash, ok, at, err FROM watch_items WHERE date = ?').bind(date).first(), env.DB.prepare('SELECT MAX(at) AS at FROM watch_items').first()]);
    return { name: run.n, setup: !!any?.at, onWatch: !!row && row.hash === run.h && row.ok === 1, loaded: !!row && row.hash === run.h && row.ok === 2, at: row?.at || null, err: row && row.ok === 0 ? row.err : null };
  } catch (e) { console.log('watchStatus', e.message); return null; }
}

// ---------- Nachrichten ----------
/** Trainings-Kennung merken, damit eigene Änderungen von Janis keine „Plan geändert“-Nachricht auslösen. */
async function rememberDay(env) {
  try {
    const date = berlinDate();
    const { day } = await dayFor(env, date, await loadData(env, addDays(date, 1)), await getSettings(env));
    await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('daySig', ?)").bind(JSON.stringify({ date, sig: daySig(day) })).run();
  } catch (e) { console.log('rememberDay', e.message); }
}

async function cron(env) {
  const date = berlinDate();
  // Protokoll klein halten
  await env.DB.batch([
    env.DB.prepare('DELETE FROM push_attempts WHERE at < ?').bind(addDays(date, -30)),
    env.DB.prepare('DELETE FROM push_log WHERE key < ?').bind(addDays(date, -60)),
  ]).catch((e) => console.log('aufräumen', e.message));
  const settings = await getSettings(env);
  if (!settings.push) return;
  const { hour, minute } = berlinTime();
  const t = hour * 60 + minute;
  const tomorrow = addDays(date, 1);
  const data = await loadData(env, tomorrow);
  const { day } = await dayFor(env, date, data, settings);
  const k = await buildKapseln(env).catch((e) => { console.log('kapseln', e.message); return null; });
  const open = (slot) => (k ? k.items.filter((c) => c.slot === slot && !c.taken) : []);
  const count = (slot) => (k ? k.items.filter((c) => c.slot === slot).length : 0);
  const plan = daySchedule({ date, settings, day, stretch: !!day.stretch, caps: { am: count('am'), pm: count('pm'), any: !!k?.products.some((p) => p.on) } });
  const [doneRows, log] = await Promise.all([
    env.DB.prepare('SELECT item_id FROM done WHERE date = ?').bind(date).all().then((r) => r.results.map((x) => x.item_id)),
    env.DB.prepare("SELECT key FROM push_log WHERE key LIKE ? AND sent_at NOT LIKE 'offen %'").bind(`${date}:%`).all().then((r) => new Set(r.results.map((x) => x.key))),
  ]);
  const training = doneRows.filter((id) => !id.startsWith('dehnen:'));
  const facts = {
    date, day, doneCount: training.length, ran: data.runs.some((r) => r.date === date), checked: data.checks.some((c) => c.date === date),
    capsAM: open('am'), capsPM: open('pm'), boxFilled: !!k?.filledAt && !k.changed.length,
    stretch: day.stretch ? { minutes: day.stretch.minutes, done: day.stretch.items.every((i) => doneRows.includes(i.id)) } : null,
    tomorrow: (await dayFor(env, tomorrow, data, settings)).day,
  };
  for (const slot of plan) {
    if (t < slot.at || t >= slot.at + WINDOW_MIN) continue;
    const parts = slot.kinds.filter((x) => !log.has(`${date}:${x}`)).map((x) => ({ kind: x, msg: messageFor(x, facts) })).filter((x) => x.msg);
    if (!parts.length) continue;
    const r = await sendOnce(env, parts.map((x) => `${date}:${x.kind}`), parts[0].kind, mergeMessages(parts.map((x) => x.msg)));
    if (r.sent && parts.some((x) => x.kind === 'morning')) await rememberDay(env);
  }
  // Training hat sich nach der Morgen-Nachricht geändert (z. B. durch den Coach): einmal Bescheid sagen
  if (log.has(`${date}:morning`) && !training.length && !facts.ran && t < 21 * 60 && !settings.notify.off.includes('morning')) {
    let old = null; try { old = JSON.parse((await env.DB.prepare("SELECT value FROM settings WHERE key = 'daySig'").first())?.value || 'null'); } catch { /* egal */ }
    const sig = daySig(day);
    if (old?.date === date && old.sig !== sig) {
      const r = await sendOnce(env, [`${date}:change:${sig}`], 'change', { title: `Plan geändert: ${day.title}`, body: day.reasons[0] || 'Schau kurz in die App.', url: './#heute' });
      if (r.sent) await rememberDay(env);
    }
  }
}

// ---------- Strava ----------
async function stravaToken(env) {
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'strava'").first();
  if (!row) return null;
  let tok = JSON.parse(row.value);
  if (tok.expires_at * 1000 < Date.now() + 60000) {
    const res = await fetch('https://www.strava.com/oauth/token', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: env.STRAVA_CLIENT_ID, client_secret: env.STRAVA_CLIENT_SECRET, grant_type: 'refresh_token', refresh_token: tok.refresh_token }),
    });
    if (!res.ok) return null;
    const t = await res.json();
    tok = { ...tok, access_token: t.access_token, refresh_token: t.refresh_token, expires_at: t.expires_at };
    await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('strava', ?)").bind(JSON.stringify(tok)).run();
  }
  return tok.access_token;
}
async function importStravaActivity(env, id) {
  const token = await stravaToken(env);
  if (!token) return 'no-token';
  const res = await fetch(`https://www.strava.com/api/v3/activities/${id}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) return `strava ${res.status}`;
  const a = await res.json();
  if (!['Run', 'TrailRun', 'VirtualRun'].includes(a.sport_type || a.type)) return 'not-run';
  const date = berlinDate(new Date(a.start_date));
  const planned = getDay(date, { shifts: await loadShifts(env) });
  const workout = planned.type === 'run' ? planned.workout : 'Locker (frei)';
  const existing = await env.DB.prepare("SELECT id FROM runs WHERE date = ? AND (strava_id IS NULL) AND source = 'app' ORDER BY id DESC").bind(date).first();
  const vals = [a.moving_time ?? a.elapsed_time ?? null, Math.round(a.distance || 0) || null, int(a.average_heartrate), int(a.max_heartrate), a.average_cadence ? Math.round(a.average_cadence * 2) : null];
  if (existing) {
    // Eintrag aus der App (Gefühl, Schmerz) mit Strava-Werten ergänzen
    await env.DB.prepare('UPDATE runs SET duration_s = COALESCE(duration_s, ?), distance_m = COALESCE(distance_m, ?), hr_avg = COALESCE(hr_avg, ?), hr_max = COALESCE(hr_max, ?), cadence = COALESCE(cadence, ?), strava_id = ? WHERE id = ?')
      .bind(...vals, String(id), existing.id).run();
  } else {
    await env.DB.prepare("INSERT OR IGNORE INTO runs (date, workout, duration_s, distance_m, hr_avg, hr_max, cadence, source, strava_id, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'strava', ?, ?, ?)")
      .bind(date, workout, ...vals, String(id), str(a.name, 200), now()).run();
  }
  return 'ok';
}

// ---------- Router ----------
async function handle(req, env, ctx) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const ch = cors(env, req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: ch });
  const reply = (d, s = 200) => json(d, s, ch);

  if (path === '/' || path === '/health') return reply({ ok: true, name: 'laufcoach-api' });

  // Strava-Webhook (öffentlich, von Strava aufgerufen)
  if (path === '/strava/webhook') {
    if (req.method === 'GET') {
      if (url.searchParams.get('hub.verify_token') !== env.STRAVA_VERIFY_TOKEN) return new Response('no', { status: 403 });
      return json({ 'hub.challenge': url.searchParams.get('hub.challenge') });
    }
    const ev = await req.json().catch(() => null);
    if (ev && ev.object_type === 'activity' && (ev.aspect_type === 'create' || ev.aspect_type === 'update')) ctx.waitUntil(importStravaActivity(env, ev.object_id));
    return new Response('ok');
  }
  if (path === '/strava/callback') {
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state') || '';
    if ((await verifyToken(env, state))?.s !== 'strava') return new Response('Nicht angemeldet. Bitte aus der App heraus verbinden.', { status: 401 });
    const res = await fetch('https://www.strava.com/oauth/token', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: env.STRAVA_CLIENT_ID, client_secret: env.STRAVA_CLIENT_SECRET, code, grant_type: 'authorization_code' }),
    });
    if (!res.ok) return new Response('Strava-Verbindung fehlgeschlagen.', { status: 400 });
    const t = await res.json();
    await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('strava', ?)").bind(JSON.stringify({ access_token: t.access_token, refresh_token: t.refresh_token, expires_at: t.expires_at, athlete: t.athlete?.id })).run();
    return Response.redirect(`${env.ALLOWED_ORIGIN}/laufcoach/#einstellungen`, 302);
  }

  // Login
  if (path === '/wellness/in') {
    // Schlaf vom iPhone-Kurzbefehl (Apple Health). Eigener Schlüssel, kann nur Schlafdaten schreiben.
    const k = url.searchParams.get('k') || '';
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'wellnessKey'").first();
    if (!row || !safeEqual(k, row.value)) return new Response('Link ungültig – bitte in der App neu kopieren.', { status: 401 });
    const raw = req.method === 'POST' ? await req.text() : '';
    let b = {};
    try { b = raw ? JSON.parse(raw) : {}; } catch { b = { sleep: raw }; }
    for (const [key, v] of url.searchParams) if (key !== 'k' && b[key] == null) b[key] = v;
    const num = (v) => { if (v == null || v === '') return null; const n = parseFloat(String(v).replace(',', '.').replace(/[^0-9.]/g, '')); return Number.isFinite(n) ? n : null; };
    // Schlaf: Sekunden (> 1000), Stunden (< 24) oder Minuten
    let s = num(b.sleep_min ?? b.sleep ?? b.schlaf);
    if (s != null) s = s > 1000 ? Math.round(s / 60) : s < 24 ? Math.round(s * 60) : Math.round(s);
    if (s != null && (s < 60 || s > 960)) s = null;
    const rhr = num(b.rhr ?? b.ruhepuls); const hrv = num(b.hrv);
    const day = isDate(b.date) ? b.date : berlinDate();
    if (s == null && !rhr && !hrv) return new Response('Keine Werte gefunden. Kommt der Schlaf in Apple Health an?', { status: 400 });
    await env.DB.prepare('INSERT INTO wellness (date, sleep_min, rhr, hrv, source, created_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(date) DO UPDATE SET sleep_min = COALESCE(excluded.sleep_min, sleep_min), rhr = COALESCE(excluded.rhr, rhr), hrv = COALESCE(excluded.hrv, hrv), source = excluded.source')
      .bind(day, s, rhr ? Math.round(rhr) : null, hrv ? Math.round(hrv) : null, 'iphone', now()).run();
    return new Response(`Laufcoach: ${s != null ? `Schlaf ${Math.floor(s / 60)} h ${s % 60} min gespeichert` : 'gespeichert'}${rhr ? `, Ruhepuls ${Math.round(rhr)}` : ''} ✓`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  if (path === '/auth' && req.method === 'POST') {
    const ip = req.headers.get('CF-Connecting-IP') || 'x';
    const since = Date.now() - 15 * 60000;
    await env.DB.prepare('DELETE FROM login_attempts WHERE ts < ?').bind(Date.now() - 86400000).run();
    const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND ts > ?').bind(ip, since).first();
    if (n >= 5) return reply({ error: 'Zu viele Versuche. Warte 15 Minuten.' }, 429);
    const body = await jsonBody(req);
    const code = String(body.code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); // Striche, Leerzeichen und Kleinbuchstaben sind egal
    const [salt, hash] = String(env.ACCESS_CODE_HASH || ':').split(':');
    if (code && hash && safeEqual(await sha256Hex(salt + code), hash)) {
      return reply({ token: await makeToken(env) });
    }
    await env.DB.prepare('INSERT INTO login_attempts (ip, ts) VALUES (?, ?)').bind(ip, Date.now()).run();
    return reply({ error: n >= 4 ? 'Falscher Code. Warte 15 Minuten.' : `Falscher Code. Noch ${4 - n} ${n === 3 ? 'Versuch' : 'Versuche'}.` }, 401);
  }

  // Uhr (eigener Schlüssel WATCH_TOKEN: nur diese drei Pfade, sonst nichts)
  if (path.startsWith('/watch/')) {
    const auth = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
    if (!env.WATCH_TOKEN || !safeEqual(auth, env.WATCH_TOKEN)) return reply({ error: 'unauthorized' }, 401);
    if (path === '/watch/plan' && req.method === 'GET') return reply(await buildWatchPlan(env));
    const m = path.match(/^\/watch\/workout\/(\d{4}-\d{2}-\d{2})\.fit$/);
    if (m && req.method === 'GET') {
      const hit = (await watchDays(env)).find((x) => x.day.date === m[1]);
      const workout = hit && runOf(hit.day);
      const st = workout && effectiveStructure(workout, hit.limits);
      if (!st) return reply({ error: 'An diesem Tag ist kein Lauf.' }, 404);
      return new Response(workoutFit(watchName(m[1], workout), st, { serial: serialOf(m[1], st), created: new Date(`${m[1]}T00:00:00Z`) }), { headers: { 'Content-Type': 'application/vnd.ant.fit', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="${m[1]}.fit"` } });
    }
    if (path === '/watch/ack' && req.method === 'POST') {
      const b = await req.json().catch(() => null);
      const plan = await buildWatchPlan(env);
      if (!b || b.v !== plan.v) return reply({ ok: false, v: plan.v }); // Plan hat sich inzwischen geändert: Uhr holt neu
      const list = (x) => (Array.isArray(x) ? x.slice(0, 8) : []);
      const rows = [...list(b.ok).map((d) => [d, 1]), ...list(b.fail).map((d) => [d, 0])].map(([d, ok]) => [plan.runs.find((r) => r.d === d), ok]).filter(([r]) => r);
      if (rows.length) await env.DB.batch(rows.map(([r, ok]) => env.DB.prepare('INSERT OR REPLACE INTO watch_items (date, hash, ok, at, err) VALUES (?, ?, ?, ?, ?)').bind(r.d, r.h, ok, now(), ok ? null : str(b.err, 100))));
      // Im Hintergrund empfangen, aber von der Uhr noch nicht nachgeprüft: ok = 2 (nie ein bestätigtes überschreiben)
      if (b.src === 'bg') {
        const got = plan.runs.filter((r) => String(b.err || '').slice(0, 200).includes(r.d));
        if (got.length) await env.DB.batch(got.map((r) => env.DB.prepare('INSERT INTO watch_items (date, hash, ok, at, err) VALUES (?, ?, 2, ?, NULL) ON CONFLICT(date) DO UPDATE SET hash = excluded.hash, ok = 2, at = excluded.at, err = NULL WHERE watch_items.hash != excluded.hash OR watch_items.ok != 1').bind(r.d, r.h, now())));
      }
      return reply({ ok: true });
    }
    return reply({ error: 'not found' }, 404);
  }

  // Coach-Schnittstelle für Claude (eigener Token, nur lesen + Notiz schreiben)
  if (path.startsWith('/coach/')) {
    const auth = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
    if (path === '/coach/brief' && req.method === 'GET') {
      // Die App liest die 4 Zeilen mit dem App-Token (der Coach darf es auch mit seinem Token)
      const sess = await verifyToken(env, auth);
      const appOk = !!sess && (!sess.s || sess.s === 'app');
      const coachOk = !!env.COACH_TOKEN && safeEqual(auth, env.COACH_TOKEN);
      if (!appOk && !coachOk) return reply({ error: 'unauthorized' }, 401);
      return reply(await buildBrief(env, berlinDate()));
    }
    if (!env.COACH_TOKEN || !safeEqual(auth, env.COACH_TOKEN)) return reply({ error: 'unauthorized' }, 401);
    const date = berlinDate();
    if (path === '/coach/summary') {
      const weeks = Math.min(12, int(url.searchParams.get('weeks')) || 2);
      const from = addDays(date, -7 * weeks);
      const data = await loadData(env, date);
      const settings = await getSettings(env);
      const { results: done } = await env.DB.prepare('SELECT * FROM done WHERE date >= ? ORDER BY date').bind(from).all();
      const { results: notes } = await env.DB.prepare('SELECT * FROM coach_notes WHERE date >= ? ORDER BY id').bind(from).all();
      const today = await dayFor(env, date, data, settings);
      const yest = await dayFor(env, addDays(date, -1), data, settings);
      const exList = (d, doneRows) => { let n = 0; return d.items.filter((it) => it.kind === 'exercise').map((it) => ({ nr: ++n, id: it.exId, name: it.name, extra: !!it.extra, saetze: (it.setList || []).length || it.sets, abgehakt: doneRows.find((x) => x.item_id === it.id)?.value || 0 })); };
      const doneOf = (d) => done.filter((x) => x.date === d);
      const chat7 = (await loadChat(env, { limit: 200 })).messages.filter((m) => m.created_at >= addDays(date, -7)).map((m) => ({ zeit: m.created_at, von: m.me ? 'Janis' : 'Coach', fuerTag: m.date, text: m.text }));
      const next = [];
      for (let i = 1; i <= 7; i++) { const d = addDays(date, i); const x = await dayFor(env, d, data, settings); next.push({ date: d, type: x.day.type, title: x.day.title, workout: x.day.workout, reasons: x.day.reasons }); }
      // Nur lesen: Uhr, Dehnen (7 Tage), Kapseln
      const kap = await buildKapseln(env).catch(() => null);
      const uhr = runOf(today.day) ? await watchStatus(env, date).catch(() => null) : null;
      const nurLesen = {
        uhr: uhr && { lauf: uhr.name, eingerichtet: uhr.setup, aufDerUhr: uhr.onWatch, geladenUnbestaetigt: uhr.loaded },
        dehnen: { heute: today.day.stretch ? today.day.stretch.minutes : null, gemachtAm: [...new Set(done.filter((x) => String(x.item_id).startsWith('dehnen:')).map((x) => x.date))] },
        kapseln: kap && { heute: kap.items.map((c) => ({ name: c.name, menge: c.amount, genommen: c.taken })), hinweise: kap.warnings },
      };
      return reply({ today: date, nurLesen, now: new Date().toISOString(), coachHours: COACH_HOURS, nextCoach: nextCoachRound(),
        chat7, todayExercises: exList(today.day, doneOf(date)), yesterday: { date: addDays(date, -1), type: yest.day.type, title: yest.day.title, exercises: exList(yest.day, doneOf(addDays(date, -1))), runs: data.runs.filter((r) => r.date === addDays(date, -1)).map((r) => ({ workout: r.workout, km: r.distance_m ? r.distance_m / 1000 : null })) },
        exTexts: settings.exTexts, week: planWeek(date), ampel: today.ampel, todayPlan: { type: today.day.type, title: today.day.title, workout: today.day.workout, reasons: today.day.reasons }, messages: today.messages, next7: next,
        followups: followupsFor(date, data).map(({ area, side, count, last, lastAnswer, lastCheckDate, closed, due }) => ({ area, side, count, last, lastAnswer, lastCheckDate, closed, due })),
        spotChecks: data.spotChecks.filter((c) => c.date >= from), wellness: data.wellness.filter((w) => w.date >= from),
        runs: data.runs.filter((r) => r.date >= from).map((r) => ({ ...r, auto: analyzeRun(r, data.runs) })), coachPlan: data.coachPlan.filter((c) => c.date >= addDays(date, -7)), athleteNotes: data.athleteNotes.filter((n) => n.date >= from),
        allowed: { focusAreas: Object.keys(PLAN.extraExercises), workouts: Object.keys(PLAN.workouts), exerciseIds: exerciseIds(), exSwap: Object.fromEntries(PLAN.newExercises.map((e) => [e.id, e.replaces])) }, checks: data.checks.filter((c) => c.date >= from), feedback: data.feedback.filter((f) => f.date >= from), overrides: data.manual.filter((m) => m.date >= from), done, notes });
    }
    if (path === '/coach/note' && req.method === 'POST') {
      const b = await jsonBody(req);
      const text = str(b.text, 1500);
      if (!text) return reply({ error: 'text fehlt' }, 400);
      await env.DB.prepare("INSERT INTO coach_notes (date, text, author, created_at) VALUES (?, ?, 'claude', ?)").bind(isDate(b.date) ? b.date : date, text, now()).run();
      if (b.push) await sendPush(env, { title: 'Nachricht von deinem Coach', body: text.slice(0, 120), url: './#heute' });
      return reply({ ok: true });
    }
    if (path === '/coach/runs' && req.method === 'POST') {
      // Läufe importieren (z. B. aus Garmin/Tredict durch die Claude-Routine)
      const b = await jsonBody(req);
      if (!Array.isArray(b?.runs)) return reply({ error: 'runs muss eine Liste sein' }, 400);
      let added = 0; let lastDate = null; const updated = [];
      const num = (v, min, max) => { const n = int(v); return n != null && n >= min && n <= max ? n : null; };
      const gone = await deletedRuns(env);
      const impData = await loadData(env, addDays(date, 1));
      const impSettings = await getSettings(env);
      for (const r of b.runs.slice(0, 50)) {
        if (!r || !isDateStr(r.date) || r.date > date || !r.ext_id) continue;
        const planned = (await dayFor(env, r.date, impData, impSettings)).day;
        const workout = r.workout && PLAN.workouts[r.workout] ? r.workout : planned.type === 'run' ? planned.workout : 'Locker (frei)';
        const ext = `ext:${String(r.ext_id).replace(/^ext:/, '').slice(0, 80)}`;
        if (gone.includes(ext)) continue; // von Janis gelöscht
        const vals = [num(r.duration_s, 60, 86400), num(r.distance_m, 100, 200000), num(r.hr_avg, 60, 230), num(r.hr_max, 60, 240), num(r.cadence, 60, 260), num(r.ascent_m, 0, 9000)];
        if (!vals[0] && !vals[1]) continue; // ohne Dauer und Strecke ist es kein Lauf
        // gleiche ID, oder derselbe Lauf unter anderer ID (Dauer und Strecke fast gleich)
        const known = await env.DB.prepare('SELECT id, hr_avg FROM runs WHERE strava_id IN (?, ?) OR (date = ? AND strava_id IS NOT NULL AND ABS(duration_s - ?) <= 30 AND ABS(distance_m - ?) <= 100)').bind(ext, ext.slice(4), r.date, vals[0], vals[1]).first();
        const rpe = r.rpe != null && Number.isFinite(Number(r.rpe)) ? Math.max(1, Math.min(10, Math.round(Number(r.rpe)))) : null;
        const enjoyment = r.enjoyment != null && Number.isFinite(Number(r.enjoyment)) ? Number(r.enjoyment) : null;
        if (known) {
          // Schon da: nur fehlende Werte nachtragen (z. B. Puls, der in Tredict erst später freigegeben wurde)
          const late = [...vals.slice(2), rpe, enjoyment];
          if (vals[2] && !known.hr_avg) { updated.push(known.id); await env.DB.prepare('UPDATE runs SET analysis = NULL WHERE id = ?').bind(known.id).run(); }
          if (late.some((v) => v != null)) await env.DB.prepare('UPDATE runs SET hr_avg = COALESCE(hr_avg, ?), hr_max = COALESCE(hr_max, ?), cadence = COALESCE(cadence, ?), ascent_m = COALESCE(ascent_m, ?), rpe = COALESCE(rpe, ?), enjoyment = COALESCE(enjoyment, ?) WHERE id = ?').bind(...late, known.id).run();
          continue;
        }
        const appRun = await env.DB.prepare("SELECT id FROM runs WHERE date = ? AND strava_id IS NULL AND source = 'app' ORDER BY id DESC").bind(r.date).first();
        if (appRun) {
          await env.DB.prepare('UPDATE runs SET duration_s = COALESCE(duration_s, ?), distance_m = COALESCE(distance_m, ?), hr_avg = COALESCE(hr_avg, ?), hr_max = COALESCE(hr_max, ?), cadence = COALESCE(cadence, ?), ascent_m = COALESCE(ascent_m, ?), rpe = COALESCE(rpe, ?), enjoyment = COALESCE(enjoyment, ?), strava_id = ? WHERE id = ?').bind(...vals, rpe, enjoyment, ext, appRun.id).run();
        } else {
          await env.DB.prepare("INSERT OR IGNORE INTO runs (date, workout, duration_s, distance_m, hr_avg, hr_max, cadence, ascent_m, rpe, enjoyment, source, strava_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'garmin', ?, ?)").bind(r.date, workout, ...vals, rpe, enjoyment, ext, now()).run();
        }
        added++;
        if (!lastDate || r.date > lastDate) lastDate = r.date;
      }
      if (lastDate && lastDate >= addDays(date, -1) && b.push) await sendPush(env, { title: 'Wie war dein Lauf? 🏃', body: 'Dein Lauf ist da. Kurz antippen, wie es sich angefühlt hat.', url: `./#heute/${lastDate || date}` });
      return reply({ ok: true, added, updated });
    }
    if (path === '/coach/wellness' && req.method === 'POST') {
      // Schlaf, HRV, Ruhepuls (Tredict-Vollzugang oder iPhone-Kurzbefehl)
      const b = await jsonBody(req);
      let n = 0;
      if (!Array.isArray(b.days)) return reply({ error: 'days muss eine Liste sein' }, 400);
      for (const w of b.days.slice(0, 60)) {
        if (!isDate(w?.date)) continue;
        await env.DB.prepare('INSERT INTO wellness (date, sleep_min, sleep_base, hrv, hrv_base, rhr, source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(date) DO UPDATE SET sleep_min = COALESCE(excluded.sleep_min, sleep_min), sleep_base = COALESCE(excluded.sleep_base, sleep_base), hrv = COALESCE(excluded.hrv, hrv), hrv_base = COALESCE(excluded.hrv_base, hrv_base), rhr = COALESCE(excluded.rhr, rhr), source = excluded.source')
          .bind(w.date, int(w.sleep_min), int(w.sleep_base), int(w.hrv), int(w.hrv_base), int(w.rhr), str(w.source || 'coach', 30), now()).run();
        n++;
      }
      return reply({ ok: true, saved: n });
    }
    if (path === '/coach/analysis' && req.method === 'POST') {
      const b = await jsonBody(req);
      const text = str(b.text, 1500);
      if (!text || !b.run_id) return reply({ error: 'run_id und text nötig' }, 400);
      await env.DB.prepare('UPDATE runs SET analysis = ? WHERE id = ?').bind(text, int(b.run_id)).run();
      return reply({ ok: true });
    }
    if (path === '/coach/plan' && req.method === 'POST') {
      // Personalisierte Anpassungen: kind = focus | run | strength
      const b = await jsonBody(req);
      if (!isDate(b.date) || !['focus', 'run', 'strength'].includes(b.kind) || !b.data || typeof b.data !== 'object') return reply({ error: 'date, kind (focus|run|strength), data nötig' }, 400);
      if (b.kind === 'run' && b.data.workout && !PLAN.workouts[b.data.workout]) return reply({ error: 'unbekanntes Workout', allowed: Object.keys(PLAN.workouts) }, 400);
      if (b.date < date || diffDays(b.date, date) > 60) return reply({ error: 'Nur ab heute, höchstens 60 Tage voraus.' }, 400);
      if (b.kind === 'run' && b.data.pause != null && typeof b.data.pause !== 'boolean') return reply({ error: 'pause muss true oder false sein' }, 400);
      if (JSON.stringify(b.data).length > 4000) return reply({ error: 'data ist zu lang (höchstens 4000 Zeichen)' }, 400);
      if (b.kind === 'run' && b.data.workout) {
        // gleiche Sicherheitsregeln wie plan-change; der geänderte Lauf wird der neueste Eintrag im Plan
        const res = await changePlan(env, { action: 'set_workout', date: b.date, workout: b.data.workout, reason: str(b.data.reason, 200) || undefined }, date);
        if (!res.ok && !/schon geplant|Pause\/krank/.test(res.refused.join(' '))) return reply({ ok: false, refused: res.refused }, res.invalid ? 400 : 200);
        if (!res.ok && /Pause\/krank/.test(res.refused.join(' ')) && !b.data.runNote) return reply({ ok: false, refused: res.refused });
        // Der Lauf steht nur in overrides (sonst bliebe er nach „undo“ oder einer Plan-Verschiebung hier stehen)
        delete b.data.workout;
        if (res.ok) delete b.data.reason;
        if (!b.data.runNote && !b.data.pause) {
          await env.DB.prepare("DELETE FROM coach_plan WHERE date = ? AND kind = 'run'").bind(b.date).run();
          return reply({ ok: true });
        }
      }
      await env.DB.prepare('INSERT OR REPLACE INTO coach_plan (date, kind, data, created_at) VALUES (?, ?, ?, ?)').bind(b.date, b.kind, JSON.stringify(b.data), now()).run();
      return reply({ ok: true });
    }
    if (path === '/coach/exercise' && req.method === 'POST') {
      // Bessere Erklärung für eine Übung dauerhaft in der App speichern (gilt ab sofort an allen Tagen)
      const b = await jsonBody(req);
      const exId = str(b.exId, 30);
      if (!knownExId(exId)) return reply({ error: 'unbekannte exId – siehe allowed.exerciseIds in /coach/summary' }, 400);
      const settingsEx = await getSettings(env);
      const ex = settingsEx.exTexts;
      // Variante: Name der Übung, wie sie heute in der App steht (A3 ist z. B. erst Wandsitz, später Ausfallschritt)
      if (!b.undo && !b.name) {
        // heute oder der nächste Tag, an dem die Übung dran ist
        const exData = await loadData(env, addDays(date, 1));
        for (let i = 0; i < 14 && !b.name; i++) b.name = (await dayFor(env, addDays(date, i), exData, { ...settingsEx, exTexts: {} })).day.items.find((it) => it.exId === exId)?.name || null;
      }
      const next = buildExText(ex[exId], b, now());
      if (next?.error) return reply({ error: next.error }, 400);
      if (next) ex[exId] = next; else delete ex[exId];
      await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('exTexts', ?)").bind(JSON.stringify(ex)).run();
      return reply({ ok: true, exId, saved: ex[exId] || null, undo: 'POST /coach/exercise {"exId", "undo": true} stellt die vorige Version wieder her' });
    }
    if (path === '/coach/brief' && req.method === 'POST') {
      // Die 4 Zeilen „Coach in 4 Zeilen“ (je höchstens 120 Zeichen)
      const v = validateBrief(await req.json().catch(() => null));
      if (v.error) return reply({ ok: false, error: v.error }, 400);
      const bDate = v.date || date;
      if (Math.abs(diffDays(bDate, date)) > 1) return reply({ ok: false, error: 'date: nur gestern, heute oder morgen' }, 400);
      await env.DB.prepare("INSERT OR REPLACE INTO coach_plan (date, kind, data, created_at) VALUES (?, 'brief', ?, ?)").bind(bDate, JSON.stringify({ ...v.brief, sig: await sigOf(env, bDate) }), now()).run();
      return reply({ ok: true, date: bDate });
    }
    if (path === '/coach/plan-change' && req.method === 'POST') {
      // Der Coach ändert den Plan wirklich – aber nur per Whitelist und mit Sicherheitsregeln (shared/planchange.js)
      const b = await req.json().catch(() => null);
      const res = await changePlan(env, b, date);
      return reply({ ok: res.ok, applied: res.applied, refused: res.refused }, res.invalid ? 400 : 200);
    }
    if (path === '/coach/override' && req.method === 'POST') {
      const b = await jsonBody(req);
      if (!isDate(b.date) || !['workout', 'runNote', 'pause'].includes(b.field)) return reply({ error: 'date/field ungültig' }, 400);
      if (b.field === 'workout' && !PLAN.workouts[b.value]) return reply({ error: 'unbekanntes Workout' }, 400);
      if (b.date < date) return reply({ error: 'Nur ab heute, nicht in der Vergangenheit.' }, 400);
      if (b.field === 'workout') {
        const res = await changePlan(env, { action: 'set_workout', date: b.date, workout: b.value, reason: str(b.reason, 200) || undefined }, date);
        return reply({ ok: res.ok, applied: res.applied, refused: res.refused }, res.invalid ? 400 : 200);
      }
      await env.DB.prepare('INSERT INTO overrides (date, field, value, reason, created_at) VALUES (?, ?, ?, ?, ?)').bind(b.date, b.field, str(b.value, 300), str(b.reason, 300) || 'Von Claude angepasst.', now()).run();
      return reply({ ok: true });
    }
    return reply({ error: 'not found' }, 404);
  }

  // Ab hier nur mit App-Token
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  const session = await verifyToken(env, token);
  if (!session || (session.s && session.s !== 'app')) return reply({ error: 'unauthorized' }, 401);
  // Wer die App benutzt, bleibt angemeldet: nach einem Monat gibt es still einen neuen Schlüssel
  if (session.exp - Date.now() < 335 * 86400000) ch['X-Token'] = await makeToken(env);

  const body = req.method === 'POST' ? await jsonBody(req) : {};
  const qDate = url.searchParams.get('date');
  if ((qDate && !isDate(qDate)) || (body.date && !isDate(body.date))) return reply({ error: 'Dieses Datum gibt es nicht.' }, 400);
  const date = qDate || body.date || berlinDate();
  if (req.method === 'POST' && ['/move', '/check', '/spotcheck', '/run', '/run/feel', '/note'].includes(path)) {
    const res = await appRoutes(req, env, ctx, { url, path, reply, body, date });
    ctx.waitUntil(rememberDay(env));
    return res;
  }
  return appRoutes(req, env, ctx, { url, path, reply, body, date });
}

/** Alle Pfade der App (nur nach geprüfter Anmeldung). */
async function appRoutes(req, env, ctx, { url, path, reply, body, date }) {
  if (path === '/kapseln' && req.method === 'GET') return reply(publicKapseln(await buildKapseln(env)));
  if (path === '/kapseln/take' && req.method === 'POST') {
    const k = await buildKapseln(env);
    const id = str(body.product, 12);
    const p = k.raw.find((x) => x.id === id);
    const had = k.takenRows.find((x) => x.date === date && x.product === id);
    // Nur diese eine Zahl ändern (in einem Schritt), sonst überschreiben sich zwei schnelle Haken
    const stock = async (diff) => { if (p?.stock != null) await env.DB.prepare("UPDATE settings SET value = (SELECT json_group_array(json(CASE WHEN json_extract(j.value, '$.id') = ?1 THEN json_set(j.value, '$.stock', max(0, json_extract(j.value, '$.stock') + ?2)) ELSE j.value END)) FROM json_each(settings.value) j) WHERE key = 'kapseln'").bind(id, diff).run(); };
    if (body.on === false) {
      if (date !== k.today) return reply({ error: 'Nur heute änderbar.' }, 400);
      if (had) { await env.DB.prepare('DELETE FROM caps_taken WHERE date = ? AND product = ?').bind(date, id).run(); await stock(had.amount); }
    } else if (!had) {
      const err = takeError({ date, today: k.today, product: id, products: k.raw, taken: k.takenRows, sport: k.sportOf(date) });
      if (err) return reply({ error: err }, 400);
      const amount = capsFor(date, k.raw, k.sportOf(date)).find((c) => c.id === id).amount;
      const ins = await env.DB.prepare('INSERT OR IGNORE INTO caps_taken (date, product, amount, taken_at) VALUES (?, ?, ?, ?)').bind(date, id, amount, now()).run();
      if (ins.meta.changes) await stock(-amount);
    }
    return reply(publicKapseln(await buildKapseln(env)));
  }
  if (path === '/kapseln/product' && req.method === 'POST') {
    const c = changeProduct(await loadProducts(env), str(body.product, 12), body, berlinDate());
    if (c.error) return reply({ error: c.error }, 400);
    await saveProducts(env, c.products);
    return reply(publicKapseln(await buildKapseln(env)));
  }
  if (path === '/kapseln/box' && req.method === 'POST') {
    const k = await buildKapseln(env);
    if (body.filled === false) await env.DB.prepare('DELETE FROM caps_box WHERE week = ?').bind(k.week).run();
    else await env.DB.prepare('INSERT OR REPLACE INTO caps_box (week, content, filled_at) VALUES (?, ?, ?)').bind(k.week, JSON.stringify(boxSnapshot(k.days)), now()).run();
    return reply(publicKapseln(await buildKapseln(env)));
  }
  if (path === '/day' && req.method === 'GET') {
    const settings = await getSettings(env);
    const data = await loadData(env, addDays(date, 1));
    const mini = url.searchParams.get('mini') === '1';
    const { day, ampel, messages } = await dayFor(env, date, data, settings, { mini });
    const { results: done } = await env.DB.prepare('SELECT item_id, value, done_at FROM done WHERE date = ?').bind(date).all();
    // Coach-Karte: nur Nachrichten, die für genau diesen Tag geschrieben wurden (nichts Veraltetes von gestern)
    const { results: notes } = await env.DB.prepare('SELECT * FROM coach_notes WHERE date = ? ORDER BY id DESC').bind(date).all();
    const chat = await loadChat(env, { limit: 80 });
    const fb = data.feedback.filter((f) => f.date === date);
    const dayRuns = data.runs.filter((r) => r.date === date);
    return reply({ day, ampel, messages, done: normDone(day, done), complete: anyDone(planDayOf(date, data.manual, data.shifts), day, done, dayRuns), check: data.checks.find((c) => c.date === date) || null,
      followups: followupsFor(date, data).filter((f) => f.due).slice(0, 2).map((f) => ({ area: f.area, side: f.side, question: f.question })),
      wellness: data.wellness.find((w) => w.date === date) || null, watch: runOf(day) ? await watchStatus(env, date) : null, push: { on: settings.push, devices: (await pushStatus(env)).devices },
      runs: data.runs.filter((r) => r.date === date).map((r) => ({ ...r, auto: analyzeRun(r, data.runs) })), notes, chat, nextCoach: nextCoachRound(), myNotes: data.athleteNotes.filter((n) => n.date === date), feedback: Object.fromEntries(fb.filter((f) => ['leicht', 'schwer', 'ok'].includes(f.value)).map((f) => [f.ex_id, f.value])), thumbs: Object.fromEntries(fb.filter((f) => ['hoch', 'runter'].includes(f.value)).map((f) => [f.ex_id, f.value])), stops: fb.filter((f) => f.value === 'stopp').map((f) => f.ex_id), settings: { fpFree: settings.fpFree, fpLinks: settings.fpLinks, onboarded: settings.onboarded } });
  }
  if (path === '/chat' && req.method === 'GET') {
    const before = url.searchParams.get('before');
    return reply(await loadChat(env, { before: before && /^\d{4}-/.test(before) ? before : null, limit: 60 }));
  }
  if (path === '/month' && req.method === 'GET') {
    const m = url.searchParams.get('m') || berlinDate().slice(0, 7);
    if (!isMonth(m)) return reply({ error: 'm muss JJJJ-MM sein' }, 400);
    return reply(await buildMonth(env, m, berlinDate()));
  }
  if (path === '/streak' && req.method === 'GET') return reply(await buildStreak(env, berlinDate()));
  if (path === '/week' && req.method === 'GET') {
    const settings = await getSettings(env);
    const mon = addDays(date, -((weekday(date) + 6) % 7));
    const data = await loadData(env, addDays(mon, 7));
    const { results: done } = await env.DB.prepare('SELECT date, item_id, value, done_at FROM done WHERE date >= ? AND date <= ?').bind(mon, addDays(mon, 6)).all();
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(mon, i);
      const { day } = await dayFor(env, d, data, settings);
      const mine = done.filter((x) => x.date === d);
      const plan = planDayOf(d, data.manual, data.shifts);
      const complete = anyDone(plan, day, mine, data.runs.filter((r) => r.date === d));
      const shown = complete && day.type !== plan.type ? plan : day; // gemachtes Training bleibt stehen, auch wenn abends Pause dazukam
      const ran = data.runs.some((r) => r.date === d);
      const total = shown.items.filter((it) => it.kind === 'exercise' || it.kind === 'lesson').length;
      days.push({ date: d, label: day.label, type: shown.type, title: shown.title, workout: shown.workout, adjusted: !!day.adjusted || day.reasons.length > 0, done: mine.length, total, ran, complete });
    }
    return reply({ week: planWeek(mon), days });
  }
  if (path === '/done' && req.method === 'POST') {
    const item = str(body.item_id, 80);
    if (!item) return reply({ error: 'item_id fehlt' }, 400);
    const value = int(body.value) ?? 1;
    if (value <= 0) await env.DB.prepare('DELETE FROM done WHERE date = ? AND item_id = ?').bind(date, item).run();
    else await env.DB.prepare('INSERT OR REPLACE INTO done (date, item_id, value, done_at) VALUES (?, ?, ?, ?)').bind(date, item, value, now()).run();
    return reply({ ok: true });
  }
  if (path === '/feedback' && req.method === 'POST') {
    const ex = str(body.ex_id, 40);
    const group = [['leicht', 'schwer', 'ok'], ['hoch', 'runter', 'egal'], ['stopp', 'weiter']].find((g) => g.includes(body.value));
    if (!ex || !group) return reply({ error: 'ungültig' }, 400);
    await env.DB.prepare('DELETE FROM feedback WHERE date = ? AND ex_id = ? AND value IN (?, ?, ?)').bind(date, ex, group[0], group[1], group[2] || group[1]).run();
    if (!['ok', 'egal', 'weiter'].includes(body.value)) await env.DB.prepare('INSERT INTO feedback (date, ex_id, value, created_at) VALUES (?, ?, ?, ?)').bind(date, ex, body.value, now()).run();
    return reply({ ok: true });
  }
  if (path === '/spotcheck' && req.method === 'POST') {
    // Antwort auf die Nachfrage, z. B. Wie geht es deinem rechten Schienbein?
    const area = str(body.area, 30);
    const answer = str(body.answer, 20);
    if (!AREAS[area] || !ANSWERS[answer]) return reply({ error: 'area/answer ungültig' }, 400);
    await env.DB.prepare('INSERT INTO spot_checks (date, area, side, answer, created_at) VALUES (?, ?, ?, ?, ?)').bind(date, area, str(body.side, 10) || null, answer, now()).run();
    const text = {
      weg: 'Super, dass es weg ist! Die Extra-Übungen machst du noch eine Woche zur Vorbeugung, dann fallen sie weg.',
      besser: 'Gut, es wird besser. Die Extra-Übungen bleiben, ich frage in 2 Tagen nochmal.',
      gleich: 'Okay, ich behalte es im Blick. Die Extra-Übungen bleiben, ich frage morgen wieder.',
      schlimmer: 'Danke, dass du es sagst. Dein nächster Lauf wird vorsichtiger. Bleibt es so: Sag es deinen Eltern.',
    }[answer];
    ctx.waitUntil(askCoach(env, date, `Antwort auf Nachfrage: ${area}${body.side ? ' ' + body.side : ''} ist „${answer}“.`, { quiet: answer === 'besser' || answer === 'weg' }));
    return reply({ ok: true, text });
  }
  if (path === '/note' && req.method === 'POST') {
    // Nachricht von Janis an den Coach (Gefühl, Zwicken, Fragen)
    const text = str(body.text, 2000);
    if (!text) return reply({ error: 'Text fehlt' }, 400);
    // Immer unter HEUTE speichern (auch wenn Janis gerade einen anderen Tag ansieht), sonst wirkt „Pause“/„krank“ nicht
    const noteDay = berlinDate();
    await env.DB.prepare('INSERT INTO athlete_notes (date, text, created_at) VALUES (?, ?, ?)').bind(noteDay, text, now()).run();
    const settings = await getSettings(env);
    const data = await loadData(env, addDays(date, 8));
    const parsed = parseNote(text);
    const upcoming = [];
    for (let i = 0; i <= 7 && upcoming.length < 2; i++) {
      const d = addDays(noteDay, i);
      const { day } = await dayFor(env, d, data, settings);
      if (day.type === 'strength' && day.items.some((it) => it.extra)) upcoming.push({ label: day.label, extras: day.items.filter((it) => it.extra).map((it) => it.name) });
    }
    const ai = await askCoach(env, noteDay, `Janis schreibt dir: „${text}“`, { quiet: true, ctx });
    return reply({ ok: true, areas: parsed.areas, upcoming, coach: ai?.reply || null, promise: replyPromise(), nextCoach: nextCoachRound() });
  }
  if (path === '/check' && req.method === 'POST') {
    await env.DB.prepare('INSERT OR REPLACE INTO checks (date, squat, shin, hop, bone, limp, sick, rhr, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(date, int(body.squat), int(body.shin), int(body.hop), body.bone ? 1 : 0, body.limp ? 1 : 0, body.sick ? 1 : 0, int(body.rhr), now()).run();
    return reply({ ok: true });
  }
  if (path === '/run' && req.method === 'POST') {
    const where = Array.isArray(body.pain_where) ? body.pain_where.join(',') : str(body.pain_where, 100);
    const parsed = parseNote(body.note || '');
    const finalWhere = where || ((int(body.pain) ?? 0) >= 2 && parsed.areas.length ? parsed.areas.join(',') : null);
    if (!body.id) {
      const open = await env.DB.prepare('SELECT id FROM runs WHERE date = ? AND rpe IS NULL AND pain IS NULL ORDER BY id DESC').bind(date).first();
      if (open) body.id = open.id;
    }
    if (body.id) {
      await env.DB.prepare('UPDATE runs SET workout=COALESCE(?, workout), duration_s=COALESCE(?, duration_s), distance_m=COALESCE(?, distance_m), hr_avg=COALESCE(?, hr_avg), hr_max=COALESCE(?, hr_max), cadence=COALESCE(?, cadence), test_value=?, rpe=?, pain=?, pain_where=?, pain_side=?, pain_when=?, pain_gone=?, note=? WHERE id=?')
        .bind(str(body.workout, 60), int(body.duration_s), int(body.distance_m), int(body.hr_avg), int(body.hr_max), int(body.cadence), str(body.test_value, 20), int(body.rpe), int(body.pain), finalWhere, str(body.pain_side, 10), str(body.pain_when, 10), str(body.pain_gone, 10), str(body.note), int(body.id)).run();
    } else {
      await env.DB.prepare('INSERT INTO runs (date, workout, duration_s, distance_m, hr_avg, hr_max, cadence, test_value, rpe, pain, pain_where, pain_side, pain_when, pain_gone, note, source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(date, str(body.workout, 60), int(body.duration_s), int(body.distance_m), int(body.hr_avg), int(body.hr_max), int(body.cadence), str(body.test_value, 20), int(body.rpe), int(body.pain), finalWhere, str(body.pain_side, 10), str(body.pain_when, 10), str(body.pain_gone, 10), str(body.note), 'app', now()).run();
    }
    // Antwort vom Coach: was passiert jetzt?
    const settings = await getSettings(env);
    const data = await loadData(env, addDays(date, 8));
    const upcoming = [];
    for (let i = 1; i <= 7; i++) {
      const d = addDays(date, i);
      const { day } = await dayFor(env, d, data, settings);
      if (day.reasons.length) upcoming.push({ date: d, label: day.label, title: day.title, reasons: day.reasons });
    }
    const next = adjust(addDays(date, 1), data);
    const ai = await askCoach(env, date, `Janis hat gerade seinen Lauf eingetragen: ${JSON.stringify({ workout: body.workout, km: body.distance_m ? body.distance_m / 1000 : null, puls: body.hr_avg, gefuehl: body.rpe, schmerz: body.pain, wo: finalWhere, seite: body.pain_side, wann: body.pain_when, schnellWeg: body.pain_gone, notiz: body.note })}`, { quiet: true, ctx });
    return reply({ ok: true, coach: ai?.reply || null, upcoming: upcoming.slice(0, 3), messages: next.messages, ampel: next.ampel });
  }
  if (path === '/run/feel' && req.method === 'POST') {
    // Kurz nach dem Lauf: Wie war's? (nur Gefühl + Schmerz, Garmin-Daten bleiben)
    const id = int(body.id);
    if (!id) return reply({ error: 'id fehlt' }, 400);
    const where = Array.isArray(body.pain_where) ? body.pain_where.join(',') : str(body.pain_where, 100);
    await env.DB.prepare('UPDATE runs SET rpe = COALESCE(?, rpe), pain = COALESCE(?, pain), pain_where = COALESCE(?, pain_where), pain_side = COALESCE(?, pain_side), pain_gone = COALESCE(?, pain_gone), note = COALESCE(?, note) WHERE id = ?')
      .bind(int(body.rpe), int(body.pain), where || null, str(body.pain_side, 10) || null, str(body.pain_gone, 10) || null, str(body.note) || null, id).run();
    const r = await env.DB.prepare('SELECT * FROM runs WHERE id = ?').bind(id).first();
    const ai = await askCoach(env, date, `Janis sagt nach dem Lauf vom ${r?.date}: Gefühl ${body.rpe ?? '-'}/10, Schmerz ${body.pain ?? 0}/10${where ? ' an ' + where : ''}${body.pain_side ? ' ' + body.pain_side : ''}${body.note ? ', Notiz: ' + body.note : ''}. Lauf-Daten: ${JSON.stringify({ workout: r?.workout, km: r?.distance_m ? r.distance_m / 1000 : null, puls: r?.hr_avg, kadenz: r?.cadence })}`, { quiet: true, ctx });
    return reply({ ok: true, coach: ai?.reply || null });
  }
  if (path === '/run' && req.method === 'DELETE') {
    const delId = int(url.searchParams.get('id'));
    const del = await env.DB.prepare('SELECT strava_id FROM runs WHERE id = ?').bind(delId).first();
    // merken, damit der Coach den Lauf nicht wieder importiert
    if (del?.strava_id) await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('deletedRuns', ?)").bind(JSON.stringify([...(await deletedRuns(env)), del.strava_id].slice(-50))).run();
    await env.DB.prepare('DELETE FROM runs WHERE id = ?').bind(delId).run();
    return reply({ ok: true });
  }
  if (path === '/history' && req.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM runs ORDER BY date DESC, id DESC LIMIT 200').all();
    const asc = [...results].reverse();
    const hd = await loadData(env, date);
    const spots = followupsFor(date, hd).map(({ area, side, count, first, last, lastAnswer, closed }) => ({ area, side, count, first, last, lastAnswer, closed }));
    return reply({ runs: results.map((r) => ({ ...r, auto: analyzeRun(r, asc) })), spots });
  }
  if (path === '/report' && req.method === 'GET') {
    const data = await loadData(env, addDays(date, 1));
    const mon = addDays(date, -((weekday(date) + 6) % 7));
    const { results: done } = await env.DB.prepare("SELECT date, item_id, value, done_at FROM done WHERE date >= ? AND date <= ?").bind(mon, addDays(mon, 6)).all();
    const settings = await getSettings(env);
    const doneDays = new Set();
    for (let i = 0; i < 7; i++) {
      const d = addDays(mon, i);
      const plan = planDayOf(d, data.manual, data.shifts);
      if (plan.type === 'run' || plan.type === 'strength') {
        const eff = (await dayFor(env, d, data, settings)).day;
        if (anyDone(plan, eff, done.filter((x) => x.date === d), data.runs.filter((r) => r.date === d))) doneDays.add(d);
      }
    }
    return reply(weekReport(date, data, doneDays));
  }
  if (path === '/move' && req.method === 'POST') {
    // „Heute verschieben“: Lauf 1 Tag später (Regeln: max. 1 Tag, Tempo/Lang nie hintereinander)
    const mvSettings = await getSettings(env);
    const mvData = await loadData(env, addDays(date, 3));
    const day = (await dayFor(env, date, mvData, mvSettings)).day;
    const tomorrow = addDays(date, 1);
    const t = (await dayFor(env, tomorrow, mvData, mvSettings)).day;
    if (date < berlinDate()) return reply({ error: 'Verschieben geht nur ab heute.' }, 400);
    if (day.type !== 'run' && day.type !== 'strength') return reply({ error: 'Heute gibt es nichts zu verschieben.' }, 400);
    const { results: mvDone } = await env.DB.prepare('SELECT item_id, value, done_at FROM done WHERE date = ?').bind(date).all();
    if (anyDone(planDayOf(date, mvData.manual, mvData.shifts), day, mvDone, mvData.runs.filter((r) => r.date === date))) return reply({ error: 'Das Training ist schon geschafft. Da gibt es nichts zu verschieben.' }, 400);
    if (mvData.manual.some((m) => m.date === date && ['moved', 'addRun', 'addSession'].includes(m.field))) {
      return reply({ error: 'Das wurde schon einmal verschoben. Nochmal verschieben geht nicht – mach heute die 15-min-Version oder lass es aus.' }, 400);
    }
    const kind = day.type === 'run' ? PLAN.workouts[day.workout].kind : 'strength';
    const t2 = (await dayFor(env, addDays(date, 2), mvData, mvSettings)).day;
    const nextHard = t2.type === 'run' && ['tempo', 'long'].includes(PLAN.workouts[t2.workout].kind);
    const tomorrowHard = t.type === 'run' && ['tempo', 'long'].includes(PLAN.workouts[t.workout].kind);
    if (tomorrowHard || (['tempo', 'long'].includes(kind) && nextHard)) {
      return reply({ error: 'Verschieben geht nicht: Tempo und Lang dürfen nie an zwei Tagen hintereinander sein. Mach heute die Mini-Version oder lass es aus (nicht nachholen).' }, 400);
    }
    if (day.type === 'strength' && day.strengthKey === 'A' && t2.type === 'run' && ['tempo', 'long'].includes(PLAN.workouts[t2.workout].kind)) {
      return reply({ error: 'Beinkraft nie am Tag vor Tempo oder Lang. Mach heute die Mini-Version.' }, 400);
    }
    await env.DB.prepare('INSERT INTO overrides (date, field, value, reason, created_at) VALUES (?, ?, ?, ?, ?)').bind(date, 'moved', '1', `Auf morgen verschoben.`, now()).run();
    if (day.type === 'run') await env.DB.prepare('INSERT INTO overrides (date, field, value, reason, created_at) VALUES (?, ?, ?, ?, ?)').bind(tomorrow, 'addRun', day.workout, `Von gestern verschoben: ${day.workout}.`, now()).run();
    else await env.DB.prepare('INSERT INTO overrides (date, field, value, reason, created_at) VALUES (?, ?, ?, ?, ?)').bind(tomorrow, 'addSession', JSON.stringify({ key: day.strengthKey, probe: day.title === 'Kraft-A-Probe' }), `Von gestern verschoben: ${day.title}.`, now()).run();
    return reply({ ok: true });
  }
  if (path === '/settings') {
    if (req.method === 'POST') {
      const allowed = ['push', 'morningWeek', 'morningWeekend', 'fpFree', 'fpLinks', 'onboarded', 'notify'];
      for (const [k, v] of Object.entries(body)) {
        if (!allowed.includes(k)) continue;
        if ((k === 'morningWeek' || k === 'morningWeekend') && !isTime(v)) continue;
        if (k === 'fpLinks' && !(v && typeof v === 'object' && Object.values(v).every((x) => typeof x === 'string' && /^https:\/\//.test(x)))) continue;
        const val = k === 'notify' ? JSON.stringify(cleanNotify(v)) : k === 'fpLinks' ? JSON.stringify(v) : typeof v === 'boolean' ? (v ? '1' : '0') : String(v);
        await env.DB.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').bind(k, val).run();
      }
    }
    const s = await getSettings(env);
    const strava = await env.DB.prepare("SELECT value FROM settings WHERE key = 'strava'").first();
    let wk = (await env.DB.prepare("SELECT value FROM settings WHERE key = 'wellnessKey'").first())?.value;
    if (!wk) { wk = b64url(crypto.getRandomValues(new Uint8Array(18))); await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('wellnessKey', ?)").bind(wk).run(); }
    const lastW = await env.DB.prepare('SELECT * FROM wellness ORDER BY date DESC LIMIT 1').first();
    const ps = await pushStatus(env);
    return reply({ ...s, pushStatus: { ...ps, errorText: ps.lastError ? pushErrorText(ps.lastError.status) : null }, notifyKinds: Object.entries(KINDS).map(([id, x]) => ({ id, label: x.label, time: s.notify.times[id] || x.time || null })), wellnessUrl: `${url.origin}/wellness/in?k=${wk}`, lastWellness: lastW || null, strava: !!strava, stravaClientId: env.STRAVA_CLIENT_ID || null, vapidPublicKey: env.VAPID_PUBLIC_KEY || null });
  }
  if (path === '/strava/connect' && req.method === 'GET') {
    if (!env.STRAVA_CLIENT_ID) return reply({ error: 'Strava ist noch nicht eingerichtet.' }, 400);
    const state = await makeToken(env, 'strava', 1);
    const redirect = `${url.origin}/strava/callback`;
    return reply({ url: `https://www.strava.com/oauth/authorize?client_id=${env.STRAVA_CLIENT_ID}&response_type=code&redirect_uri=${encodeURIComponent(redirect)}&approval_prompt=auto&scope=activity:read_all&state=${encodeURIComponent(state)}` });
  }
  if (path === '/strava/sync' && req.method === 'POST') {
    const tokenS = await stravaToken(env);
    if (!tokenS) return reply({ error: 'Strava nicht verbunden.' }, 400);
    const after = Math.floor(Date.now() / 1000) - 14 * 86400;
    const res = await fetch(`https://www.strava.com/api/v3/athlete/activities?after=${after}&per_page=30`, { headers: { Authorization: `Bearer ${tokenS}` } });
    if (!res.ok) return reply({ error: `Strava ${res.status}` }, 502);
    const list = await res.json();
    let n = 0;
    for (const a of list) {
      const known = await env.DB.prepare('SELECT id FROM runs WHERE strava_id = ?').bind(String(a.id)).first();
      if (!known && (await importStravaActivity(env, a.id)) === 'ok') n++;
    }
    return reply({ ok: true, imported: n });
  }
  if (path === '/push/subscribe' && req.method === 'POST') {
    const sub = body.subscription;
    if (!sub || typeof sub.endpoint !== 'string' || typeof sub.keys?.p256dh !== 'string' || typeof sub.keys?.auth !== 'string') return reply({ error: 'subscription fehlt' }, 400);
    if (!pushHostOk(sub.endpoint, env)) return reply({ error: 'Unbekannter Nachrichten-Dienst.' }, 400);
    await env.DB.prepare('INSERT INTO push_subs (endpoint, keys_json, created_at) VALUES (?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET keys_json = excluded.keys_json').bind(sub.endpoint, JSON.stringify({ p256dh: sub.keys.p256dh, auth: sub.keys.auth }), now()).run();
    if (typeof body.old === 'string' && body.old !== sub.endpoint) await env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(body.old).run();
    return reply({ ok: true });
  }
  if (path === '/push/test' && req.method === 'POST') {
    const r = await sendPush(env, { title: 'Test: Nachrichten kommen an', body: 'Wenn du das liest, klappt es.', url: './#einstellungen' }, { kind: 'test' });
    return reply({ ok: r.sent > 0, sent: r.sent, error: r.sent ? null : pushErrorText(r.status) });
  }
  return reply({ error: 'not found' }, 404);
}

export default {
  async fetch(req, env, ctx) {
    try { return await handle(req, env, ctx); } catch (e) {
      console.log('error', e.stack || e.message);
      return json({ error: 'Serverfehler' }, 500, cors(env, req));
    }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(cron(env));
  },
};
