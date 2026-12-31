// Plan-Änderungen durch den Coach (POST /coach/plan-change): nur per Whitelist und mit festen Sicherheitsregeln.
// Reine Logik ohne Datenbank: planChange() liefert { ok, applied, refused, ops }, der Worker schreibt die ops.
import { PLAN, getDay, addDays, diffDays, planWeek, strengthSession } from './plan.js';
import { SESSION_MAX_MIN } from './config.js';
import { manualOverrides, sickDays, isDateStr } from './month.js';

export const ACTIONS = {
  move: ['action', 'date', 'to', 'reason'],
  swap: ['action', 'date', 'to', 'reason'],
  set_workout: ['action', 'date', 'workout', 'reason'],
  rest: ['action', 'date', 'reason'],
  shift: ['action', 'from', 'days', 'reason'],
  sick: ['action', 'from', 'to', 'reason'],
  undo: ['action', 'date', 'reason'],
};
export const MAX_MOVE_DAYS = 7;
export const MAX_SHIFT_DAYS = 14;
export const MAX_SHIFT_TOTAL = 28;
const MAX_AHEAD = 60;
const MAX_SICK_BACK = 14;
const MAX_SICK_RANGE = 14;
const HARD = ['tempo', 'long'];
const RELOCATE_FIELDS = ['moved', 'addRun', 'addSession'];

const cleanReason = (s, fallback) => {
  const t = typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200) : '';
  return t || fallback;
};
const fmt = (s) => `${+s.slice(8, 10)}.${+s.slice(5, 7)}.`;
const minDate = (a) => a.reduce((m, x) => (x < m ? x : m));
const maxDate = (a) => a.reduce((m, x) => (x > m ? x : m));
const bad = (msg) => ({ ok: false, applied: [], refused: [msg], ops: [], invalid: true });

/**
 * body = JSON vom Coach. ctx = { today, shifts:[{from_date,days}], manual:[overrides-Zeilen], notes:[athlete_notes] }.
 */
export function planChange(body, ctx) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return bad('Body muss ein JSON-Objekt sein.');
  const allowed = Object.hasOwn(ACTIONS, body.action) ? ACTIONS[body.action] : null;
  if (!allowed) return bad(`Unbekannte action. Erlaubt: ${Object.keys(ACTIONS).join(', ')}.`);
  for (const k of Object.keys(body)) if (!allowed.includes(k)) return bad(`Unbekanntes Feld „${k}“ bei ${body.action}. Erlaubt: ${allowed.join(', ')}.`);
  const today = ctx.today;
  const shifts = ctx.shifts || [];
  const manual = ctx.manual || [];
  const sickSet = (from, to) => sickDays(manual, ctx.notes, from, to);

  const dateField = (k) => (isDateStr(body[k]) ? null : `${k} muss ein Datum JJJJ-MM-TT sein.`);
  const need = { move: ['date', 'to'], swap: ['date', 'to'], set_workout: ['date'], rest: ['date'], shift: ['from'], sick: ['from', 'to'], undo: ['date'] }[body.action];
  for (const k of need) { const e = dateField(k); if (e) return bad(e); }
  if (body.reason != null && typeof body.reason !== 'string') return bad('reason muss Text sein.');

  const contentAt = (date) => {
    const day = getDay(date, { shifts, overrides: manualOverrides(manual, date) });
    return day;
  };
  const kindOf = (day) => (day.type === 'run' && PLAN.workouts[day.workout] ? PLAN.workouts[day.workout].kind : null);
  const hasRelocation = (date) => manual.some((m) => m.date === date && RELOCATE_FIELDS.includes(m.field));
  const isPaused = (date) => manual.filter((m) => m.date === date && m.field === 'pause').pop()?.value === '1';
  const inWindow = (d) => d >= today && diffDays(d, today) <= MAX_AHEAD;

  /** Regeln für das Ergebnis: `after(date)` liefert { type, workout, key } nach der Änderung, `changed` die geänderten Daten. */
  const checkSafety = (after, changed) => {
    const out = [];
    const hardAt = (d) => { const c = after(d); return c.type === 'run' && HARD.includes(PLAN.workouts[c.workout]?.kind); };
    const sickRange = sickSet(addDays(minDate(changed), -1), addDays(maxDate(changed), 1));
    for (const d of changed) {
      const c = after(d);
      if (sickRange.has(d) && (c.type === 'run' || c.type === 'strength')) out.push(`Am ${fmt(d)} ist Janis krank, dort kommt kein Training hin.`);
      if (hardAt(d)) {
        if (hardAt(addDays(d, -1))) out.push(`Am ${fmt(d)} wäre ein harter Lauf direkt nach einem harten Lauf (Tempo/Lang nie an zwei Tagen hintereinander).`);
        if (hardAt(addDays(d, 1))) out.push(`Am ${fmt(d)} wäre ein harter Lauf direkt vor einem harten Lauf (Tempo/Lang nie an zwei Tagen hintereinander).`);
        if (sickRange.has(addDays(d, -1))) out.push(`Am ${fmt(d)} wäre ein harter Lauf direkt nach einem Krankheitstag. Erst locker laufen.`);
        if (after(addDays(d, -1)).type === 'strength' && after(addDays(d, -1)).key === 'A') out.push(`Am ${fmt(addDays(d, -1))} ist Beinkraft, am ${fmt(d)} ein harter Lauf. Beinkraft nie am Tag vor Tempo oder Lang.`);
      }
      if (c.type === 'strength' && c.key === 'A' && hardAt(addDays(d, 1))) out.push(`Beinkraft am ${fmt(d)}, am Tag danach ein harter Lauf. Das geht nicht.`);
      if (c.type === 'strength') {
        const mins = c.probe ? 15 : strengthSession(c.key, Math.max(planWeek(d), 0), {}).minutes;
        if (mins > SESSION_MAX_MIN) out.push(`Kraft am ${fmt(d)} würde ${mins} min dauern (höchstens ${SESSION_MAX_MIN}).`);
      }
    }
    return [...new Set(out)];
  };
  const descr = (day) => ({ type: day.type, workout: day.workout || null, key: day.strengthKey || null, probe: day.title === 'Kraft-A-Probe' });
  const baseAfter = (overrides) => (d) => overrides[d] || descr(contentAt(d));
  const op = (date, field, value, reason) => ({ table: 'overrides', date, field, value, reason });
  const addOp = (date, c, reason) => (c.type === 'run' ? op(date, 'addRun', c.workout, reason) : op(date, 'addSession', JSON.stringify({ key: c.key, probe: !!c.probe }), reason));

  const act = body.action;
  const refuse = (...r) => ({ ok: false, applied: [], refused: r, ops: [] });

  // ---------- move / swap ----------
  if (act === 'move' || act === 'swap') {
    const a = body.date; const b = body.to;
    if (a === b) return refuse('date und to sind gleich.');
    if (!inWindow(a) || !inWindow(b)) return refuse(`Nur Tage ab heute (${fmt(today)}) bis ${MAX_AHEAD} Tage voraus. In der Vergangenheit wird nichts geändert.`);
    if (Math.abs(diffDays(a, b)) > MAX_MOVE_DAYS) return refuse(`Höchstens ${MAX_MOVE_DAYS} Tage verschieben.`);
    if (hasRelocation(a) || hasRelocation(b)) return refuse('Einer der beiden Tage wurde schon einmal verschoben. Nicht nochmal verschieben.');
    if (isPaused(a) || isPaused(b)) return refuse('Einer der beiden Tage ist als Pause/krank eingetragen.');
    const da = contentAt(a); const db = contentAt(b);
    if (da.type !== 'run' && da.type !== 'strength') return refuse(`Am ${fmt(a)} gibt es kein Lauf- oder Krafttraining zum Verschieben.`);
    if (act === 'move' && db.type === 'fp' && da.type === 'strength') return refuse(`Am ${fmt(b)} ist Lockern dran. Kraft bitte auf einen freien Tag legen.`);
    if (act === 'move' && db.type !== 'rest' && db.type !== 'fp') return refuse(`Am ${fmt(b)} ist schon etwas geplant (${db.title}). Zum Tauschen swap benutzen.`);
    if (act === 'swap' && db.type !== 'run' && db.type !== 'strength') return refuse(`Am ${fmt(b)} gibt es nichts zum Tauschen. Zum Verschieben move benutzen.`);
    const ca = descr(da); const cb = descr(db);
    const why = cleanReason(body.reason, act === 'move' ? `Coach: ${da.title} von ${fmt(a)} auf ${fmt(b)} verschoben.` : `Coach: ${da.title} und ${db.title} getauscht.`);
    const after = baseAfter(act === 'move'
      ? { [a]: { type: 'rest', workout: null, key: null }, [b]: ca }
      : { [a]: cb, [b]: ca });
    const problems = checkSafety(after, [a, b]);
    if (problems.length) return refuse(...problems);
    const ops = [op(a, 'moved', '1', why)];
    if (act === 'swap') ops.push(addOp(a, cb, why), op(b, 'moved', '1', why));
    ops.push(addOp(b, ca, why));
    return { ok: true, applied: [act === 'move' ? `${da.title}: ${fmt(a)} → ${fmt(b)}` : `${da.title} (${fmt(a)}) und ${db.title} (${fmt(b)}) getauscht`], refused: [], ops };
  }

  // ---------- set_workout ----------
  if (act === 'set_workout') {
    const d = body.date;
    if (typeof body.workout !== 'string' || !PLAN.workouts[body.workout]) return bad(`Unbekanntes Workout. Erlaubt: ${Object.keys(PLAN.workouts).join(' | ')}`);
    if (!inWindow(d)) return refuse('Nur ab heute, höchstens 60 Tage voraus. In der Vergangenheit wird nichts geändert.');
    if (isPaused(d)) return refuse(`Am ${fmt(d)} ist Pause/krank eingetragen.`);
    const day = contentAt(d);
    if (day.type !== 'run') return refuse(`Am ${fmt(d)} ist kein Lauf geplant.`);
    // Nie mehr als im Plan: nicht länger und nicht härter als der ursprüngliche Lauf an diesem Tag
    const orig = getDay(d, { shifts, overrides: manualOverrides(manual.filter((m) => m.field !== 'workout'), d) }).workout;
    const o = PLAN.workouts[orig]; const w = PLAN.workouts[body.workout];
    if (o && w.kind !== 'easy' && (w.kind !== o.kind || (w.km || 0) > (o.km || 0))) return refuse(`„${body.workout}“ wäre mehr als geplant (geplant: ${orig}). Erlaubt ist nur gleich viel oder leichter.`);
    // Leichte Woche bleibt leicht, ein Test nur dort, wo er geplant ist
    if (o && w.kind === 'tempo' && body.workout !== orig && body.workout !== 'Di Steigerungen' && (day.easy || orig === 'Di Steigerungen' || w.test === '5k')) return refuse(`„${body.workout}“ wäre härter als geplant (geplant: ${orig}). ${day.easy ? 'Diese Woche ist leicht. ' : ''}Erlaubt ist nur gleich viel oder leichter.`);
    if (day.workout === body.workout) return refuse(`Am ${fmt(d)} ist „${body.workout}“ schon geplant.`);
    const c = { ...descr(day), workout: body.workout };
    const problems = checkSafety(baseAfter({ [d]: c }), [d]);
    if (problems.length) return refuse(...problems);
    const why = cleanReason(body.reason, `Coach: Lauf am ${fmt(d)} auf „${body.workout}“ geändert.`);
    return { ok: true, applied: [`${fmt(d)}: ${day.workout} → ${body.workout}`], refused: [], ops: [op(d, 'workout', body.workout, why)] };
  }

  // ---------- rest ----------
  if (act === 'rest') {
    const d = body.date;
    if (!inWindow(d)) return refuse('Nur ab heute, höchstens 60 Tage voraus. In der Vergangenheit wird nichts geändert.');
    if (isPaused(d)) return refuse(`Am ${fmt(d)} ist schon Pause eingetragen.`);
    const day = contentAt(d);
    if (day.type !== 'run' && day.type !== 'strength') return refuse(`Am ${fmt(d)} ist sowieso frei.`);
    const why = cleanReason(body.reason, `Coach: Pause am ${fmt(d)}.`);
    return { ok: true, applied: [day.type === 'run' ? `${fmt(d)}: ${day.title} wird Ruhetag` : `${fmt(d)}: ${day.title} wird zu Oberkörper und Rumpf (Beine frei)`], refused: [], ops: [op(d, 'pause', '1', why)] };
  }

  // ---------- shift ----------
  if (act === 'shift') {
    const from = body.from;
    if (!Number.isInteger(body.days) || body.days < 1 || body.days > MAX_SHIFT_DAYS) return bad(`days muss eine ganze Zahl von 1 bis ${MAX_SHIFT_DAYS} sein.`);
    if (!inWindow(from)) return refuse('from muss heute oder später sein (höchstens 60 Tage voraus). In der Vergangenheit wird nichts geändert.');
    const total = shifts.reduce((s, x) => s + Number(x.days || 0), 0);
    if (total + body.days > MAX_SHIFT_TOTAL) return refuse(`Der Plan ist schon um ${total} Tage verschoben. Insgesamt höchstens ${MAX_SHIFT_TOTAL} Tage.`);
    if (manual.some((m) => RELOCATE_FIELDS.includes(m.field) && m.date >= from)) return refuse('Ab diesem Datum gibt es schon einzeln verschobene Tage. Erst klären, dann den ganzen Plan verschieben.');
    const why = cleanReason(body.reason, `Coach: Plan ab ${fmt(from)} um ${body.days} Tage verschoben.`);
    return { ok: true, applied: [`Plan ab ${fmt(from)} um ${body.days} Tag${body.days > 1 ? 'e' : ''} nach hinten verschoben`], refused: [], ops: [{ table: 'plan_shifts', from_date: from, days: body.days, reason: why },
      // Einzelne Wünsche (z. B. „nur 9 km“) wandern mit ihrem Lauf mit
      ...manual.filter((m) => m.id && ['workout', 'runNote'].includes(m.field) && m.date >= from).map((m) => ({ table: 'move_override', id: m.id, date: addDays(m.date, body.days) }))] };
  }

  // ---------- undo: Verschieben, Tausch, anderen Lauf oder Pause an einem Tag zurücknehmen ----------
  if (act === 'undo') {
    const d = body.date;
    if (!inWindow(d)) return refuse('Nur Tage ab heute. In der Vergangenheit wird nichts geändert.');
    const here = manual.filter((m) => m.date === d && m.id);
    const relo = here.filter((m) => RELOCATE_FIELDS.includes(m.field));
    const partner = (m) => manual.filter((x) => x.id && RELOCATE_FIELDS.includes(x.field) && Math.abs(Date.parse(x.created_at) - Date.parse(m.created_at)) < 3000);
    const rows = new Set([...here, ...relo.flatMap(partner)]);
    if (!rows.size) return refuse(`Am ${fmt(d)} gibt es nichts zurückzunehmen.`);
    const dates = [...new Set([...rows].map((m) => m.date))].sort();
    if (dates[0] < today) return refuse('Ein Teil davon liegt schon in der Vergangenheit.');
    const rest = manual.filter((m) => !rows.has(m));
    const problems = checkSafety((x) => descr(getDay(x, { shifts, overrides: manualOverrides(rest, x) })), dates).filter((t) => !/krank, dort/.test(t));
    if (problems.length) return refuse(...problems);
    return { ok: true, applied: [`${dates.map(fmt).join(' und ')}: wieder wie im Plan`], refused: [], ops: [...rows].map((m) => ({ table: 'delete_override', id: m.id })) };
  }

  // ---------- sick ----------
  const from = body.from; const to = body.to;
  if (to < from) return refuse('to liegt vor from.');
  if (diffDays(to, from) + 1 > MAX_SICK_RANGE) return refuse(`Höchstens ${MAX_SICK_RANGE} Krankheitstage auf einmal.`);
  if (diffDays(today, from) > MAX_SICK_BACK || diffDays(to, today) > MAX_SICK_RANGE) return refuse(`Krank eintragen: höchstens ${MAX_SICK_BACK} Tage zurück und ${MAX_SICK_RANGE} Tage voraus.`);
  const why = cleanReason(body.reason, 'Krank');
  const reason = /krank/i.test(why) ? why : `Krank: ${why}`;
  const ops = []; const applied = [];
  const known = sickSet(from, to);
  let n = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (known.has(d)) continue;
    ops.push(op(d, 'pause', '1', reason)); n++;
  }
  if (!n) return refuse('Diese Tage sind schon als krank oder Pause eingetragen.');
  applied.push(`${n} Tag${n > 1 ? 'e' : ''} krank eingetragen (${fmt(from)}–${fmt(to)})`);
  // Tag nach der Krankheit: kein harter Lauf, sondern locker
  const next = addDays(to, 1);
  if (next >= today && !isPaused(next)) {
    const dn = contentAt(next);
    if (dn.type === 'run' && HARD.includes(PLAN.workouts[dn.workout]?.kind)) {
      ops.push(op(next, 'workout', 'Locker (frei)', `Coach: Tag nach der Krankheit, nur locker statt ${dn.workout}.`));
      applied.push(`${fmt(next)}: ${dn.workout} → Locker (frei) (kein harter Lauf direkt nach Krankheit)`);
    }
  }
  return { ok: true, applied, refused: [], ops };
}

