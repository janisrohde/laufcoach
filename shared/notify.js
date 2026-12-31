// Nachrichten: was heute wann dran ist. Reine Logik ohne Datenbank (Worker verschickt, Tests prüfen).
import { morningText, previewText, planWeek, weekday } from './plan.js';

/** Alle Arten von Nachrichten. prio: klein = wichtiger (bei mehr als MAX_PER_DAY fallen die unwichtigsten weg). */
export const KINDS = {
  morning: { label: 'Was heute dran ist', prio: 1 },
  capsAM: { label: 'Kapseln nach dem Frühstück', prio: 2, time: '07:00' },
  capsPM: { label: 'Kapseln am Abend', prio: 3, time: '19:30' },
  stretch: { label: 'Dehnen (Mo und Sa)', prio: 4, time: '18:30' },
  box: { label: 'Sonntag: Kapsel-Box füllen', prio: 5, time: '18:00' },
  precheck: { label: 'Vor dem Lauf: Wie geht es dir?', prio: 6, time: '15:00' },
  runlog: { label: 'Wie war dein Lauf?', prio: 7, time: '20:30' },
  report: { label: 'Wochenbericht am Sonntag', prio: 8, time: '19:00' },
  preview: { label: 'Vorschau auf morgen', prio: 9, time: '20:00' },
  remind: { label: 'Noch offen (Training)', prio: 10, time: '17:30' },
};
/** Zeiten, die Janis ändern darf (morgens Mo–Fr und Sa/So stehen extra in den Einstellungen). */
export const TIME_KINDS = ['capsAM', 'capsPM', 'stretch', 'box'];
export const MAX_PER_DAY = 5;
export const MERGE_MIN = 15;
export const WINDOW_MIN = 60;
export const MAX_TRIES = 3;

export const isTime = (s) => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
export const minutes = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

/** Einstellungen säubern: { off: [Arten], times: { Art: 'HH:MM' } } */
export function cleanNotify(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const off = [...new Set((Array.isArray(o.off) ? o.off : []).filter((k) => Object.hasOwn(KINDS, k)))];
  const times = {};
  for (const k of TIME_KINDS) if (isTime(o.times?.[k])) times[k] = o.times[k];
  return { off, times };
}

const hasRun = (day) => (day.items || []).some((i) => i.kind === 'watch');

/**
 * Fester Zeitplan für einen Tag: höchstens MAX_PER_DAY Nachrichten, Nachbarn (≤ 15 min) werden eine.
 * in: { date, settings, day, caps: {am, pm, any} (Anzahl Produkte), stretch: bool }
 * out: [{ at: Minuten, kinds: [...] }]
 */
export function daySchedule({ date, settings, day, caps = {}, stretch = false }) {
  if (day.type === 'before') return [];
  const wd = weekday(date);
  const n = settings.notify || { off: [], times: {} };
  const weekend = wd === 0 || wd === 6;
  const morning = weekend ? settings.morningWeekend : settings.morningWeek;
  const time = (k) => n.times[k] || KINDS[k].time;
  const list = [];
  const add = (k, at) => { if (!n.off.includes(k)) list.push({ kind: k, at: Math.min(minutes(at), 23 * 60 + 40) }); }; // später käme sie erst nach Mitternacht
  add('morning', morning);
  // Samstags nicht früher wecken: Kapseln kommen dann mit der Morgen-Nachricht
  if (caps.am && wd !== 0) add('capsAM', weekend && time('capsAM') < morning ? morning : time('capsAM'));
  if (caps.pm && wd !== 0) add('capsPM', time('capsPM'));
  if (caps.any && wd === 0) add('box', time('box'));
  if (stretch) add('stretch', time('stretch'));
  if (hasRun(day)) { add('precheck', KINDS.precheck.time); add('runlog', KINDS.runlog.time); }
  if (['run', 'strength', 'fp'].includes(day.type)) add('remind', KINDS.remind.time);
  if (wd === 0 && planWeek(date) >= 1) add('report', KINDS.report.time);
  add('preview', KINDS.preview.time);

  const merge = (items) => {
    const out = [];
    for (const x of [...items].sort((a, b) => a.at - b.at || KINDS[a.kind].prio - KINDS[b.kind].prio)) {
      const last = out[out.length - 1];
      if (last && x.at - last.at <= MERGE_MIN) last.kinds.push(x.kind); else out.push({ at: x.at, kinds: [x.kind] });
    }
    return out;
  };
  let keep = list;
  while (merge(keep).length > MAX_PER_DAY) {
    const worst = keep.reduce((a, b) => (KINDS[b.kind].prio > KINDS[a.kind].prio ? b : a));
    keep = keep.filter((x) => x !== worst);
  }
  return merge(keep);
}

const capText = (list) => list.map((c) => `${c.amount > 1 ? `${c.amount}× ` : ''}${c.name}`).join(', ');

/**
 * Text einer einzelnen Art. null = gerade nicht nötig (schon erledigt).
 * f: { date, day, tomorrow, doneCount, ran, checked, capsAM:[offen], capsPM:[offen], boxFilled, stretch:{minutes, done} }
 */
export function messageFor(kind, f) {
  const { date, day } = f;
  switch (kind) {
    case 'morning': {
      let title = morningText(day);
      if (day.adjusted || day.reasons?.length) title += ' (angepasst)';
      const extra = weekday(date) === 1 && planWeek(date) >= 2 ? 'Mach heute kurz den Morgen-Check: Wie ist die Hocke nach dem langen Lauf?' : '';
      return { title, body: [day.reasons?.[0] || (day.type === 'rest' ? '' : day.note) || '', day.dailyReminder || '', extra].filter(Boolean).join(' '), url: './#heute' };
    }
    case 'capsAM': return f.capsAM?.length ? { title: 'Nach dem Frühstück: deine Kapseln', body: capText(f.capsAM), url: './#kapseln' } : null;
    case 'capsPM': return f.capsPM?.length ? { title: 'Deine Kapseln für heute Abend', body: capText(f.capsPM), url: './#kapseln' } : null;
    case 'box': return f.boxFilled ? null : { title: 'Kapsel-Box für die Woche füllen', body: 'Die App zeigt dir, was in welches Fach kommt.', url: './#kapseln' };
    case 'stretch': return f.stretch && !f.stretch.done ? { title: `Heute ${f.stretch.minutes} min dehnen`, body: 'Vorher kurz warm werden. Es soll ziehen, nicht wehtun.', url: `./#dehnen/${date}` } : null;
    case 'precheck': return hasRun(day) && !f.checked && !f.ran ? { title: 'Vor dem Lauf: Wie geht es dir?', body: '30 Sekunden Check, dann weiß ich, ob heute alles passt.', url: './#check' } : null;
    case 'remind': return ['run', 'strength', 'fp'].includes(day.type) && !f.doneCount && !f.ran ? { title: `Noch offen: ${day.title}`, body: 'Kurz die App öffnen.', url: './#heute' } : null;
    case 'runlog': return hasRun(day) && !f.ran ? { title: 'Wie war dein Lauf?', body: 'Kurz antippen: Gefühl und ob etwas wehtat.', url: `./#lauf/${date}` } : null;
    case 'report': return { title: 'Dein Wochenbericht ist da', body: 'Was lief gut, was kommt nächste Woche.', url: './#bericht' };
    case 'preview': return f.tomorrow && f.tomorrow.type !== 'before' ? { title: previewText(f.tomorrow), body: f.tomorrow.reasons?.[0] || '', url: './#heute' } : null;
    default: return null;
  }
}

/** Mehrere Nachrichten zu einer machen. */
export function mergeMessages(parts) {
  if (parts.length < 2) return parts[0] || null;
  return { title: parts[0].title, body: [parts[0].body, ...parts.slice(1).map((p) => `${p.title}${p.body ? `: ${p.body}` : ''}`)].filter(Boolean).join('\n').slice(0, 400), url: parts[0].url };
}

/** Kurz-Kennung des Trainings: ändert sie sich nach der Morgen-Nachricht, sagt die App Bescheid. */
export const daySig = (day) => [day.type, day.title, day.workout || '', (day.items || []).some((i) => i.kind === 'watch') ? 'lauf' : ''].join('|');

/** Apples/Googles Antwort in einfachen Worten. */
export function pushErrorText(status) {
  if (status === 'none') return 'Es ist kein Handy angemeldet. Tippe auf „Nachrichten einschalten“.';
  const s = Number(status);
  if (s === 404 || s === 410) return 'Die Anmeldung von deinem Handy ist abgelaufen. Tippe auf „Nachrichten einschalten“.';
  if (s === 400 || s === 401 || s === 403) return 'Apple hat die Nachricht abgelehnt. Schalte die Nachrichten neu ein. Hilft das nicht, sag es Claude.';
  if (s === 413) return 'Die Nachricht war zu lang.';
  if (s === 429) return 'Gerade zu viele Nachrichten. Es geht gleich von selbst weiter.';
  if (s >= 500) return 'Der Nachrichten-Dienst hat gerade eine Störung. Der Server versucht es nochmal.';
  return 'Der Nachrichten-Dienst war nicht erreichbar. Der Server versucht es nochmal.';
}
