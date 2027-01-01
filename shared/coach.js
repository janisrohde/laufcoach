import { spotStatus, spotNom } from './followup.js';
// Trainer-Logik: reine Funktionen, keine Datenbank.
// Eingabe: alle Daten (Checks, Läufe, Feedback, manuelle Overrides), Ausgabe: Anpassungen für ein Datum.
import { PLAN, getDay, addDays, diffDays, planWeek, weekInfo, weekday, mondayOf, LAST_WEEK } from './plan.js';

export const AREAS = {
  knie: { label: 'Knie', extras: ['knie', 'huefte'] },
  schienbein: { label: 'Schienbein', extras: ['schienbein', 'wade'] },
  innenknoechel: { label: 'Innenknöchel', extras: ['innenknoechel', 'wade'] },
  aussenknoechel: { label: 'Außenknöchel', extras: ['aussenknoechel', 'wade'] },
  grosszehe: { label: 'Großzehe', extras: ['grosszehe'] },
  wade: { label: 'Wade', extras: ['wade'] },
  huefte: { label: 'Hüfte', extras: ['huefte'] },
  schulter: { label: 'Schulter', extras: ['schulter'] },
  ferse: { label: 'Ferse', extras: ['ferse', 'wade'] },
};

const KEYWORDS = [
  [/knie/i, 'knie'], [/schienbein|shin/i, 'schienbein'], [/au(ß|ss)en\S*\s*\S*\s*kn[öo]chel|kn[öo]chel.{0,40}au(ß|ss)en|umknick|umgeknickt/i, 'aussenknoechel'], [/innen\S*\s*\S*\s*kn[öo]chel|kn[öo]chel.{0,40}innen/i, 'innenknoechel'], [/kn[öo]chel|sprunggelenk/i, 'knoechel'],
  [/gro(ß|ss)\s?zeh|\bzeh(e|en)?\b/i, 'grosszehe'], [/ferse|achill/i, 'ferse'], [/wade/i, 'wade'], [/h[üu]fte|leiste|\bpo\b|ges[äa](ß|ss)/i, 'huefte'], [/schulter|nacken/i, 'schulter'],
];

/** Stelle(n) und Seite aus Freitext lesen, z. B. „rechtes Knie gezwickt“. */
export function parseNote(text = '') {
  const areas = [];
  for (const [re, a] of KEYWORDS) {
    if (!re.test(text) || areas.includes(a)) continue;
    if (a === 'knoechel') { if (!areas.includes('aussenknoechel') && !areas.includes('innenknoechel')) areas.push('innenknoechel'); continue; }
    areas.push(a);
  }
  let side = null;
  if (/\brecht(e|es|en|er|em|s)?\b/i.test(text)) side = 'rechte';
  else if (/\blink(e|es|en|er|em|s)?\b/i.test(text)) side = 'linke';
  return { areas, side };
}

const NOT_SICK = /(nicht|kein\S*)\s+(mehr\s+)?(krank|erkältet|fieber|grippe|halsschmerz\S*|husten)|(fieber|grippe|erkältung|halsschmerz\S*)\s+(ist|sind)\s+(wieder\s+)?weg/i;
/** Deutlicher Schmerz im Text: 'bone' (Punkt am Knochen), 'limp' (Hinken), 'pain' (5 bis 10 von 10) oder null. */
export function painNote(text = '') {
  const t = String(text);
  const hurts = /\bweh|schmerz|stich|stech/i.test(t) && !/(nicht|nichts|kein\S*)\s+(mehr\s+)?(weh|schmerz)/i.test(t);
  if (hurts && /knochen/i.test(t) && /punkt|stelle|drück/i.test(t) && !/(etwas|bisschen|leicht)\s+weh/i.test(t)) return 'bone';
  if (/\b(hink|humpel)\S*/i.test(t) && !/(nicht|kein\S*)\s+(mehr\s+)?(am\s+|beim\s+)?(hink|humpel)|\b(hink|humpel)\S*\s+(\S+\s+)?nicht/i.test(t)) return 'limp';
  if (hurts && /(?<![\d,.])([5-9]|10)\s*(von|\/|aus)\s*10\b/i.test(t)) return 'pain';
  return null;
}
const NO_PAIN = /(nicht|nichts|kein\S*)\s+(mehr\s+)?(weh|schmerz|zwick)|(schmerz|zwick)\S*\s+(\S+\s+)?nicht\b|(?<!nicht )wieder (gut|weg|okay)/i;
/** Text ohne die Teile, in denen steht, dass etwas NICHT (mehr) wehtut. */
export const painText = (text = '') => String(text).split(/[.!?;,\n]|\baber\b/i).filter((c) => !NO_PAIN.test(c)).join(' , ');
/** Starker Schmerz ohne Zahl: „schmerzt stark“, „tut richtig weh“. Dann wenigstens leichter trainieren, bis der Coach antwortet. */
export function strongPain(text = '') {
  const s = '(stark|richtig|sehr|heftig|extrem|krass|mega|voll|schlimm)\\S*';
  return new RegExp(`${s}\\s+(\\S+\\s+)?(weh|schmerz)|schmerz\\S*\\s+(\\S+\\s+){0,2}${s}|\\bweh\\S*\\s+${s}`, 'i').test(painText(text)) && !/nicht\s+(so\s+)?(stark|sehr|richtig|schlimm|heftig)/i.test(text);
}
/** „Ich kann laufen“, „alles normal“, „bin wieder fit“, „keine Pause“ … */
export function isOkNote(text = '') {
  const t = String(text);
  if (painNote(t)) return false;
  if (/nicht\s+(mehr\s+)?(normal|gut|ok|fit|gesund)|kann\s+nicht|nicht\s+weg/i.test(t) && !/keine\s+pause/i.test(t)) return false;
  return NOT_SICK.test(t) || /kann\s+(wieder\s+|ganz\s+)?(normal\s+)?laufen|alles\s+(ist\s+)?(wieder\s+)?(ganz\s+)?(normal|gut|ok|okay|fit)|keine\s+pause|mir\s+geht'?s?\s+(es\s+)?((heute|jetzt|wieder|ganz|schon)\s+){0,3}gut|\bbin\s+((jetzt|wieder|ganz|heute)\s+){0,3}(fit|gesund)|(schmerz|es)\s+(ist\s+)?weg|tut\s+nicht(s)?\s+(mehr\s+)?weh|training\s+(heute\s+)?wieder\s+rein|mach\S*\s+(\S+\s+){0,3}wieder\s+rein/i.test(t);
}
/** Janis will HEUTE selbst Pause. „Keine Pause“ und andere Tage („morgen“, „am Freitag“) zählen nicht, das regelt der Coach. */
export function wantsPause(text = '') {
  const t = String(text);
  if (/kein(e)?\s+pause/i.test(t)) return false;
  if (!/\bheute\b/i.test(t) && /\b(über)?morgen\b|\b(mon|diens|donners|frei|sams|sonn)tags?\b|\bmittwochs?\b|nächste\s+woche/i.test(t)) return false;
  return /(will|möchte|brauch\S*|mach\S*|lieber|nehm\S*)\s+(\S+\s+){0,3}(pause|ruhetag)\b|(will|möchte|kann)\s+(heute\s+)?nicht\s+laufen|\bkein\s+training\b/i.test(t);
}
/** „Bin wieder fit“ nach einem Krank-Eintrag hebt ihn auf, auch für die Tage danach (nicht für Tage davor). */
export function fitAfter(notes, row) {
  return (notes || []).some((n) => isOkNote(n.text) && n.date <= row.date && !!n.created_at && !!row.created_at && n.created_at > row.created_at);
}
/** Krank laut Nachricht. */
export function isSickNote(text = '') {
  const t = String(text);
  if (NOT_SICK.test(t)) return false;
  return /\b(bin|fühl\S*\s+mich|werde)\s+(\S+\s+){0,2}(krank|erkältet)|\bhab\S*\s+(mich\s+)?(\S+\s+)?(erkältet|corona)|\bfieber\b|\bgrippe\b|\berkältung\b|halsschmerz|magen-?darm|\bkotz\S*|übergeben/i.test(t);
}

const sideWord = (s) => (s === 'rechts' || s === 'rechte' ? 'rechte' : s === 'links' || s === 'linke' ? 'linke' : null);
const fmtDate = (s) => `${+s.slice(8, 10)}.${+s.slice(5, 7)}.`;
const kindOf = (w) => (PLAN.workouts[w] ? PLAN.workouts[w].kind : null);

/** Ampel aus einem Morgen-Check. */
export function checkColor(c) {
  if (!c) return null;
  const max = Math.max(c.squat ?? 0, c.shin ?? 0, c.hop ?? 0);
  if (c.bone || c.limp || max >= 5) return 'rot';
  if (max >= 3) return 'gelb';
  return 'gruen';
}

/** Ampel aus einem eingetragenen Lauf. Schmerz, der schnell weg war, macht den Lauf nicht gelb. */
export function runColor(r) {
  if (!r || r.pain == null) return 'gruen';
  const gone = r.pain_gone === 'schnell';
  if (r.pain >= 5) return 'rot';
  if (r.pain >= 3 && !gone) return 'gelb';
  if (r.pain >= 3 && r.pain_when === 'ende' && !gone) return 'gelb';
  return 'gruen';
}

const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;

const LONG_KM = [9, 9.5, 10, 11, 12, 13, 14];
/** Läufe bis `date`, ergänzt um die geplanten Läufe ab heute (nur für km-Grenzen an Tagen, die noch kommen). */
function withPlanned(date, data, runs) {
  const today = data.today;
  if (!today || date <= today || data.simulated) return runs;
  const sim = (data.simCache ||= { upto: today, runs: [] });
  for (; sim.upto < date; sim.upto = addDays(sim.upto, 1)) {
    const d = sim.upto;
    const man = (data.manual || []).filter((m) => m.date === d);
    const last = (f) => man.filter((m) => m.field === f).pop()?.value;
    if (runs.some((r) => r.date === d) || last('pause') === '1') continue;
    const add = last('addRun');
    let w = last('workout') || (last('moved') ? add : plannedRun(d, data.shifts) || add);
    if (!w || !PLAN.workouts[w]) continue;
    let km = null;
    if (kindOf(w) === 'long' && !last('workout')) { const o = adjust(d, { ...data, runs: [...runs, ...sim.runs], simulated: true }).overrides; w = o.workout || w; km = o.limitKm; }
    sim.runs.push({ date: d, workout: w, distance_m: (PLAN.workouts[w]?.km || km || 7) * 1000, planned: true });
  }
  return [...runs, ...sim.runs.filter((r) => r.date < date)];
}

const longName = (km) => `Lang ${String(km).replace('.', ',')} km`;
const floorLong = (km) => LONG_KM.filter((k) => k <= km).pop() || 9;

/** VDOT nach Daniels/Gilbert aus Zeit (s) und Strecke (m). */
export function vdot(seconds, meters = 5000) {
  const t = seconds / 60;
  const v = meters / t;
  const vo2 = -4.6 + 0.182258 * v + 0.000104 * v * v;
  const pct = 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t);
  return vo2 / pct;
}
function paceFor(vd, frac) {
  const vo2 = vd * frac;
  const a = 0.000104, b = 0.182258, c = -(vo2 + 4.6);
  const v = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a); // m/min
  return fmtPace(60000 / v);
}
export function zonesFromVdot(vd) {
  return {
    vdot: Math.round(vd * 10) / 10,
    locker: `${paceFor(vd, 0.74)}–${paceFor(vd, 0.62)}`,
    zuegig: `${paceFor(vd, 0.84)}–${paceFor(vd, 0.8)}`,
    schwelle: `${paceFor(vd, 0.9)}–${paceFor(vd, 0.86)}`,
    schnell: `${paceFor(vd, 1.0)}–${paceFor(vd, 0.96)}`,
  };
}
export const parseTime = (s) => {
  if (s == null || s === '') return null;
  const p = String(s).split(':').map(Number);
  if (p.some(Number.isNaN)) return null;
  return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : p[0];
};
/** Erst runden, dann teilen: sonst wird aus 239,8 s „3:60“. */
function fmtPace(sec) { const s = Math.round(sec); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }

/** Tempo-Werte aus dem letzten 5-km-Test: { schwelle, schnell } oder null. */
function zonesFromTest(runs) {
  const t = runs.filter((r) => r.test_value && PLAN.workouts[r.workout]?.test === '5k').pop();
  const sec = t && parseTime(t.test_value);
  if (!sec || sec <= 600 || sec >= 3600) return null;
  const { schwelle, schnell } = zonesFromVdot(vdot(sec));
  return { schwelle, schnell };
}

/** Geplanter (unangepasster) Lauf an einem Datum. */
/** Art und Lauf laut Plan, ohne Anpassungen. Der Plan ist fest, darum je Tag nur einmal rechnen (sonst wird die Serie jeden Monat langsamer). */
const baseCache = new Map();
export function baseDay(d, shifts) {
  const sh = shifts && shifts.length ? shifts : null;
  const key = sh ? `${d}|${sh.map((x) => `${x.from_date}:${x.days}`).join()}` : d;
  let x = baseCache.get(key);
  if (!x) {
    const g = getDay(d, sh ? { shifts: sh } : {});
    x = Object.freeze({ type: g.type, workout: g.workout });
    if (baseCache.size > 2000) baseCache.clear();
    baseCache.set(key, x);
  }
  return x;
}
const plannedRun = (d, shifts) => { const x = baseDay(d, shifts); return x.type === 'run' ? x.workout : null; };

/**
 * Hauptfunktion: Anpassungen für `date`.
 * data: { checks:[{date,squat,shin,hop,bone,limp,sick,rhr}], runs:[...], feedback:[{date,ex_id,value}], manual:[{date,field,value,reason}] }
 * Rückgabe: { ampel, overrides:{...}, messages:[{type,text}] }
 */
export function adjust(date, data = {}) {
  const checks = [...(data.checks || [])].sort((a, b) => a.date.localeCompare(b.date));
  const runs = [...(data.runs || [])].sort((a, b) => a.date.localeCompare(b.date) || (a.id || 0) - (b.id || 0));
  const feedback = data.feedback || [];
  const ov = { reasons: [] };
  const messages = [];
  // Verschobene Läufe zählen mit: „moved“ = heute kein Lauf, „addRun“ = heute dieser Lauf
  const manToday = (data.manual || []).filter((x) => x.date === date);
  const movedAway = manToday.some((m) => m.field === 'moved');
  const addedRun = [...manToday].reverse().find((m) => m.field === 'addRun' && PLAN.workouts[m.value])?.value || null;
  const planned = movedAway ? addedRun : plannedRun(date, data.shifts) || addedRun;
  const baseType = baseDay(date, data.shifts).type;
  const addedSession = manToday.some((m) => m.field === 'addSession');
  // Echter Tagestyp nach Verschieben: weg verschoben = frei, Lauf/Kraft dazu = Lauf/Kraft
  const effType = planned ? 'run' : movedAway ? (addedSession ? 'strength' : 'rest') : addedSession && baseType === 'rest' ? 'strength' : baseType;
  const plannedKind = kindOf(planned);
  const past = (arr, days) => arr.filter((x) => x.date <= date && diffDays(date, x.date) <= days);

  // ---------- 1. Ampel ----------
  const todayCheck = checks.find((c) => c.date === date);
  const recentChecks = past(checks, 14);
  const recentRuns = past(runs, 2).filter((r) => r.date < date || r.date === date);
  let ampel = 'gruen';
  let why = null;

  // Grundsatz: anpassen statt absagen. Abgesagt wird nur bei echtem Grund
  // (krank, Schmerz ≥ 5, Hinken, Punkt am Knochen – frisch gemeldet) oder wenn Janis selbst Pause will.
  // Schreibt Janis danach „kann laufen“ / „alles normal“, gilt das: dann nur leichter.
  const notes = (data.athleteNotes || []).filter((n) => n.date <= date && diffDays(date, n.date) <= 2);
  const okAfter = (d, at) => notes.some((n) => isOkNote(n.text) && (n.date > d || (n.date === d && (!at || !n.created_at || n.created_at > at))));
  const todayNotes = notes.filter((n) => n.date === date);
  const lastNoteOf = (fn) => [...todayNotes].reverse().find((n) => fn(n.text) || isOkNote(n.text));
  const wantsPauseNote = lastNoteOf(wantsPause);
  const sickNote = lastNoteOf(isSickNote);
  const wantsPauseToday = !!wantsPauseNote && wantsPause(wantsPauseNote.text);
  const sickToday = !!sickNote && isSickNote(sickNote.text);

  const lastBone = [...past(checks, 30)].reverse().find((c) => c.bone);
  const lastRed = [...recentChecks].reverse().find((c) => checkColor(c) === 'rot');
  const lastRedRun = [...past(runs, 14)].reverse().find((r) => runColor(r) === 'rot');
  const redDate = [lastRed?.date, lastRedRun?.date].filter(Boolean).sort().pop();

  // Frischer roter Check (heute, sonst gestern) oder roter Lauf gestern/heute = echter Grund
  const freshCheck = todayCheck || [...past(checks, 1)].reverse()[0];
  const freshRun = [...past(runs, 1)].reverse().find((r) => runColor(r) === 'rot' && r.pain_gone !== 'schnell');
  const newerCheckAfterRun = freshRun && checks.some((c) => c.date > freshRun.date && c.date <= date && checkColor(c) !== 'rot');
  let hard = null;
  if (freshCheck && checkColor(freshCheck) === 'rot' && !okAfter(freshCheck.date, freshCheck.created_at)) {
    hard = freshCheck.bone ? `ein Punkt am Knochen wehtut (Check vom ${fmtDate(freshCheck.date)})`
      : freshCheck.limp ? `du gehinkt hast (Check vom ${fmtDate(freshCheck.date)})`
        : `der Check vom ${fmtDate(freshCheck.date)} Schmerz 5 oder mehr hatte`;
  } else if (freshRun && !newerCheckAfterRun && !okAfter(freshRun.date, freshRun.created_at)) {
    hard = `beim Lauf am ${fmtDate(freshRun.date)} Schmerz ${freshRun.pain} war`;
  }

  // Schmerz ≥ 5, Hinken oder Knochenpunkt als Nachricht (heute oder gestern) zählt wie ein roter Check
  const badNote = [...notes].reverse().find((n) => diffDays(date, n.date) <= 1 && painNote(n.text));
  const checkAfterNote = badNote && checks.some((c) => c.date > badNote.date && c.date <= date && checkColor(c) !== 'rot');
  if (!hard && badNote && !checkAfterNote && !okAfter(badNote.date, badNote.created_at)) {
    const k = painNote(badNote.text);
    hard = k === 'bone' ? 'du geschrieben hast, dass ein Punkt am Knochen wehtut' : k === 'limp' ? 'du geschrieben hast, dass du hinkst' : 'du Schmerz 5 oder mehr gemeldet hast';
    if (k === 'bone') ov.bone = true;
  }
  // Knochenpunkt: nicht laufen, bis ein Check ohne Knochenschmerz oder „kann laufen“ da ist (höchstens 7 Tage)
  if (!hard && lastBone && diffDays(date, lastBone.date) < 7 && !checks.some((c) => c.date > lastBone.date && c.date <= date && !c.bone)
    && !(data.athleteNotes || []).some((n) => n.date <= date && isOkNote(n.text) && (n.date > lastBone.date || (n.date === lastBone.date && (!lastBone.created_at || !n.created_at || n.created_at > lastBone.created_at))))) {
    hard = `am ${fmtDate(lastBone.date)} ein Punkt am Knochen wehtat. Mach den Morgen-Check: Tut Drücken nicht mehr weh, geht es locker weiter`;
  }

  // Nach einem Knochenpunkt: 7 Tage (und bis 5 Checks ohne Knochenschmerz) nur leicht – nicht absagen
  const okAfterBone = lastBone ? checks.filter((c) => c.date > lastBone.date && c.date <= date && !c.bone).length : 0;
  const boneRecent = lastBone && (diffDays(date, lastBone.date) < 7 || okAfterBone < 5) && diffDays(date, lastBone.date) <= 21;
  if (hard) {
    ampel = 'rot';
    why = hard;
  } else if (boneRecent) {
    ampel = 'gelb';
    why = `am ${fmtDate(lastBone.date)} ein Punkt am Knochen wehtat. Bis 7 Tage um sind und 5 Checks ohne Knochenschmerz da sind (bisher ${okAfterBone}), läufst du nur locker`;
  } else if (redDate) {
    // Nach Rot: leichter, bis 2 Check-Tage nach dem roten Tag grün sind
    const greenAfter = checks.filter((c) => c.date > redDate && c.date <= date && checkColor(c) === 'gruen').length;
    if (greenAfter < 2) {
      ampel = 'gelb';
      why = `es am ${fmtDate(redDate)} rot war (Schmerz 5 oder mehr). Bis 2 Morgen-Checks grün sind (${greenAfter} von 2), läufst du nur locker`;
    }
  }
  if (lastBone && diffDays(date, lastBone.date) <= 7) {
    ov.bone = true;
    messages.push({ type: 'warn', text: `Punkt am Knochen: Drück ${effType === 'run' ? 'vor dem Lauf ' : ''}mit dem Finger auf die Stelle. Tut ein Punkt richtig weh, ${effType === 'run' ? 'lauf heute nicht' : 'lass Laufen und Sprünge weg'} und sag es deinen Eltern – das sollte sich ein Arzt anschauen.` });
  }
  const strong = [...notes].reverse().find((n) => diffDays(date, n.date) <= 1 && strongPain(n.text) && !okAfter(n.date, n.created_at));
  if (ampel === 'gruen' && strong) { ampel = 'gelb'; why = 'du starken Schmerz gemeldet hast. Tut es beim Training mehr als 3 von 10 weh, hör auf'; }
  if (ampel === 'gruen') {
    const c = freshCheck;
    const col = checkColor(c);
    if (col === 'gelb' || col === 'rot') { ampel = 'gelb'; why = `der Morgen-Check ${c.date === date ? 'heute' : 'gestern'} ${col === 'rot' ? 'Schmerz zeigte, du aber laufen kannst' : 'gelb war (Schmerz 3–4)'}`; }
    const r = [...recentRuns].reverse().find((x) => runColor(x) !== 'gruen' && x.date < date);
    if (ampel === 'gruen' && r && runColor(r) === 'gelb' && diffDays(date, r.date) <= 2) {
      ampel = 'gelb'; why = `nach dem Lauf am ${fmtDate(r.date)} Schmerz ${r.pain} war und nicht schnell wegging`;
    }
    const rhrAll = [...past(checks, 30).filter((x) => x.rhr).map((x) => ({ date: x.date, v: x.rhr })), ...(data.wellness || []).filter((w) => w.rhr && w.date <= date && diffDays(date, w.date) <= 30).map((w) => ({ date: w.date, v: w.rhr }))];
    if (ampel === 'gruen' && rhrAll.length >= 7) {
      const sorted = rhrAll.map((x) => x.v).sort((a, b) => a - b);
      const base = sorted[Math.floor(sorted.length / 2)];
      const todayRhr = rhrAll.filter((x) => x.date === date).map((x) => x.v).pop();
      const last5 = rhrAll.filter((x) => diffDays(date, x.date) <= 4).map((x) => x.v);
      if ((todayRhr && todayRhr >= base + 7) || last5.filter((v) => v >= base + 5).length >= 3) {
        ampel = 'gelb'; why = `dein Ruhepuls höher ist als sonst (normal ${base}). Du bist vielleicht müde oder wirst krank`;
      }
    }
    // Schlaf und HRV (wenn vorhanden): 1 Signal = kein Tempo, 2 Signale = gelb
    const w = (data.wellness || []).find((x) => x.date === date);
    const sig = [];
    if (w?.sleep_min && w.sleep_min < 420) sig.push(`nur ${Math.floor(w.sleep_min / 60)} h ${w.sleep_min % 60} min geschlafen`);
    if (w?.hrv && w?.hrv_base && w.hrv < w.hrv_base * 0.85) sig.push('deine Erholung (HRV) niedrig ist');
    if (ampel === 'gruen' && sig.length >= 2) { ampel = 'gelb'; why = `du ${sig.join(' und ')}`; }
    else if (sig.length === 1) ov.lowSleep = sig[0];
    const sleep7 = (data.wellness || []).filter((x) => x.sleep_min && x.date <= date && diffDays(date, x.date) < 7).map((x) => x.sleep_min);
    if (sleep7.length >= 4 && avg(sleep7) < 480) messages.push({ type: 'info', text: `Du schläfst im Schnitt ${(avg(sleep7) / 60).toFixed(1)} h. Mit 14 brauchst du 8–10 h – Schlaf macht dich schneller und schützt vor Verletzungen.` });
  }
  // krank
  const sick = [...past(checks, 3)].reverse().find((c) => c.sick);
  const pauseRow = manToday.filter((m) => m.field === 'pause').pop();
  // „Bin wieder fit“ nach dem Eintrag hebt die Krank-Pause an diesem Tag auf
  const sickPause = pauseRow?.value === '1' && /krank/i.test(pauseRow.reason || '') && !okAfter(date, pauseRow.created_at || '9') && !fitAfter((data.athleteNotes || []), pauseRow);
  const sickNow = (sick && diffDays(date, sick.date) <= 1 && !okAfter(sick.date, sick.created_at)) || sickToday || sickPause;
  if (sickNow) { ov.sick = true; ampel = 'rot'; why = 'du krank bist – erst wenn du 1 Tag ohne Beschwerden bist, wieder locker laufen'; }
  if (wantsPauseToday) { ampel = 'rot'; why = 'du heute Pause willst. Das ist okay'; }

  if (ampel === 'rot') {
    ov.pause = true;
    ov.noJumps = true;
    ov.level1 = true;
    ov.runNote = ov.sick ? 'Du bist krank. Heute kein Training: ausruhen, trinken, schlafen.' : 'Heute nicht laufen. Oberkörper und Bauch darfst du trainieren.';
    ov.reasons.push(`Heute angepasst, weil ${why}.`);
  } else if (ampel === 'gelb') {
    ov.noJumps = true;
    ov.level1 = true;
    if (planned) {
      if (plannedKind === 'tempo' || /Check/.test(planned)) ov.workout = 'Locker (frei)';
      ov.runNote = plannedKind === 'long' && redDate && diffDays(date, redDate) <= 21
        ? 'Lauf flach und locker. Halte den Puls unter 158.'
        : 'Lauf heute ein Drittel kürzer als sonst. Lauf flach. Halte den Puls unter 158.';
      ov.watch = { ...ov.watch, hrMax: 158 };
    }
    // Nur sagen, was für HEUTE gilt: an Lauftagen der Lauf-Hinweis, an Kraft-Tagen nur „leichter, ohne Sprünge“
    const todayType = effType;
    const whyToday = todayType === 'run' ? why : why.replace(/, läufst du nur locker$/, ', sind Laufen und Kraft nur leicht');
    ov.reasons.push(todayType === 'run' ? `Heute angepasst, weil ${whyToday}.`
      : todayType === 'strength' ? `Heute leichter und ohne Sprünge, weil ${whyToday}.`
        : `Achtung, weil ${whyToday}.`);
  }

  // Hinweis vom Coach darf den Sicherheits-Hinweis nie ersetzen: Rot bleibt, bei Gelb kommt er dazu
  const safeNote = ampel === 'gelb' && planned ? ov.runNote : null;
  const setNote = (t) => { if (ampel !== 'rot') ov.runNote = safeNote ? `${t} Wichtig bleibt: ${safeNote}` : t; };

  if (ampel === 'gruen' && ov.lowSleep && planned && plannedKind === 'tempo') {
    ov.workout = 'Locker (frei)';
    ov.reasons.push(`Heute locker statt Tempo, weil du ${ov.lowSleep} hast.`);
  }
  delete ov.lowSleep;

  // ---------- 2a. Rückkehr nach Krankheit oder langer Lauf-Pause ----------
  const known = withPlanned(date, data, runs).filter((r) => r.date < date);
  const lastRun = known.reduce((m, r) => (r.date > m ? r.date : m), '');
  const lastSick = [
    ...checks.filter((c) => c.sick).map((c) => c.date),
    ...(data.athleteNotes || []).filter((n) => isSickNote(n.text)).map((n) => n.date),
    ...(data.manual || []).filter((m) => m.field === 'pause' && m.value === '1' && /krank/i.test(m.reason || '')).map((m) => m.date),
  ].filter((d) => d < date && diffDays(date, d) <= 14).sort().pop();
  const gap = lastRun ? diffDays(date, lastRun) : 0;
  const afterSick = !!lastSick && lastRun <= lastSick;
  if (ampel !== 'rot' && planned && plannedKind !== 'easy' && !ov.workout && (afterSick || gap >= 10)) {
    ov.workout = 'Locker (frei)';
    ov.runNote = `Erster Lauf nach ${afterSick ? 'der Krankheit' : 'der langen Pause'}: ganz locker, höchstens 5 km. Geht es dir dabei nicht gut, geh nach Hause.`;
    ov.watch = { ...ov.watch, maxKm: 5 };
    ov.kmLimited = `Heute nur locker, weil es der erste Lauf nach ${afterSick ? 'deiner Krankheit' : `${gap} Tagen Pause`} ist.`;
    ov.reasons.push(ov.kmLimited);
  }

  // ---------- 2b. Langer Lauf: die strengste Grenze gilt ----------
  if (planned && plannedKind === 'long' && !ov.workout && ampel !== 'rot') {
    const planKm = PLAN.workouts[planned].km;
    let km = planKm; let reason = null;
    const limit = (max, text) => { if (max < km) { km = max; reason = text; } };
    const monCheck = checks.find((c) => c.date === mondayOf(date));
    const prevSun = addDays(date, -7);
    const prevPlanned = planWeek(prevSun) >= 1 ? plannedRun(prevSun, data.shifts) : null;
    const prevLongRun = runs.find((r) => r.date === prevSun && kindOf(r.workout) === 'long');
    const prevKm = prevLongRun ? PLAN.workouts[prevLongRun.workout].km : prevPlanned && kindOf(prevPlanned) === 'long' ? PLAN.workouts[prevPlanned].km : null;
    if (monCheck && monCheck.squat > 2 && prevKm) limit(prevKm, `Langer Lauf bleibt bei ${String(prevKm).replace('.', ',')} km, weil die Hocke am Montag nicht grün war.`);
    const longest = (days) => { const a = known.filter((r) => r.distance_m && diffDays(date, r.date) <= days).map((r) => r.distance_m / 1000); return a.length ? Math.max(...a) : null; };
    const deKm = (x) => x.toFixed(1).replace('.', ',');
    const l30 = longest(30); const l20 = longest(20);
    if (l30) limit(l30 * 1.1, `Dein längster Lauf in 30 Tagen war ${deKm(l30)} km. Du darfst nur 10 % länger laufen.`);
    if (l20) limit(l20 * 1.15, `Dein längster Lauf in den letzten 3 Wochen war ${deKm(l20)} km. Darum steigerst du in kleinen Schritten.`);
    else if (l30) limit(l30 * 0.7, 'Du bist länger nicht gelaufen. Darum startest du kürzer.');
    if (redDate && diffDays(date, redDate) <= 21 && !known.some((r) => r.date > redDate && kindOf(r.workout) === 'long')) {
      const boneCase = lastBone && lastBone.date >= redDate;
      limit(boneCase ? planKm / 2 : (planKm * 2) / 3, `Erster langer Lauf nach der Pause: nur ${boneCase ? 'die Hälfte' : '2/3'} so lang.`);
    } else if (ampel === 'gelb') limit((planKm * 2) / 3, 'Heute ein Drittel kürzer als geplant.');
    if (km < planKm) {
      if (km >= LONG_KM[0] - 0.5) { km = floorLong(Math.max(km, LONG_KM[0])); ov.workout = longName(km); } else { km = Math.max(3, Math.round(km)); // runden, sonst kommt man nie zurück auf 9 km
        ov.watch = { ...ov.watch, maxKm: km };
        ov.workout = 'Locker (frei)'; ov.runNote = `Lauf heute locker ${km} km, nicht mehr.${ampel === 'gelb' ? ' Lauf flach. Halte den Puls unter 158.' : ''}`; }
      ov.limitKm = km;
      ov.kmLimited = `${reason} Darum heute ${String(km).replace('.', ',')} km.`;
      ov.reasons.push(ov.kmLimited);
    }
  }

  // ---------- 3. Puls zu hoch bei locker/lang ----------
  const easyRuns = runs.filter((r) => r.date < date && ['easy', 'long'].includes(kindOf(r.workout)) && r.hr_avg);
  const lastEasy = runs.filter((r) => r.date < date && ['easy', 'long'].includes(kindOf(r.workout)) && (r.distance_m || 0) > 3000).pop();
  // Ohne Puls gibt es nur das Tempo als Hinweis. Ein alter Puls-Wert gilt dann nicht mehr als „letzter Lauf“.
  const noPulse = !!lastEasy && !lastEasy.hr_avg;
  const lastPace = noPulse && lastEasy.duration_s ? lastEasy.duration_s / (lastEasy.distance_m / 1000) : null;
  if (lastPace && lastPace < 345 && diffDays(date, lastEasy.date) <= 7) messages.push({ type: 'info', text: `Dein letzter lockerer Lauf war schnell (${fmtPace(lastPace)} min pro km), der Puls fehlt. Locker heißt: Du kannst ganze Sätze reden.` });
  const lastTwo = noPulse ? [] : easyRuns.slice(-2);
  if (lastTwo.length && lastTwo[lastTwo.length - 1].hr_avg > 164 && diffDays(date, lastTwo[lastTwo.length - 1].date) <= 7) {
    if (lastTwo.length === 2 && lastTwo.every((r) => r.hr_avg > 164)) {
      messages.push({ type: 'warn', text: `Zweimal hintereinander zu schnell (Puls im Schnitt ${lastTwo.map((r) => r.hr_avg).join(' und ')}). Locker heißt: Du kannst noch reden. Geh bergauf und starte langsamer. Nur so wird deine Ausdauer besser.` });
    } else {
      messages.push({ type: 'info', text: `Dein letzter lockerer Lauf war etwas zu schnell (Puls im Schnitt ${lastTwo[lastTwo.length - 1].hr_avg}). Geh nächstes Mal bergauf.` });
    }
  }

  // ---------- 4./5. Tempo-Läufe ----------
  const tempoRuns = runs.filter((r) => r.date < date && kindOf(r.workout) === 'tempo');
  const lastTempo = tempoRuns[tempoRuns.length - 1];
  if (ampel !== 'rot' && planned && plannedKind === 'tempo' && !ov.workout && lastTempo && diffDays(date, lastTempo.date) <= 21 && ((lastTempo.rpe ?? 0) >= 9 || ((lastTempo.pain ?? 0) >= 3 && lastTempo.pain_gone !== 'schnell'))) {
    const reps = PLAN.workouts[planned].reps;
    if (reps > 1) {
      ov.watch = { ...ov.watch, dropRep: 1 };
      ov.runNote = `Heute ein schnelles Stück weniger: Drück nach ${reps - 1} Stücken Stopp und lauf aus.`;
      ov.reasons.push(`Heute ein schnelles Stück weniger, weil der letzte Tempo-Lauf ${lastTempo.rpe >= 9 ? `sehr hart war (Gefühl ${lastTempo.rpe})` : `wehgetan hat (Schmerz ${lastTempo.pain})`}.`);
    }
  }
  const lt2 = tempoRuns.slice(-2);
  if (lt2.length === 2 && lt2.every((r) => r.rpe != null && r.rpe <= 5 && runColor(r) === 'gruen') && ampel === 'gruen' && diffDays(date, lt2[1].date) <= 7) {
    messages.push({ type: 'good', text: 'Stark! Die letzten zwei Tempo-Läufe waren leicht. Nächste Woche darfst du das letzte Stück etwas schneller laufen.' });
  }

  // ---------- 7. Tests ----------
  const tests = runs.filter((r) => r.date <= date && r.test_value && PLAN.workouts[r.workout]?.test);
  const hrp = tests.filter((r) => PLAN.workouts[r.workout].test === 'hrpace');
  if (hrp.length && diffDays(date, hrp[hrp.length - 1].date) <= 7) {
    const cur = parseTime(hrp[hrp.length - 1].test_value);
    const prev = hrp.length > 1 ? parseTime(hrp[hrp.length - 2].test_value) : null;
    if (cur && prev) {
      messages.push(cur < prev
        ? { type: 'good', text: `Deine Ausdauer wird besser (${fmtPace(prev)} → ${fmtPace(cur)} bei gleichem Puls).` }
        : { type: 'info', text: `Puls-Pace-Check: ${fmtPace(prev)} → ${fmtPace(cur)}. Gleich oder langsamer ist okay – Müdigkeit, Wind oder Kälte machen viel aus.` });
    } else if (cur) messages.push({ type: 'info', text: `Puls-Pace-Check gespeichert: ${fmtPace(cur)} min/km bei Puls 158–162. ${planWeek(date) < 8 ? 'In Woche 8 vergleichen wir.' : 'Das ist dein Startwert.'}` });
  }
  const thr = tests.filter((r) => PLAN.workouts[r.workout].test === 'threshold').pop();
  if (thr && diffDays(date, thr.date) <= 7) {
    const hr = Number(thr.test_value);
    if (hr <= 176 && (thr.rpe ?? 10) <= 7) messages.push({ type: 'good', text: `Schwellen-Check: Puls ${hr} am Ende, und es ging leicht. Du bist wohl fitter als gedacht. Nach dem 5-km-Test bekommst du neue Tempo-Werte.` });
    else if (hr >= 185) messages.push({ type: 'info', text: `Schwellen-Check: Puls ${hr} – das war etwas zu schnell. Deine Werte bleiben gleich.` });
    else if (hr) messages.push({ type: 'info', text: `Schwellen-Check: Puls ${hr} – passt genau zu deinen Werten.` });
  }
  const t5 = tests.filter((r) => PLAN.workouts[r.workout].test === '5k').pop();
  if (t5) {
    const sec = parseTime(t5.test_value);
    if (sec && sec > 600 && sec < 3600) {
      const z = zonesFromVdot(vdot(sec));
      messages.push({ type: 'good', zones: z, text: `5-km-Test: ${t5.test_value} → Fitness-Wert (VDOT) ${z.vdot}. Dein neues Tempo in min pro km: locker ${z.locker}, zügig ${z.zuegig}, Schwelle ${z.schwelle}, schnell ${z.schnell}.` });
    }
  }

  // Neue Tempo-Werte aus dem 5-km-Test gelten in Teil 2 für Text und Uhr (nur Läufe vor heute zählen)
  const z5 = zonesFromTest(runs.filter((r) => r.date < date));
  if (z5) ov.watch = { ...ov.watch, zones: z5 };

  // ---------- Schwachstellen → gezieltes Krafttraining ----------
  const status = spotStatus(date, weakSpots(date, runs, checks, data.athleteNotes || [], data.spotChecks || []), data.spotChecks || []);
  // „weg“ gemeldet: noch 7 Tage Vorbeugung, dann fällt die Stelle raus
  const focus = status.filter((f) => !(f.closed && f.closedDays > 7));
  const dayType = baseDay(date, data.shifts).type;
  for (const f of status) {
    if (f.worse && ['schienbein', 'knie', 'innenknoechel', 'aussenknoechel', 'wade', 'grosszehe'].includes(f.area) && dayType === 'run' && !ov.pause) {
      ov.runNote = 'Lauf heute nur locker und flach, höchstens 30 min. Tut es beim Laufen mehr als 3 von 10 weh? Dann geh sofort.';
      ov.watch = { ...ov.watch, maxMin: 30, hrMax: 158 };
      ov.reasons.push(`Du hast gesagt, ${spotNom(f.area, f.side)} ist schlimmer geworden. Darum heute vorsichtig.`);
    }
    if (!f.closed && f.since >= 7 && ['gleich', 'schlimmer'].includes(f.lastAnswer)) {
      messages.push({ type: 'warn', text: `${spotNom(f.area, f.side).replace(/^d/, 'D')} ist seit über einer Woche nicht besser. Sag es bitte deinen Eltern. Vielleicht solltest du zum Arzt oder Physio.` });
    }
  }
  if (focus.length) {
    const extras = [];
    for (const f of focus) {
      for (const area of AREAS[f.area].extras) {
        const since = f.first ? diffDays(date, f.first) : 0;
        let level = since >= 14 ? 3 : since >= 7 ? 2 : 1;
        if (ampel === 'rot' || ['gleich', 'schlimmer'].includes(f.lastAnswer)) level = 1;
        if (!extras.find((e) => e.area === area)) extras.push({ area, side: f.side, count: f.count >= 2 && area === f.area ? 2 : 1, level });
      }
    }
    ov.extras = extras.slice(0, 4);
    {
      ov.extraReasons = ov.extraReasons || [];
      ov.extraReasons.push(focus.map((f) => `${spotNom(f.area, f.side).replace(/^d/, 'D')} hat am ${fmtDate(f.last)} gezwickt${f.count > 1 ? ` (${f.count}× in 3 Wochen)` : ''}`).join('. ')
        + '. Darum gibt es heute 1 Satz mehr bei der passenden Übung und höchstens 2 Extra-Übungen – alles ist unten schon eingeplant.');
    }
  }

  // Oberschenkel hat keine Extra-Übungen, aber dort wird nicht gedehnt
  if (painIn(date, { areas: ['oberschenkel'], days: 14, maxPain: 1 }, data)) ov.thighSore = true;

  // Gelb, nach Krankheit oder langer Pause: Ein Wunsch-Lauf darf nur noch leichter machen, nie wieder härter
  const mustEasy = !!ov.workout && kindOf(ov.workout) === 'easy' && ov.limitKm == null;
  const tooHard = (w) => kindOf(w) !== 'easy' && (mustEasy || (ampel === 'gelb' && ov.limitKm != null && (PLAN.workouts[w]?.km || 99) > ov.limitKm));

  // ---------- Plan von Claude (Coach-Routine) ----------
  const isStrengthDay = baseDay(date, data.shifts).type === 'strength';
  for (const c of data.coachPlan || []) {
    let d;
    try { d = typeof c.data === 'string' ? JSON.parse(c.data) : c.data; } catch { continue; }
    if (c.kind === 'focus' && c.date <= date && diffDays(date, c.date) <= (d.days || 7)) {
      ov.extras = ov.extras || [];
      for (const a of d.areas || []) {
        if (AREAS[a.area] || PLAN.extraExercises[a.area]) {
          const ex = ov.extras.find((e) => e.area === a.area);
          if (ex) ex.count = Math.max(ex.count, a.count || 1);
          else ov.extras.push({ area: a.area, side: sideWord(a.side) || null, count: a.count || 1, level: ampel === 'rot' ? 1 : diffDays(date, c.date) >= 7 ? 2 : 1 });
        }
      }
      ov.extras = ov.extras.slice(0, 5);
      if (d.reason) (ov.extraReasons ||= []).push(`Coach: ${d.reason}`);
    }
    if (c.date !== date) continue;
    if (c.kind === 'run') {
      if (d.workout && PLAN.workouts[d.workout] && !tooHard(d.workout)) ov.workout = d.workout;
      if (d.runNote) setNote(d.runNote);
      // Coach darf nur bei echtem Grund absagen, sonst wird es ein leichter Lauf
      if (d.pause && (hard || ov.pause)) ov.pause = true;
      else if (d.pause && planned && !okAfter(date)) {
        if (!d.workout && plannedKind !== 'easy') ov.workout = 'Locker (frei)';
        if (!d.runNote) ov.runNote = 'Lauf heute nur locker und flach, höchstens 30 min. Tut es beim Laufen mehr als 3 von 10 weh? Dann geh nach Hause.';
        ov.watch = { ...ov.watch, maxMin: 30 };
      }
      if (d.reason) ov.reasons.push(`Coach: ${d.reason}`);
    }
    if (c.kind === 'strength') {
      if (d.exShift) ov.exShiftCoach = d.exShift;
      if (d.reason) ov.reasons.push(`Coach: ${d.reason}`);
    }
  }

  // ---------- Übungs-Feedback zu leicht / zu schwer ----------
  const exShift = {};
  const byEx = {};
  for (const f of [...feedback].filter((x) => x.date < date && ['leicht', 'schwer', 'ok'].includes(x.value)).sort((a, b) => a.date.localeCompare(b.date))) (byEx[f.ex_id] ||= []).push(f.value);
  for (const [ex, vals] of Object.entries(byEx)) {
    const last = vals.slice(-2);
    if (vals[vals.length - 1] === 'schwer') exShift[ex] = -1;
    else if (last.length === 2 && last.every((v) => v === 'leicht')) exShift[ex] = 1;
  }
  const exSwap = exerciseSwaps(date, { ...data, runs, checks });
  if (Object.keys(exSwap).length) ov.exSwap = exSwap;
  Object.assign(exShift, ov.exShiftCoach || {});
  delete ov.exShiftCoach;
  if (Object.keys(exShift).length) ov.exShift = exShift;

  // ---------- Manuelle Overrides (Verschieben, Claude) ----------
  // Je Feld gilt nur der neueste Eintrag
  for (const m of manToday.filter((x, i) => !manToday.slice(i + 1).some((y) => y.field === x.field))) {
    if (m.field === 'workout') {
      if (tooHard(m.value)) continue;
      ov.workout = m.value;
      if (ov.kmLimited) { ov.reasons = ov.reasons.filter((r) => r !== ov.kmLimited); if (kindOf(m.value) !== 'easy') { delete ov.runNote; if (ov.watch) delete ov.watch.maxKm; } }
    }
    // „0“ hebt eine Absage nur auf, wenn kein echter Grund da ist (krank, Schmerz ≥ 5, Hinken, Knochen, Pause gewünscht)
    if (m.field === 'pause') {
      if (m.value === '1') { if (sickPause || !/krank/i.test(m.reason || '')) ov.pause = true; else continue; }
      else if (!(hard || sickToday || wantsPauseToday || ampel === 'rot')) ov.pause = false;
    }
    if (m.field === 'moved') ov.moved = true;
    if (m.field === 'addSession') { try { ov.addSession = JSON.parse(m.value); } catch { /* alt */ } }
    if (m.field === 'addRun' && PLAN.workouts[m.value]) ov.addRun = m.value;
    if (m.field === 'runNote') setNote(m.value);
    if (m.field === 'swapTo') ov.swapTo = m.value;
    if (m.field === 'skip') ov.skip = true;
    if (m.reason && !ov.reasons.includes(m.reason)) ov.reasons.push(m.reason);
  }

  delete ov.kmLimited;
  // Verschobener Lauf + Anpassung (z. B. gelb: Tempo → Locker) → angepassten Lauf einsetzen
  if (ov.addRun && addedRun && planned === addedRun && ov.workout && PLAN.workouts[ov.workout]) ov.addRun = ov.workout;
  return { ampel, overrides: ov, messages };
}

export const STOP_DAYS = 14;
/**
 * Neue Übung zurück auf die alte tauschen ({ N1: 'A3' }), wenn
 * a) Janis „tut weh“ gemeldet hat (14 Tage), b) zweimal Daumen runter, c) die Stelle zuletzt wehtat, d) der Coach es will.
 */
export function exerciseSwaps(date, data = {}) {
  const out = {};
  const near = (d, n) => d <= date && diffDays(date, d) <= n;
  for (const ex of PLAN.newExercises || []) {
    const fb = (data.feedback || []).filter((f) => f.ex_id === ex.id && f.date <= date).sort((a, b) => a.date.localeCompare(b.date));
    const thumbs = fb.filter((f) => ['hoch', 'runter'].includes(f.value) && f.date < date).slice(-2);
    const stopped = fb.some((f) => f.value === 'stopp' && f.date < date && near(f.date, STOP_DAYS));
    const g = PLAN.rotation.gate[ex.id];
    const hurt = !!g && painIn(date, g, data);
    const coach = (data.coachPlan || []).some((c) => {
      if (c.kind !== 'strength' || !near(c.date, 28)) return false;
      try { const d = typeof c.data === 'string' ? JSON.parse(c.data) : c.data; return d.exSwap?.[ex.id] === ex.replaces && diffDays(date, c.date) < Math.min(28, Math.max(1, Number(d.days) || 1)); } catch { return false; }
    });
    if (stopped || hurt || coach || (thumbs.length === 2 && thumbs.every((f) => f.value === 'runter'))) out[ex.id] = ex.replaces;
  }
  return out;
}
/** Tat eine der Stellen in den letzten g.days Tagen mehr als g.maxPain weh? Ohne Angabe: keine Beschwerden annehmen. */
function painIn(date, g, data) {
  const near = (d) => d <= date && diffDays(date, d) <= g.days;
  const thigh = (t) => (/oberschenkel/i.test(t) ? ['oberschenkel'] : []);
  const hit = (areas) => areas.some((a) => g.areas.includes(a));
  if ((data.runs || []).some((r) => near(r.date) && (r.pain ?? 0) > g.maxPain && hit([...String(r.pain_where || '').split(',').map((w) => w.trim()), ...parseNote(r.note || '').areas, ...thigh(r.note || '')]))) return true;
  if ((data.checks || []).some((c) => near(c.date) && ((g.areas.includes('knie') && (c.squat ?? 0) > g.maxPain) || (g.areas.includes('schienbein') && ((c.shin ?? 0) > g.maxPain || c.bone))))) return true;
  if ((data.spotChecks || []).some((c) => near(c.date) && c.answer === 'schlimmer' && g.areas.includes(c.area))) return true;
  return (data.athleteNotes || []).some((n) => {
    const t = painText(n.text);
    if (!near(n.date) || !hit([...parseNote(t).areas, ...thigh(t)]) || !/zwick|schmerz|weh|zieh|stech|stich/i.test(t)) return false;
    const m = /(?<![\d,.])(\d|10)\s*(von|\/|aus)\s*10\b/i.exec(t);
    return !m || Number(m[1]) > g.maxPain;
  });
}

/** Stellen, die in den letzten 21 Tagen gezwickt haben (Lauf-Eintrag, Notiz oder Morgen-Check). */
export function weakSpots(date, runs = [], checks = [], notes = [], spotChecks = []) {
  const hits = {};
  const add = (area, side, d) => {
    if (!AREAS[area]) return;
    const h = (hits[area] ||= { area, count: 0, side: null, last: d, first: d });
    h.count++;
    if (side) h.side = side;
    if (d >= h.last) h.last = d;
    if (d < h.first) h.first = d;
  };
  for (const r of runs) {
    if (r.date > date || diffDays(date, r.date) > 21) continue;
    const rText = painText(r.note);
    const fromNote = parseNote(rText);
    const side = sideWord(r.pain_side) || fromNote.side;
    const known = r.pain_where ? String(r.pain_where).split(',').map((w) => w.trim()).filter((w) => AREAS[w]) : [];
    if ((r.pain ?? 0) >= 2 && known.length) for (const w of known) add(w, side, r.date);
    else if (fromNote.areas.length && ((r.pain ?? 0) >= 2 || /zwick|schmerz|weh|zieh|stech|drück|komisch/i.test(rText))) for (const a of fromNote.areas) add(a, side, r.date);
  }
  for (const n of notes) {
    if (n.date > date || diffDays(date, n.date) > 21) continue;
    const nText = painText(n.text);
    const pn = parseNote(nText);
    if (pn.areas.length && /zwick|schmerz|weh|zieh|stech|drück|komisch|instabil|knick|fest|hart|verspann/i.test(nText)) for (const a of pn.areas) add(a, pn.side, n.date);
  }
  for (const c of checks) {
    if (c.date > date || diffDays(date, c.date) > 21) continue;
    if ((c.squat ?? 0) >= 3) add('knie', null, c.date);
    if ((c.shin ?? 0) >= 3) add('schienbein', null, c.date);
  }
  // Antworten auf die Nachfrage: „schlimmer“ zählt wie eine neue Meldung, „gleich“ hält die Stelle aktiv
  for (const c of spotChecks) {
    if (c.date > date || diffDays(date, c.date) > 21 || !hits[c.area]) continue;
    if (c.answer === 'schlimmer') add(c.area, null, c.date);
    else if (c.answer === 'gleich' && c.date > hits[c.area].last) hits[c.area].last = c.date;
  }
  return Object.values(hits).sort((a, b) => b.count - a.count);
}

/** Wochenbericht (Sonntag). doneDays: Menge der erledigten Tage, gerechnet wie im Kalender. */
export function weekReport(date, data, doneDays = new Set()) {
  const mon = mondayOf(date);
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  let planned = 0; let done = 0;
  for (const d of days) {
    const day = getDay(d, { overrides: adjust(d, data).overrides, shifts: data.shifts });
    if (day.type === 'run' || day.type === 'strength' || doneDays.has(d)) planned++;
    if (doneDays.has(d)) done++;
  }
  const wr = (data.runs || []).filter((r) => r.date >= mon && r.date <= days[6]);
  const km = wr.reduce((s, r) => s + (r.distance_m || 0), 0) / 1000;
  const easy = wr.filter((r) => kindOf(r.workout) === 'easy' && r.hr_avg).map((r) => r.hr_avg);
  const longest = wr.reduce((m, r) => Math.max(m, (r.distance_m || 0) / 1000), 0);
  const amp = days.map((d) => checkColor((data.checks || []).find((c) => c.date === d)) || '–');
  const next = adjust(addDays(days[6], 1), data);
  const weekNo = planWeek(date);
  let coach = done >= 4 ? 'Woche geschafft! 💪 ' : `Diese Woche ${done} von ${planned}. Hol nichts nach. Mach nächste Woche normal weiter. `;
  if (easy.length && avg(easy) > 164) coach += 'Die lockeren Läufe waren zu schnell, nächste Woche bewusst langsamer. ';
  const spots = weakSpots(days[6], data.runs, data.checks);
  if (spots.length) coach += `Fokus nächste Woche: ${spots.map((s) => AREAS[s.area].label).join(', ')} – dafür gibt es Extra-Übungen in Kraft A und B. `;
  if (weekNo >= 1 && weekNo < LAST_WEEK && weekInfo(weekNo + 1).easy) coach += 'Nächste Woche ist leichter. In der Pause wird dein Körper stärker.';
  return { week: weekNo, planned, done, km: Math.round(km * 10) / 10, easyHr: easy.length ? Math.round(avg(easy)) : null, longest: Math.round(longest * 10) / 10, ampel: amp, coach: coach.trim(), nextMessages: next.messages };
}
