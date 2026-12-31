// Heute: Kopf mit Streak, Heute-Karte, Coach in 4 Zeilen, nur bei Bedarf Check / Lauf-Frage
import { api, AuthError } from '../api.js';
import { addDays, formatLong, runMinutes, weekLabel } from '../../shared/plan.js';
import { replyPromise } from '../../shared/config.js';
import { app, state, esc, today, dayLabel, setMini, timeOf, viewKey } from '../core/state.js';
import { icon, nav, toast, slider, confetti, spinner, openSheet, closeSheet } from '../core/ui.js';
import { loadDay, loadStreak, loadBrief, isItemDone, trainingItems, dayStats } from '../core/data.js';
import { runSummary, analysisHtml } from './shared-cards.js';
import { renderLogin } from './login.js';
import { renderOnboarding } from './onboarding.js';
import { enablePush, pushState, syncPush } from '../core/push.js';

/** Karte „Nachrichten einschalten“: solange dieses Handy keine Nachrichten bekommt */
function pushCard(data) {
  if (data.offline || !data.push || data.push.on === false) return '';
  const st = pushState();
  if (st === 'unsupported' || (st === 'ok' && data.push.devices !== 0)) return '';
  const text = { install: 'Öffne die App vom Home-Bildschirm. In Safari: Teilen, dann „Zum Home-Bildschirm“. Danach kannst du hier die Nachrichten einschalten.', denied: 'Dein Handy blockiert sie. Öffne die iPhone-Einstellungen, dann Mitteilungen, dann Laufcoach, und schalte sie ein.' }[st] || 'Sonst erinnert dich die App nicht an Training, Kapseln und Dehnen.';
  return `<section class="card push-card"><div class="row-head">${icon('bell')}<div class="grow"><h3>Nachrichten sind aus</h3><div class="sub">${text}</div></div></div>${st === 'ask' || st === 'ok' ? '<button class="btn primary block" id="push-on">Nachrichten einschalten</button>' : ''}</section>`;
}
/** Steht der Lauf schon auf der Uhr? */
function watchLine(day, w) {
  if (!w || state.date < today()) return '';
  if (w.onWatch) return `<p class="watch-line ok">${icon('watch')}Auf der Uhr seit ${esc(timeOf(w.at))} Uhr</p>`;
  if (w.loaded) return `<p class="watch-line">${icon('watch')}Auf die Uhr geladen, noch nicht bestätigt</p>`;
  if (!w.setup && !day.adjusted && !day.shifted && !day.reasons?.length) return '';
  return `<p class="watch-line">${icon('watch')}Noch nicht auf der Uhr</p>`;
}

const SPOTS = [['knie', 'Knie'], ['schienbein', 'Schienbein'], ['aussenknoechel', 'Knöchel außen'], ['innenknoechel', 'Knöchel innen'], ['ferse', 'Ferse'], ['wade', 'Wade'], ['grosszehe', 'Großzehe'], ['huefte', 'Hüfte'], ['oberschenkel', 'Oberschenkel'], ['schulter', 'Schulter'], ['sonstiges', 'Sonstiges']];
const FEELS = [[2, 'locker'], [4, 'gut'], [6, 'mittel'], [8, 'hart'], [10, 'Limit']];
const TYPE_LABEL = { run: 'Lauf', strength: 'Kraft', fp: 'Lockern', rest: 'Ruhetag', before: 'Vorbereitung' };

/** Große Zahlen der Heute-Karte */
export function statsHtml(stats) {
  if (!stats.length) return '';
  return `<div class="stats">${stats.map((s) => `<div class="stat"><span class="stat-l">${esc(s.label)}</span><span class="stat-v">${s.pre ? `<small class="pre">${esc(s.pre)}</small>` : ''}${esc(s.value)}${s.unit ? `<small>${esc(s.unit)}</small>` : ''}</span></div>`).join('')}</div>`;
}

function checkCard(check, day, data, open) {
  const v = check || {};
  const done = !!check;
  const hop = day.items.find((i) => i.kind === 'check')?.hop;
  return `<section class="card check-card ${done ? 'done' : ''}" id="check">
    <div class="row-head">${icon('checklist')}<div class="grow"><h3>Wie geht's dir heute?</h3>
      <div class="sub">${done ? 'Check gemacht.' : '30 Sekunden. Danach weiß der Coach, ob heute alles passt.'}</div></div>
      <button class="btn small ${done || open ? '' : 'primary'}" id="check-open" aria-expanded="${open}" data-label="${done ? 'Ändern' : 'Start'}">${open ? 'Zuklappen' : done ? 'Ändern' : 'Start'}</button></div>
    <div class="check-body" ${open ? '' : 'hidden'}>
      ${slider('squat', 'Tief in die Hocke und wieder hoch. Tut etwas weh?', v.squat ?? 0)}
      ${slider('shin', 'Mit dem Daumen innen am Schienbein entlang drücken. Schmerz?', v.shin ?? 0)}
      ${hop ? slider('hop', '10 Hüpfer auf jedem Bein. Schmerz?', v.hop ?? 0) : ''}
      <p class="small muted">0 = nichts · 3 = merkbar · 5 = stark</p>
      <label class="check"><input type="checkbox" id="c-bone" ${v.bone ? 'checked' : ''}> Ein Punkt am Knochen tut beim Drücken weh</label>
      <label class="check"><input type="checkbox" id="c-limp" ${v.limp ? 'checked' : ''}> Ich hinke</label>
      <label class="check"><input type="checkbox" id="c-sick" ${v.sick ? 'checked' : ''}> Ich bin krank (Fieber, Halsweh, Husten)</label>
      <label class="f" for="c-rhr">Ruhepuls von der Uhr (optional)</label><input class="in" id="c-rhr" name="rhr" inputmode="numeric" autocomplete="off" value="${v.rhr ?? ''}" placeholder="z. B. 54 …">
      <button class="btn primary block" id="save-check">Check speichern</button>
    </div></section>`;
}

function feelCard(r) {
  return `<section class="card feel-card" data-run="${r.id}">
    <div class="row-head">${icon('run')}<div><h3>Wie war dein Lauf?</h3><div class="sub">${esc(runSummary(r))}</div></div></div>
    <div class="feels" role="group" aria-label="Gefühl">${FEELS.map(([v, l]) => `<button class="feel" data-v="${v}"><b>${v}</b>${l}</button>`).join('')}</div>
    <div class="feel-more" hidden>
      <div class="mini-label">Hat etwas wehgetan oder gezwickt?</div>
      <div class="chips" id="hurt"><button class="chip" data-k="nein">Nein, alles gut</button><button class="chip" data-k="ja">Ja</button></div>
      <div id="hurt-more" hidden>
        <div class="mini-label">Wo?</div><div class="chips" id="fwhere">${SPOTS.map(([k, l]) => `<button class="chip" data-k="${k}">${l}</button>`).join('')}</div>
        <div class="mini-label">Welche Seite?</div><div class="chips" id="fside">${['links', 'rechts', 'beide'].map((s) => `<button class="chip" data-k="${s}">${s}</button>`).join('')}</div>
        ${slider('fpain', 'Wie stark? (0–10)', 2)}
        <div class="mini-label">Ist es wieder weg?</div><div class="chips" id="fgone"><button class="chip" data-k="schnell">war schnell weg</button><button class="chip" data-k="noch">ist noch da</button></div>
        <label class="f" for="fnote">Notiz (optional)</label><textarea class="in" id="fnote" name="note" autocomplete="off" placeholder="z. B. beim Bergablaufen …"></textarea>
      </div>
      <button class="btn primary block" id="feel-save">Fertig</button>
    </div>
    <div id="feel-reply" aria-live="polite"></div>
  </section>`;
}

function followCard(f) {
  return `<section class="card follow-card" data-area="${esc(f.area)}" data-side="${esc(f.side || '')}">
    <div class="row-head">${icon('heart')}<div><div class="label">Kurze Nachfrage</div><h3>${esc(f.question)}</h3></div></div>
    <div class="answers">${[['weg', 'Weg'], ['besser', 'Besser'], ['gleich', 'Gleich'], ['schlimmer', 'Schlimmer']].map(([k, l]) => `<button class="chip ans" data-a="${k}">${l}</button>`).join('')}</div>
    <div class="follow-reply" aria-live="polite"></div></section>`;
}

/** Coach in 4 Zeilen (GET /coach/brief). Ohne Brief: nur der Hinweis auf eine neue Nachricht. */
function briefCard(brief, newMsg) {
  if (!brief && !newMsg) return '';
  const rows = brief ? [['Gestern', brief.gestern], ['Geändert', brief.geaendert], ['Heute', brief.heute], ['Achten', brief.achten]].filter(([, t]) => t) : [];
  return `<a class="card brief" href="#coach" aria-label="Zum Coach-Chat">
    <div class="brief-head">${icon('coach')}<span class="brief-title">Coach</span>${newMsg ? '<span class="pill cyan">Neue Nachricht</span>' : ''}${icon('right', 'go')}</div>
    ${rows.length ? `<dl class="brief-rows">${rows.map(([l, t]) => `<div><dt>${l}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl>` : '<p class="sub">Dein Coach hat dir geschrieben.</p>'}
  </a>`;
}

/** Hinweise (gelb) – Ampel, Anpassungen, Warnungen. Kein Rot. */
function hintsHtml(data, day) {
  const now = state.date === today();
  const out = [];
  const warn = (data.messages || []).find((m) => m.type === 'warn');
  if (warn) out.push(warn.text);
  if (data.ampel === 'rot') out.push(now ? 'Heute Pause für die Beine.' : 'Pause für die Beine.');
  else if (data.ampel === 'gelb') out.push(now ? 'Heute etwas vorsichtiger.' : 'Etwas vorsichtiger.');
  const reasons = day.reasons || [];
  if (reasons.length) {
    const r = reasons[0].replace(/^Heute angepasst, /, '');
    out.push(r !== reasons[0] ? `${now ? 'Heute angepasst' : 'Angepasst'}, ${r}` : `${now ? 'Heute angepasst' : 'Angepasst'}: ${now ? r : r.replace(/^Heute /, '')}`);
  }
  if (!out.length) return '';
  const more = [...reasons.slice(1), ...(data.messages || []).filter((m) => m !== warn).map((m) => m.text)];
  return `<div class="hint">${icon('info')}<div><p>${out.map(esc).join('</p><p>')}</p>${more.length ? `<details class="how"><summary>Mehr dazu (${more.length})</summary><div class="how-body">${more.map((t) => `<p>${esc(t)}</p>`).join('')}</div></details>` : ''}</div></div>`;
}

function headHtml(day, streak, isToday, weekTxt) {
  const big = dayLabel(state.date);
  return `<header class="head">
    <div class="head-row">
      <span class="head-date">${esc(formatLong(state.date))}</span>
      ${streak ? `<a class="flame ${streak.count > 0 ? 'on' : ''}" href="#kalender" aria-label="Serie: ${streak.count} Trainings in Folge${streak.best ? `, Rekord ${streak.best}` : ''}">${icon('flame')}<b>${streak.count}</b></a>` : ''}
    </div>
    <div class="head-row">
      <h1 class="big">${esc(big.toUpperCase())}</h1>
      <div class="dayswitch"><button class="round" data-go="-1" aria-label="Vorheriger Tag">${icon('left')}</button><button class="round" data-go="1" aria-label="Nächster Tag">${icon('right')}</button></div>
    </div>
    <div class="head-meta">${!isToday ? `<button class="pill cyan as-btn" data-go="0">${icon('left')}Zu heute</button>` : ''}<span class="pill">${esc(weekTxt)}</span>${state.data?.wellness?.sleep_min ? `<span class="pill ${state.data.wellness.sleep_min < 420 ? 'yellow' : ''}">Schlaf ${Math.floor(state.data.wellness.sleep_min / 60)}:${String(state.data.wellness.sleep_min % 60).padStart(2, '0')} h</span>` : ''}</div>
  </header>`;
}

/** Die Heute-Karte: Typ, Titel, drei große Werte, Start-Knopf */
function todayCard(day, data, counted, doneCount) {
  // Zwei Trainings an einem Tag: hier nur die Dauer vom ersten zeigen
  const extraRun = day.type === 'strength' && day.items.find((i) => i.kind === 'watch');
  const plus = day.type === 'run' && day.items.some((i) => String(i.id).startsWith('plus:'));
  const stats = dayStats(extraRun ? { ...day, minutes: day.minutes - Math.round(runMinutes(extraRun.workout)) } : plus ? { ...day, minutes: Math.round(runMinutes(day.workout)) } : day);
  const items = trainingItems(day);
  const doneTr = items.filter((it) => isItemDone(it, data.done)).length;
  const isTrain = day.type === 'strength' || day.type === 'fp' || (items.length && day.type !== 'run');
  const tools = day.type === 'strength' ? [...new Set(items.flatMap((i) => String(i.tool || '').split(/,\s*|\s+oder\s+/)).map((t) => t.replace(/\(.*$|^ab Stufe 2 /, '').trim()).map((t) => t.charAt(0).toUpperCase() + t.slice(1)).filter((t) => t && !/^nichts$/i.test(t)))] : [];
  const runDone = (data.runs || []).some((r) => r.rpe);
  let btn = '';
  if (isTrain && items.length) btn = `<a class="btn primary block go" href="#training/${state.date}">${doneTr === 0 ? 'Training starten' : doneTr >= items.length ? 'Training ansehen' : 'Weitermachen'}</a>`;
  else if (day.type === 'run') btn = runDone ? `<a class="btn block" href="#lauf/${state.date}">Lauf ansehen</a>` : state.date < today() ? `<a class="btn primary block" href="#lauf/${state.date}">Lauf eintragen</a>` : `<button class="btn primary block go" id="run-start">${state.date === today() ? 'Training starten' : 'So läuft es ab'}</button>`;
  const seg = isTrain && items.length > 1 ? `<div class="segbar small" aria-label="${doneTr} von ${items.length} erledigt">${items.map((it) => `<i class="${isItemDone(it, data.done) ? 'done' : ''}"></i>`).join('')}</div><div class="sub">${doneTr} von ${items.length} ${day.type === 'fp' ? 'Stationen' : 'Übungen'} erledigt</div>` : '';
  const done = data.complete || (counted.length > 0 && doneCount === counted.length);
  return `<section class="card today-card ${day.type} ${done ? 'complete' : ''}">
    <div class="today-top"><span class="type-ic">${icon(day.type)}</span><span class="type-l">${TYPE_LABEL[day.type] || ''}${day.adjusted ? ' · angepasst' : ''}</span>${done ? `<span class="pill green">${icon('check')}${doneCount === counted.length ? 'Erledigt' : 'Zählt für die Serie'}</span>` : ''}</div>
    <h2 class="today-title">${esc(day.title)}</h2>
    ${day.plannedWorkout ? `<p class="sub">statt „${esc(day.plannedWorkout)}“</p>` : ''}
    ${statsHtml(stats)}
    ${watchLine(day, data.watch)}
    ${seg}
    ${day.note && (day.type === 'rest' || day.type === 'run') ? `<p class="today-note">${esc(day.note)}</p>` : ''}
    ${tools.length && doneTr === 0 ? `<p class="sub">Leg dir bereit: ${esc(tools.join(', '))}</p>` : ''}
    ${btn}
    ${(day.type === 'strength' || day.type === 'run') && (day.hasMini || state.date === today()) ? `<div class="today-actions">${day.hasMini ? `<button class="linkbtn" id="mini">${state.mini ? 'Ganze Einheit' : 'Kurze Version'}</button>` : ''}${state.date === today() && !done ? '<button class="linkbtn" id="move">Auf morgen schieben</button>' : ''}</div>` : ''}
  </section>`;
}

/** Zweites Training am selben Tag (verschobener Lauf am Kraft-Tag oder verschobene Kraft am Lauf-Tag) */
function secondCard(day, data) {
  const run = day.type !== 'run' && day.items.find((i) => i.kind === 'watch');
  if (run) {
    const ran = (data.runs || []).length > 0;
    return `<section class="card today-card run"><div class="today-top"><span class="type-ic">${icon('run')}</span><span class="type-l">Dazu: Lauf (verschoben)</span>${ran ? `<span class="pill green">${icon('check')}Erledigt</span>` : ''}</div>
      <h2 class="today-title">${esc(run.workout)}</h2>${ran ? `<a class="btn block" href="#lauf/${state.date}">Lauf ansehen</a>` : '<button class="btn primary block go" id="run-start">So läuft es ab</button>'}</section>`;
  }
  const plus = day.type === 'run' ? trainingItems(day).filter((i) => String(i.id).startsWith('plus:')) : [];
  if (!plus.length) return '';
  const n = plus.filter((it) => isItemDone(it, data.done)).length;
  return `<section class="card today-card strength"><div class="today-top"><span class="type-ic">${icon('strength')}</span><span class="type-l">Dazu: Kraft (verschoben)</span></div>
    <h2 class="today-title">Krafttraining</h2><p class="sub">${n} von ${plus.length} Übungen erledigt</p><a class="btn primary block go" href="#training/${state.date}">${n ? 'Weitermachen' : 'Training starten'}</a></section>`;
}

/** Sheet für Lauftage: kurze Uhr-Anleitung + „Lauf eintragen“ */
/** Anleitung für die Uhr, je nachdem, ob der Lauf schon drauf ist */
function watchHelp(it, w, day) {
  const start = ['Drück START und wähl „Laufen“.', 'Warte draußen, bis die Uhr GPS gefunden hat.', 'Halt UP gedrückt. Dann Training, dann Trainings.', `Wähl „${w?.name || it.workout}“ und dann „Training ausführen“.`];
  const box = (title, list, open) => `<details class="how" ${open ? 'open' : ''}><summary>${title}</summary><div class="how-body"><ol class="steps">${list.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div></details>`;
  if (w?.onWatch) return box('So startest du es auf der Uhr', start);
  const manual = box('Schnell mit dem Handy auf die Uhr', ['Öffne Garmin Connect. Tippe auf Mehr, dann Training und Planung, dann Trainings.', `Öffne „${it.workout}“.`, 'Tippe oben rechts auf das Handy-Zeichen und wähl deine Forerunner 55.', 'Warte kurz, bis die Uhr fertig geladen hat.'], day.adjusted || day.shifted);
  if (w?.setup) return `<div class="hint">${icon('watch')}<p>Noch nicht auf der Uhr. Öffne auf der Uhr die App „Laufcoach“, dein Handy muss in der Nähe sein.</p></div>${manual}${box('So startest du es auf der Uhr', start)}`;
  return manual + box('So startest du es auf der Uhr', it.howto || []);
}
function openRunSheet(day, w) {
  const it = day.items.find((i) => i.kind === 'watch');
  if (!it) return;
  const hasEx = trainingItems(day).length > 0;
  openSheet(`<div class="sheet-body">
    <div class="sheet-kicker">${icon('watch')}Auf der Uhr starten</div>
    <h2 class="sheet-title">${esc(it.workout)}</h2>
    <p class="lead">${esc(it.summary)}</p>
    <ol class="steps">${it.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    ${watchHelp(it, w, day)}
    <a class="btn primary block" href="#lauf/${state.date}">Lauf eintragen</a>
    ${hasEx ? `<a class="btn block" href="#training/${state.date}">${trainingItems(day).some((i) => String(i.id).startsWith('plus:')) ? 'Zum Krafttraining' : 'Dehnen danach'}</a>` : ''}
    <p class="small muted">Meist kommt der Lauf automatisch von der Uhr. Dann fragt dich die App nur, wie es war.</p>
  </div>`, { label: 'Lauf starten', onBind: (el) => el.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeSheet)) });
}

/** Dehnen am Montag und Samstag: freiwillig, zählt nicht für die Serie. */
function stretchCard(day, done) {
  const s = day.stretch; const n = s.items.filter((it) => isItemDone(it, done)).length;
  const all = n === s.items.length;
  return `<section class="card ${all ? 'done-run' : ''}"><div class="row-head">${icon(all ? 'check' : 'timer')}<div class="grow"><h3>${esc(s.title)}</h3><div class="sub">${all ? 'Gemacht. Gut so!' : `${s.minutes} min · ${n ? `${n} von ${s.items.length} fertig` : `${s.items.length} Übungen`} · freiwillig`}</div></div><a class="btn small" href="#dehnen/${day.date}">${all ? 'Ansehen' : n ? 'Weiter' : 'Starten'}</a></div>${all ? '' : `<p class="small muted">${esc(s.note)}</p>`}</section>`;
}

export async function renderToday({ openCheck = false } = {}) {
  nav('heute');
  if (!state.data || state.data.day.date !== state.date || state.data.mini !== state.mini) app.innerHTML = spinner();
  let data;
  const isToday = state.date === today();
  const streakP = loadStreak();
  const briefP = isToday ? loadBrief(state.date) : Promise.resolve(null);
  const at = viewKey();
  try { data = await loadDay(); } catch (e) { if (e instanceof AuthError) return renderLogin(e.message); throw e; }
  if (viewKey() !== at) return; // inzwischen auf einer anderen Seite oder einem anderen Tag
  if (data.settings && data.settings.onboarded === false && !sessionStorage.getItem('onbSkip')) { sessionStorage.setItem('onbSkip', '1'); return renderOnboarding(0); }
  const [streak, brief] = await Promise.all([streakP, briefP]);
  if (viewKey() !== at) return;
  const { day, done, runs = [], check } = data;
  const weekTxt = weekLabel(day.week);

  const counted = day.items.filter((it) => !['watch', 'section'].includes(it.kind) && !(it.kind === 'check' && day.type !== 'run'));
  const doneCount = counted.filter((it) => isItemDone(it, done, runs, check)).length;
  const allDone = counted.length > 0 && doneCount === counted.length;

  // Neue Coach-Nachricht seit meiner letzten?
  const msgs = data.chat?.messages || [];
  const lastMine = msgs.filter((m) => m.me).map((m) => m.created_at).sort().pop() || '';
  const lastCoach = msgs.filter((m) => !m.me).map((m) => m.created_at).sort().pop() || '';
  const newMsg = isToday && lastCoach > lastMine && lastCoach.slice(0, 10) >= addDays(today(), -1);

  let html = headHtml(day, streak, isToday, weekTxt);
  if (data.offline) html += '<div class="hint soft">' + icon('info') + '<p>Kein Netz. ' + (data.known ? 'Das ist der letzte gespeicherte Stand.' : 'Du siehst den normalen Plan, Anpassungen fehlen.') + ' Haken gehen erst wieder mit Netz.</p></div>';

  if (isToday) html += pushCard(data);
  // Fragen zuerst (nur wenn nötig)
  if (isToday) for (const f of data.followups || []) html += followCard(f);
  const openRun = runs.find((r) => !r.rpe);
  if (openRun && state.date <= today()) html += feelCard(openRun);

  html += todayCard(day, data, counted, doneCount) + secondCard(day, data);
  if (day.stretch) html += stretchCard(day, done);
  html += hintsHtml(data, day);
  if (isToday) html += briefCard(brief, newMsg);

  // Morgen-Check: nur wenn nötig, schon gemacht oder per Push (#check) geöffnet
  const checkIt = day.items.find((i) => i.kind === 'check');
  const needed = day.type === 'run' || day.weekday === 1 || (data.ampel && data.ampel !== 'gruen');
  if (checkIt && (state.date === today() || check) && (needed || check || openCheck)) html += checkCard(check, day, data, openCheck);
  else if (checkIt && state.date === today()) html += '<button class="linkbtn center" id="check-optional">Morgen-Check machen (heute freiwillig)</button>';

  // Lauf: eingetragen / Auswertung
  if (day.type === 'run' || runs.length) {
    for (const r of runs) html += (r.rpe ? `<section class="card done-run"><div class="row-head">${icon('run')}<div class="grow"><h3>Lauf eingetragen</h3><div class="sub">${esc(runSummary(r))} · Gefühl ${r.rpe}/10</div></div><a class="btn small" href="#lauf/${state.date}/${r.id}">Ändern</a></div></section>` : '') + analysisHtml(r);
  }
  if (day.shopping) html += `<div class="hint">${icon('info')}<p><b>Einkaufen:</b> ${esc(day.shopping)}</p></div>`;
  if (day.dailyReminder) html += `<p class="aside">${esc(day.dailyReminder)}</p>`;
  if (day.optional) html += `<p class="aside">${esc(day.optional)}</p>`;
  if (allDone) html += '<section class="card finished"><div class="big">GESCHAFFT</div><div class="sub" id="weekprog">Stark gemacht.</div></section>';

  app.innerHTML = `<main class="page" id="main">${html}</main>`;
  bindToday(day, data, openCheck);
  if (allDone) {
    if (sessionStorage.getItem('confetti') !== state.date) { sessionStorage.setItem('confetti', state.date); confetti(); }
    api(`/week?date=${state.date}`).then((w) => {
      const tr = w.days.filter((d) => d.type === 'run' || d.type === 'strength');
      const el = document.getElementById('weekprog');
      if (el) el.textContent = `${tr.filter((d) => d.complete).length} von ${tr.length} Einheiten diese Woche`;
    }).catch(() => {});
  }
}

function bindToday(day, data, openCheck) {
  app.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => {
    const g = +b.dataset.go;
    const d = g === 0 ? today() : addDays(state.date, g);
    location.hash = d === today() ? '#heute' : `#heute/${d}`;
  });
  const po = document.getElementById('push-on');
  if (po) po.onclick = async () => { po.disabled = true; const ok = await enablePush(); if (ok) { data.push.devices = 1; po.closest('.push-card').remove(); toast('Nachrichten sind an'); } else po.disabled = false; };
  if (po && pushState() === 'ok') syncPush().then((ok) => { if (ok && po.isConnected) { data.push.devices = 1; po.closest('.push-card').remove(); } });
  const rs = document.getElementById('run-start');
  if (rs) rs.onclick = () => openRunSheet(day, data.watch);
  // Check
  const cc = app.querySelector('.check-card');
  if (cc) {
    const ob = cc.querySelector('#check-open');
    ob.onclick = () => { const b = cc.querySelector('.check-body'); b.hidden = !b.hidden; ob.setAttribute('aria-expanded', String(!b.hidden)); ob.textContent = b.hidden ? ob.dataset.label : 'Zuklappen'; ob.classList.toggle('primary', b.hidden && ob.dataset.label === 'Start'); };
    if (openCheck) setTimeout(() => cc.scrollIntoView({ block: 'start' }), 50);
    cc.querySelector('#save-check').onclick = async (ev) => {
      ev.target.disabled = true; ev.target.textContent = 'Speichere …';
      const body = { date: state.date, squat: +cc.querySelector('#s-squat').value, shin: +cc.querySelector('#s-shin').value, hop: cc.querySelector('#s-hop') ? +cc.querySelector('#s-hop').value : null,
        bone: cc.querySelector('#c-bone').checked, limp: cc.querySelector('#c-limp').checked, sick: cc.querySelector('#c-sick').checked, rhr: cc.querySelector('#c-rhr').value };
      try { await api('/check', { method: 'POST', body }); toast('Check gespeichert'); renderToday(); } catch (e) { toast(e.message); ev.target.disabled = false; ev.target.textContent = 'Check speichern'; }
    };
  }
  const co = document.getElementById('check-optional');
  if (co) co.onclick = () => renderToday({ openCheck: true });
  // Nachfrage
  app.querySelectorAll('.follow-card').forEach((card) => card.querySelectorAll('.ans').forEach((b) => b.onclick = async () => {
    card.querySelectorAll('.ans').forEach((x) => { x.disabled = true; x.classList.toggle('on', x === b); });
    try {
      const r = await api('/spotcheck', { method: 'POST', body: { date: state.date, area: card.dataset.area, side: card.dataset.side || null, answer: b.dataset.a } });
      card.querySelector('.follow-reply').innerHTML = `<p class="coach-text">${esc(r.text)}</p>`;
    } catch (e) { toast(e.message); card.querySelectorAll('.ans').forEach((x) => { x.disabled = false; }); }
  }));
  // Wie war dein Lauf?
  const fc = app.querySelector('.feel-card');
  if (fc) {
    const f = { rpe: null, hurt: null, where: new Set(), side: null, gone: null };
    fc.querySelectorAll('.feel').forEach((b) => b.onclick = () => { f.rpe = +b.dataset.v; fc.querySelectorAll('.feel').forEach((x) => x.classList.toggle('on', x === b)); fc.querySelector('.feel-more').hidden = false; });
    fc.querySelectorAll('#hurt .chip').forEach((c) => c.onclick = () => { f.hurt = c.dataset.k; fc.querySelectorAll('#hurt .chip').forEach((x) => x.classList.toggle('on', x === c)); fc.querySelector('#hurt-more').hidden = f.hurt !== 'ja'; });
    fc.querySelectorAll('#fwhere .chip').forEach((c) => c.onclick = () => { const k = c.dataset.k; f.where.has(k) ? f.where.delete(k) : f.where.add(k); c.classList.toggle('on'); });
    for (const [g, key] of [['fside', 'side'], ['fgone', 'gone']]) fc.querySelectorAll(`#${g} .chip`).forEach((c) => c.onclick = () => { f[key] = f[key] === c.dataset.k ? null : c.dataset.k; fc.querySelectorAll(`#${g} .chip`).forEach((x) => x.classList.toggle('on', x.dataset.k === f[key])); });
    fc.querySelector('#feel-save').onclick = async (ev) => {
      if (!f.rpe) return toast('Tipp erst an, wie sich der Lauf angefühlt hat.');
      const hurt = f.hurt === 'ja';
      ev.target.disabled = true; ev.target.textContent = 'Coach schaut sich das an …';
      try {
        const r = await api('/run/feel', { method: 'POST', body: { id: +fc.dataset.run, date: state.date, rpe: f.rpe, pain: hurt ? +fc.querySelector('#s-fpain').value : 0, pain_where: hurt ? [...f.where].join(',') || null : null, pain_side: hurt ? f.side : null, pain_gone: hurt ? f.gone : null, note: fc.querySelector('#fnote').value.trim() || null } });
        fc.querySelector('.feel-more').hidden = true; fc.querySelector('.feels').hidden = true;
        fc.querySelector('#feel-reply').innerHTML = `<p class="coach-text">${esc(r.coach || replyPromise())}</p><button class="btn small" id="feel-ok">Okay</button>`;
        fc.querySelector('#feel-ok').onclick = () => renderToday();
      } catch (e) { toast(e.message); ev.target.disabled = false; ev.target.textContent = 'Fertig'; }
    };
  }
  const mini = document.getElementById('mini');
  if (mini) mini.onclick = () => { state.mini = !state.mini; setMini(state.date, state.mini); renderToday(); };
  const move = document.getElementById('move');
  if (move) move.onclick = async () => {
    if (!confirm('Training auf morgen verschieben? (höchstens 1 Tag, nicht nachholen)')) return;
    try { await api('/move', { method: 'POST', body: { date: state.date } }); toast('Auf morgen verschoben'); renderToday(); } catch (e) { toast(e.message, 4000); }
  };
}

