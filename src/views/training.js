// Training: Segment-Balken, große Dosis, Video mit Schritt-Punkten, Sätze einzeln abhaken
import { api, AuthError } from '../api.js';
import { PLAN } from '../../shared/plan.js';
import { replyPromise } from '../../shared/config.js';
import { app, state, esc, today, dayLabel, berlinDay, viewKey } from '../core/state.js';
import { icon, nav, toast, spinner, openSheet, closeSheet, vibrate } from '../core/ui.js';
import { startTimer, startTimerSeq, stopTimer } from '../core/timer.js';
import { loadDay, trainingItems, isItemDone, loadVideos, videoUrl, saveDone } from '../core/data.js';
import { renderLogin } from './login.js';

const AREA_NAMES = { knie: 'Knie', schienbein: 'Schienbein', innenknoechel: 'Innenknöchel', aussenknoechel: 'Außenknöchel', grosszehe: 'Großzehe', wade: 'Wade', huefte: 'Hüfte', schulter: 'Schulter', ferse: 'Ferse' };
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let tapLock = 0;
let ctx = null; // { date, day, data, items, i }

/** „3× 15 je Seite, ohne Wand“ → groß „3 × 15“, klein „je Seite“, Zusatz „ohne Wand“ */
export function splitDose(t = '') {
  const [main, ...rest] = String(t).split(/,\s*/);
  const m = main.match(/^(\d+)\s?×\s?(\d+(?:–\d+)?(?:\s?(?:s|min))?)\s*(.*)$/);
  if (m) return { big: `${m[1]} × ${m[2]}`, small: m[3], extra: rest.join(', ') };
  return { big: '', small: main, extra: rest.join(', ') };
}
/** Kurzname eines Satzes für den Knopf: R1, L1 … oder 1, 2, 3 */
const setShort = (st) => (st.side ? `${st.side[0].toUpperCase()}${st.set}` : String(st.set));

const stepsOf = (it) => it.setList || [];
const fullOf = (it) => { const n = stepsOf(it).length; return n > 1 ? n : 1; };
const doneVal = (it) => ctx.data.done[it.id] || 0;
const isDone = (it) => isItemDone(it, ctx.data.done);
const firstOpen = () => { const k = ctx.items.findIndex((it) => !isDone(it)); return k < 0 ? 0 : k; };

/** mode 'dehnen' = Dehn-Runde (Mo, Sa) in der gleichen Ansicht, zählt nicht für die Serie. */
export async function renderTraining(date, idx, mode = 'training') {
  nav('heute');
  state.date = date;
  if (!state.data || state.data.day.date !== date || state.data.mini !== state.mini) {
    app.innerHTML = spinner();
    const at = viewKey();
    let d;
    try { d = await loadDay(date); } catch (e) { if (e instanceof AuthError) return renderLogin(e.message); throw e; }
    if (viewKey() !== at) return; // inzwischen woanders
    state.data = d;
  }
  const data = state.data;
  const items = mode === 'dehnen' ? data.day.stretch?.items || [] : trainingItems(data.day);
  data.done ||= {};
  ctx = { mode, date, day: data.day, data, items, i: 0 };
  if (!items.length) {
    const back = date === today() ? '#heute' : `#heute/${date}`;
    const when = date === today() ? 'Heute' : 'An diesem Tag';
    app.innerHTML = `<main class="page"><header class="t-head"><a class="round" href="${back}" aria-label="Zurück">${icon('left')}</a><span class="t-title">${mode === 'dehnen' ? 'Dehnen' : 'Training'}</span></header>
      <section class="card"><h2>${mode === 'dehnen' ? `${when} ist kein Dehnen dran.` : `${when} gibt es keine Übungen.`}</h2><p class="sub">${esc(data.day.title)}</p><a class="btn primary block" href="${back}">Zurück</a></section></main>`;
    return;
  }
  ctx.i = Number.isInteger(idx) && idx >= 0 && idx < items.length ? idx : firstOpen();
  renderShell();
}

function go(i) {
  ctx.i = Math.max(0, Math.min(ctx.items.length - 1, i));
  history.replaceState(null, '', `#${ctx.mode}/${ctx.date}/${ctx.i}`);
  renderShell();
  window.scrollTo(0, 0);
}
const safeUrl = (u) => (typeof u === 'string' && /^https:\/\//.test(u) ? u : '');
const backHref = () => (ctx.date === today() ? '#heute' : `#heute/${ctx.date}`);

function segHtml() {
  return `<div class="segbar" role="tablist" aria-label="Übungen">${ctx.items.map((it, k) => {
    const cls = isDone(it) ? 'done' : k === ctx.i ? 'cur' : '';
    return `<button role="tab" class="${cls}" data-seg="${k}" aria-selected="${k === ctx.i}" aria-label="Übung ${k + 1}: ${esc(it.name)}${isDone(it) ? ', erledigt' : ''}"><i></i></button>`;
  }).join('')}</div>`;
}

function setsHtml(it) {
  const list = stepsOf(it);
  const k = doneVal(it);
  if (!list.length) return '';
  const cur = list[k];
  const next = list[k + 1];
  const after = !cur ? 'Alle Sätze geschafft.' : !next ? 'Das ist der letzte Satz.' : cur.switchSide ? `Danach Band auf den anderen Fuß umbauen (${cur.pause} s). Dann: ${next.label}.` : cur.pause ? `Danach ${cur.pause} s ${it.stretch ? 'zum Wechseln' : 'Pause'}, die ${it.stretch ? 'laufen' : 'läuft'} von allein. Dann: ${next.label}.` : `Danach sofort: ${next.label}.`;
  return `<div class="sets">
    <div class="sets-head"><span>Sätze</span><span class="muted">${Math.min(k, list.length)} von ${list.length}</span></div>
    <div class="setgrid">${list.map((st, j) => `<button class="setb ${j < k ? 'done' : j === k ? 'cur' : ''}" data-set="${j}" aria-label="${esc(st.label)}${j < k ? ', geschafft' : j === k ? ', jetzt dran' : ''}" ${j === k ? '' : 'aria-disabled="true"'}>${j < k ? icon('check') : `<span>${esc(setShort(st))}</span>`}</button>`).join('')}</div>
    ${cur ? `<p class="set-now"><b>${esc(cur.label)}</b></p>` : ''}
    <p class="set-after">${esc(after)}</p>
    <div class="set-links">${k > 0 ? `<button class="linkbtn" data-act="undo">${icon('undo')}Letzten Haken zurücknehmen</button>` : ''}${k < list.length && list.length > 1 ? '<button class="linkbtn" data-act="all">Ganze Übung abhaken</button>' : ''}</div>
  </div>`;
}

function howHtml(it, open) {
  if (it.kind === 'lesson') {
    return `<details class="how" ${open ? 'open' : ''}><summary>So geht's</summary><div class="how-body">
      <ol class="steps">${(it.how || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      ${it.why ? `<p><b>Wozu:</b> ${esc(it.why)}</p>` : ''}
      ${it.tool ? `<p><b>Du brauchst:</b> ${esc(it.tool)}</p>` : ''}
    </div></details>`;
  }
  return `<details class="how" ${open ? 'open' : ''}><summary>So geht's</summary><div class="how-body">
    ${it.start ? `<p><b>Start:</b> ${esc(it.start)}</p>` : ''}
    <ol class="steps">${(it.steps || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    ${it.watch ? `<p class="how-row ok"><b>Richtig, wenn:</b> ${esc(it.watch)}</p>` : ''}
    ${it.mistake ? `<p class="how-row warn"><b>Häufigster Fehler:</b> ${esc(it.mistake)}</p>` : ''}
    ${it.stop ? `<p class="how-row warn"><b>Aufhören:</b> ${esc(it.stop)}</p>` : ''}
    ${it.easier ? `<p><b>Ohne Gerät oder zu schwer:</b> ${esc(it.easier)}</p>` : ''}
    ${it.perSide ? (it.blockSides ? '<p><b>Seiten:</b> Erst alle Sätze rechts, dann Band umbauen und alle Sätze links. Zwischen den Sätzen läuft die Pause.</p>' : it.stretch ? '' : '<p><b>Seiten:</b> Erst eine Seite, dann sofort die andere. Die andere Seite ist deine Pause.</p>') : ''}
    ${it.tool ? `<p><b>Du brauchst:</b> ${esc(it.tool)}</p>` : ''}
    ${it.why ? `<p class="muted"><b>Wofür:</b> ${esc(it.why)}</p>` : ''}
    ${it.shiftNote ? `<p class="muted">${esc(it.shiftNote)}</p>` : ''}
  </div></details>`;
}

/** Ohne Video: Schritte direkt als nummerierte Liste */
function stepsFallback(it) {
  const steps = it.kind === 'lesson' ? it.how || [] : it.steps || [];
  if (!steps.length) return '';
  return `<div class="card steps-card">${it.start ? `<p class="sub"><b>Start:</b> ${esc(it.start)}</p>` : ''}<ol class="steps lg">${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div>`;
}

function actionHtml(it) {
  const list = stepsOf(it);
  const k = doneVal(it);
  const done = isDone(it);
  const nextOpen = ctx.items.findIndex((x, j) => j !== ctx.i && !isDone(x));
  if (done) {
    const undo0 = list.length ? '' : `<button class="linkbtn" data-act="untick">${icon('undo')}Haken zurücknehmen</button>`;
    return undo0 + (nextOpen >= 0
      ? `<button class="btn primary block" data-act="next">Nächste Übung: ${esc(ctx.items[nextOpen].name)}</button>`
      : `<a class="btn primary block" href="${backHref()}">Alles geschafft – zu Heute</a>`);
  }
  if (!list.length) return `<button class="btn primary block" data-act="tick">${icon('check')}Erledigt</button>`;
  const cur = list[k];
  const label = cur.holds ? `Timer starten: ${cur.holds.map((h) => `${h} s`).join(' + ')}` : cur.hold ? `Timer starten: ${cur.hold} s` : `Geschafft: ${cur.label.replace(/ – [^–]*$/, '')}`;
  return `<button class="btn primary block" data-act="set">${cur.hold || cur.holds ? icon('timer') : icon('check')}${esc(label)}</button>`;
}

function renderShell() {
  const { day, items, i } = ctx;
  const it = items[i];
  const dose = splitDose(it.doseText || (it.kind === 'lesson' ? it.time : ''));
  const kg = it.weight && it.weight !== 'ohne Gewicht';
  const fb = ctx.data.feedback || {};
  const pend = ctx.pendingFb;
  const html = `<main class="page training" id="main">
    <header class="t-head">
      <a class="round" href="${backHref()}" aria-label="Zurück zu ${esc(dayLabel(ctx.date))}">${icon('left')}</a>
      <span class="t-title">${esc(ctx.mode === 'dehnen' ? day.stretch.title : day.title.replace(/^(Kraft [AB]) – .*/, '$1'))}</span>
      <span class="t-count"><b>${i + 1}</b>/${items.length}</span>
    </header>
    <div id="seg">${segHtml()}</div>
    ${ctx.data.offline ? `<div class="hint soft">${icon('info')}<p>Offline. Haken werden gerade nicht gespeichert.</p></div>` : ''}
    ${pend ? `<div class="card fbq"><p>Wie war <b>${esc(pend.name)}</b>?</p><div class="chips">${[['leicht', 'zu leicht'], ['ok', 'passt'], ['schwer', 'zu schwer']].map(([v, l]) => `<button class="chip" data-pfb="${v}">${l}</button>`).join('')}</div>${pend.isNew ? `<div class="chips">${THUMBS.map(([v, l]) => `<button class="chip" data-pthumb="${v}">${l}</button>`).join('')}</div>` : ''}</div>` : ''}
    ${it.stretch && i === 0 && doneVal(it) === 0 ? `<div class="hint soft">${icon('info')}<p><b>Vorher:</b> ${esc(day.stretch.warmup)}</p></div>` : ''}
    <section class="ex-top">
      ${it.fresh ? `<span class="pill fresh">${esc(it.fresh)}</span>` : ''}
      ${it.extra ? `<span class="pill yellow">Extra · ${esc(AREA_NAMES[it.area] || '')}${it.level > 1 ? ` · Stufe ${it.level}` : ''}</span>` : ''}
      ${dose.big ? `<div class="dose"><span class="dose-big">${esc(dose.big)}</span>${dose.small ? `<span class="dose-small">${esc(dose.small)}</span>` : ''}</div>` : dose.small ? `<div class="dose"><span class="dose-mid">${esc(dose.small)}</span></div>` : ''}
      <h1 class="ex-name">${esc(it.name)}</h1>
      ${dose.extra ? `<p class="sub">${esc(dose.extra)}</p>` : ''}${it.tip ? `<p class="sub">${esc(it.tip)}</p>` : ''}
      <div class="chips-inline">${kg ? `<span class="pill">${esc(it.weight)}</span>` : ''}${it.kind === 'lesson' && it.tool ? `<span class="pill">${esc(it.tool)}</span>` : ''}${isDone(it) ? `<span class="pill green">${icon('check')}Erledigt</span>` : ''}</div>
    </section>
    <div id="media"></div>
    ${it.careful ? `<div class="hint">${icon('info')}<p>${esc(it.careful)}</p></div>` : ''}
    ${it.swapNote ? `<p class="aside">${esc(it.swapNote)}</p>` : ''}
    ${it.cue ? `<p class="cue">„${esc(it.cue)}“</p>` : ''}
    ${it.sides ? `<p class="aside">${esc(it.sides)}</p>` : ''}
    <div id="sets">${setsHtml(it)}</div>
    <div id="howwrap">${howHtml(it, false)}</div>
    ${it.coachFixed ? `<p class="small muted">Erklärung vom Coach verbessert${typeof it.coachFixed === 'string' ? ` am ${+berlinDay(it.coachFixed).slice(8)}.${+berlinDay(it.coachFixed).slice(5, 7)}.` : ''}</p>` : ''}
    <div id="fbwrap">${wantsFb(it) ? fbRow(it, fb) : ''}</div>
    ${it.isNew ? stopHtml(it) : ''}
    ${ctx.mode === 'dehnen' ? `<details class="how"><summary>Regeln fürs Dehnen</summary><div class="how-body"><ul>${day.stretch.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul><p class="muted">${esc(day.stretch.honest)}</p></div></details>` : ''}
    ${it.url ? `<a class="btn small" href="${esc(safeUrl((ctx.data.settings?.fpLinks || {})[it.lessonId]) || safeUrl(it.url) || '#')}" target="_blank" rel="noopener">So sieht es aus (Video, Englisch)</a>` : ''}
    <button class="linkbtn" id="ask">${icon('coach')}Frage zu dieser Übung an den Coach</button>
    ${ctx.mode === 'training' && day.type === 'strength' ? '<details class="how"><summary>Schmerz-Regel</summary><div class="how-body"><p><b>0–3 von 10:</b> okay, weitermachen. <b>4:</b> leichter machen (weniger tief, weniger Wiederholungen). <b>Ab 5:</b> Übung aufhören.</p><p><b>Tut ein Punkt am Schienbeinknochen richtig weh:</b> nicht laufen und deinen Eltern Bescheid sagen. Das sollte sich ein Arzt anschauen.</p></div></details>' : ''}
    ${ctx.mode === 'training' && day.type === 'fp' && day.fp ? fpInfo(day) : ''}
    <div class="t-nav"><button class="btn" data-act="prev" ${i === 0 ? 'disabled' : ''}>${icon('left')}Zurück</button><button class="btn" data-act="skip" ${i === items.length - 1 ? 'disabled' : ''}>Weiter${icon('right')}</button></div>
    <div class="actionbar" id="action">${actionHtml(it)}</div>
  </main>`;
  app.innerHTML = html;
  bind(it);
  mountMedia(it);
}

const canFb = (it) => !(it.exId?.endsWith('0') && !it.extra) && !it.extra && !it.stretch && it.kind !== 'lesson';
const wantsFb = (it) => isDone(it) && canFb(it);
const THUMBS = [['hoch', 'Mag ich'], ['runter', 'Mag ich nicht']];
/** Nur bei neuen Übungen: tut es weh, kommt sofort die alte Übung zurück. */
function stopHtml(it) {
  const on = (ctx.data.stops || []).includes(it.exId);
  return on ? `<div class="hint">${icon('info')}<p>Gemeldet: Diese Übung tut dir weh. Mach sie heute nicht weiter. Ab dem nächsten Mal kommt für 2 Wochen die alte Übung.</p></div><button class="linkbtn" data-stop="weiter">${icon('undo')}Doch nicht, war ein Versehen</button>`
    : '<button class="linkbtn" data-stop="stopp">Die Übung tut mir weh</button>';
}

function fbRow(it, fb) {
  const t = (ctx.data.thumbs || {})[it.exId];
  return `${it.isNew ? `<div class="fb"><span>Neue Übung:</span>${THUMBS.map(([v, l]) => `<button class="chip ${t === v ? 'on' : ''}" data-thumb="${v}" aria-pressed="${t === v}">${l}</button>`).join('')}</div>` : ''}<div class="fb"><span>Wie war's?</span>${[['leicht', 'zu leicht'], ['ok', 'passt'], ['schwer', 'zu schwer']].map(([v, l]) => `<button class="chip ${fb[it.exId] === v ? 'on' : ''}" data-fb="${v}">${l}</button>`).join('')}</div>`;
}

function fpInfo(day) {
  const fp = day.fp;
  const links = ctx.data.settings?.fpLinks || {};
  return `<details class="how"><summary>Über das Lockern</summary><div class="how-body">
    <p>${esc(fp.text)}</p><p>${esc(PLAN.fp.intro)}</p><p><b>Du brauchst:</b> ${esc(fp.tools)}</p><p><b>Regeln fürs Rollen:</b> ${esc(PLAN.fp.rollRules)}</p>
    ${fp.videos.length ? `<p class="small">${esc(PLAN.fp.explain)}</p><ul>${fp.videos.map((v) => `<li><a href="${esc(links[v.lessonId] || v.url)}" target="_blank" rel="noopener">${esc(v.name)}</a></li>`).join('')}</ul><a class="btn small" href="${esc(fp.weekUrl)}" target="_blank" rel="noopener">Kurs-Woche öffnen (freiwillig, Englisch)</a>` : ''}
  </div></details>`;
}

/** Sind wir noch in diesem Training? (nicht zurückspringen, wenn man schon woanders ist) */
const here = () => (location.hash.startsWith(`#${ctx.mode}/${ctx.date}`) || location.hash === `#${ctx.mode}`) && !!document.getElementById('seg');

/** Nur Sätze, Segmente und Knopf neu zeichnen – das Video läuft weiter. */
function refreshParts(it) {
  if (!here()) return;
  const chips = app.querySelector('.chips-inline'); const pill = chips?.querySelector('.pill.green');
  if (chips && isDone(it) && !pill) chips.insertAdjacentHTML('beforeend', `<span class="pill green">${icon('check')}Erledigt</span>`);
  else if (pill && !isDone(it)) pill.remove();
  document.getElementById('seg').innerHTML = segHtml();
  document.getElementById('sets').innerHTML = setsHtml(it);
  document.getElementById('action').innerHTML = actionHtml(it);
  document.getElementById('fbwrap').innerHTML = wantsFb(it) ? fbRow(it, ctx.data.feedback || {}) : '';
  bindParts(it);
}

/** Offline geöffnet: erst den echten Stand holen, sonst überschreibt der erste Haken gespeicherte Sätze. */
async function reconnect() {
  const { date, mode, i } = ctx; const at = viewKey();
  let d;
  try { d = await loadDay(date); } catch (e) { renderLogin(e.message); return false; }
  if (viewKey() !== at) return false;
  if (d.offline) { toast('Kein Netz: Haken geht gerade nicht. Versuch es gleich nochmal.', 4000); return false; }
  state.data = d; await renderTraining(date, i, mode);
  toast('Wieder online. Tipp nochmal.', 4000);
  return false;
}
async function save(id, value) {
  const c = ctx;
  if (c.data.offline) return reconnect();
  const lower = value < (c.data.done[id] || 0);
  let ok;
  try { ok = await saveDone(c.data, c.date, id, value); } catch (e) { renderLogin(e.message); return false; }
  if (!ok) { toast('Kein Netz: Haken nicht gespeichert. Tipp nochmal.', 4000); return false; }
  // Ganze Einheit: wird etwas aus der kurzen Version zurückgenommen, gilt die nicht mehr als geschafft
  if (lower && !c.data.mini && c.data.done['day:mini'] && c.mode === 'training') {
    try { const m = await api(`/day?date=${c.date}&mini=1`); if ((m.day.items || []).some((x) => x.id === id)) await saveDone(c.data, c.date, 'day:mini', 0); } catch { /* beim nächsten Mal */ }
  }
  // Kurze Version: ganzen Tag als geschafft melden, sobald alles abgehakt ist
  if (id !== 'day:mini' && c.data.mini && c.mode === 'training') {
    const all = c.items.every((x) => isDone(x)) ? 1 : 0;
    if (all !== (c.data.done['day:mini'] || 0)) await save('day:mini', all);
  }
  return true;
}

function afterExerciseDone(it) {
  if (!here()) return;
  toast(`${it.name}: fertig`);
  if (wantsFb(it)) ctx.pendingFb = { exId: it.exId, name: it.name, isNew: it.isNew };
  const nextOpen = ctx.items.findIndex((x, j) => j > ctx.i && !isDone(x));
  const any = nextOpen >= 0 ? nextOpen : ctx.items.findIndex((x) => !isDone(x));
  if (any >= 0) setTimeout(() => { if (here()) go(any); }, 450);
  else { ctx.pendingFb = null; refreshParts(it); }
}

function bind(it) {
  app.querySelector('#ask').onclick = () => askCoach(it);
  app.querySelectorAll('[data-pthumb]').forEach((b) => b.onclick = () => {
    const p = ctx.pendingFb;
    if (!p.half) { p.half = true; b.parentElement.remove(); } else { ctx.pendingFb = null; b.closest('.fbq').remove(); }
    sendThumb(p.exId, b.dataset.pthumb);
  });
  app.querySelectorAll('[data-stop]').forEach((b) => b.onclick = async () => {
    b.disabled = true;
    try {
      await api('/feedback', { method: 'POST', body: { date: ctx.date, ex_id: it.exId, value: b.dataset.stop } });
      ctx.data.stops = (ctx.data.stops || []).filter((x) => x !== it.exId);
      if (b.dataset.stop === 'stopp') ctx.data.stops.push(it.exId);
      renderShell();
    } catch (e) { b.disabled = false; toast(e.message); }
  });
  bindParts(it);
  app.querySelectorAll('[data-pfb]').forEach((b) => b.onclick = async () => {
    const p = ctx.pendingFb;
    if (p.isNew && !p.half) { p.half = true; b.parentElement.remove(); } else { ctx.pendingFb = null; b.closest('.fbq').remove(); }
    try { await api('/feedback', { method: 'POST', body: { date: ctx.date, ex_id: p.exId, value: b.dataset.pfb } }); (ctx.data.feedback ||= {})[p.exId] = b.dataset.pfb; toast(fbText(b.dataset.pfb)); } catch (e) { toast(e.message); }
  });
}
async function sendThumb(exId, v) {
  try { await api('/feedback', { method: 'POST', body: { date: ctx.date, ex_id: exId, value: v } }); (ctx.data.thumbs ||= {})[exId] = v; toast(v === 'hoch' ? 'Schön, sie bleibt.' : 'Notiert. Nach zweimal kommt die alte Übung zurück.'); return true; } catch (e) { toast(e.message); return false; }
}
const fbText = (v) => (v === 'leicht' ? 'Notiert. Zweimal „zu leicht“ → nächste Stufe.' : v === 'schwer' ? 'Notiert. Nächstes Mal leichter.' : 'Gut so!');

function bindParts(it) {
  const steps = stepsOf(it);
  const full = fullOf(it);
  app.querySelectorAll('[data-seg]').forEach((b) => b.onclick = () => go(+b.dataset.seg));
  const stepDone = async () => {
    const k = doneVal(it);
    const st = steps[k];
    const n = Math.min(k + 1, full);
    vibrate(30);
    const offline = ctx.data.offline;
    const p = save(it.id, n);
    if (offline || ctx.items[ctx.i] !== it) { await p; return; } // Übung wurde während des Timers gewechselt
    refreshParts(it);
    const nx = steps[n];
    if (n < full && st && st.pause) startPause(st, nx); // Pause läuft sofort, auch bei langsamem Netz
    const ok = await p;
    if (!here() || ctx.items[ctx.i] !== it) return;
    if (!ok) { stopTimer(); return refreshParts(it); }
    if (n >= full) { if (isDone(it)) afterExerciseDone(it); return; }
    if (!(st && st.pause)) toast(`Jetzt: ${nx.label}`);
  };
  const startPause = (st, nx) => startTimer(st.pause, it.stretch ? 'Seite wechseln' : 'Pause', null, { kind: 'pause', next: `Gleich: ${nx.label}` });
  const doSet = () => {
    if (Date.now() < tapLock) return; // Doppel-Tipp zählt nur einmal
    tapLock = Date.now() + 700;
    const k = doneVal(it);
    const st = steps[k];
    if (!st) return;
    const nx = steps[k + 1];
    if (st.holds) return startTimerSeq(st.holds, stepDone);
    if (st.hold) return startTimer(st.hold, st.label, stepDone, { kind: 'hold', next: nx ? `Danach: ${st.pause && !it.stretch ? 'Pause, dann ' : ''}${nx.label}` : 'Letzter Satz!' });
    return stepDone();
  };
  app.querySelectorAll('.setb').forEach((b) => b.onclick = () => {
    const j = +b.dataset.set;
    const k = doneVal(it);
    if (j === k) doSet();
    else if (j > k) toast(`Erst: ${steps[k].label}`);
  });
  const act = (a) => app.querySelector(`[data-act="${a}"]`);
  if (act('set')) act('set').onclick = doSet;
  if (act('tick')) act('tick').onclick = async () => { if (!(await save(it.id, 1))) return refreshParts(it); vibrate(15); afterExerciseDone(it); };
  if (act('untick')) act('untick').onclick = async () => { await save(it.id, 0); refreshParts(it); };
  if (act('next')) act('next').onclick = () => { const n = ctx.items.findIndex((x, j) => j !== ctx.i && !isDone(x)); go(n >= 0 ? n : ctx.i + 1); };
  if (act('prev')) act('prev').onclick = () => go(ctx.i - 1);
  if (act('skip')) act('skip').onclick = () => go(ctx.i + 1);
  if (act('undo')) act('undo').onclick = async () => { await save(it.id, Math.max(0, doneVal(it) - 1)); refreshParts(it); };
  if (act('all')) act('all').onclick = async () => {
    if (!confirm(`Alle ${full} Sätze von „${it.name}“ auf einmal abhaken?`)) return;
    if (!(await save(it.id, full))) return refreshParts(it);
    afterExerciseDone(it);
  };
  app.querySelectorAll('[data-thumb]').forEach((b) => b.onclick = async () => { if (await sendThumb(it.exId, b.dataset.thumb)) refreshParts(it); });
  app.querySelectorAll('[data-fb]').forEach((b) => b.onclick = async () => {
    try {
      await api('/feedback', { method: 'POST', body: { date: ctx.date, ex_id: it.exId, value: b.dataset.fb } });
      (ctx.data.feedback ||= {})[it.exId] = b.dataset.fb;
      toast(fbText(b.dataset.fb));
      refreshParts(it);
    } catch (e) { toast(e.message); }
  });
}

/** Grund-Übung aus dem Plan (für den Vergleich: hat die aktuelle Dosis eine Variante?) */
let baseNames = null;
function baseName(exId) {
  if (!baseNames) {
    baseNames = {};
    const all = [...(PLAN.strength?.A?.exercises || []), ...(PLAN.strength?.B?.exercises || []), ...Object.values(PLAN.extraExercises || {}).flat(), ...(PLAN.newExercises || [])];
    for (const e of all) if (e?.id && !(e.id in baseNames)) baseNames[e.id] = e.name;
  }
  return baseNames[exId];
}
/**
 * Video-Schlüssel: zuerst „exId:Variante“ (z. B. „A4:Brücke auf einem Bein“), dann „exId“.
 * Das exId-Video nur, wenn die Übung gerade KEINE Variante hat – sonst zeigt es die falsche Ausführung.
 */
export function pickVideo(idx, it) {
  if (!idx) return { key: null, v: null };
  if (it.videoKey) return { key: it.videoKey, v: idx[it.videoKey] || null };
  if (it.exId) {
    const base = baseName(it.exId);
    const hasVariant = !!base && it.name !== base;
    if (hasVariant) {
      const k = `${it.exId}:${it.name}`;
      return { key: it.exId, v: idx[k] || null };
    }
    const one = /einbeinig/i.test(it.doseText || '') && idx[`${it.exId}:einbeinig`]; // Stufe auf einem Bein, eigener Film
    if (one) return { key: it.exId, v: one };
    return { key: it.exId, v: idx[it.exId] || null };
  }
  const k = it.station || it.lessonId;
  return { key: k, v: k ? idx[k] || null : null };
}

/** Wo sich die Übung heute vom Video unterscheidet: [Übung, Test auf Dosis + Gewicht + Name, Hinweis] */
const VIDEO_HINTS = [
  ['A2', /einbeinig.*Hantel/i, 'Im Video ohne Hantel. Du nimmst heute eine Hantel in die Hand auf der Seite vom Standbein.'],
  ['A3', /Ausfallschritt mit Hanteln/i, 'Im Video ohne Hanteln. Bei dir hängen heute zwei Hanteln locker an den Armen.'],
  ['A3', /Buch.*später|später.*Buch/i, 'Fang ohne Hanteln an, so wie im Video.'],
  ['B1', /Augen zu/i, 'Heute schwerer als im Video: Augen zu oder auf einem Kissen. Stell dich neben eine Wand.'],
  ['B4', /auf einem Bein/i, 'Heute stehst du dabei auf einem Bein.'],
  ['B5', /auf dem Boden/i, 'Heute mit den Händen auf dem Boden, nicht erhöht.'],
  ['N1', /halb tief/i, 'Heute nur halb so tief wie im Video.'],
  ['N1', /Hantel/i, 'Heute mit einer Hantel in der Hand.'],
  ['N2', /halben Strecke/i, 'Heute nur halb so weit wie im Video.'],
  ['N2', /gekreuzt/i, 'Heute mit gekreuzten Armen vor der Brust.'],
  ['N4', /halb tief/i, 'Heute nur halb so tief wie im Video.'],
  ['N4', /Hantel/i, 'Heute mit einer Hantel vor der Brust.'],
  ['N6', /halb strecken/i, 'Streck das Bein heute nur halb so weit wie im Video.'],
  ['N6', /1 kg/i, 'Heute mit einer 1-kg-Hantel in jeder Hand.'],
  ['N7', /Hände auf der Stufe/i, 'Heute mit den Händen auf der Stufe und nur halb tief.'],
  ['N7', /Füße auf/i, 'Heute mit den Füßen auf der untersten Stufe.'],
  ['N8', /Hand an der Wand/i, 'Halt dich heute mit einer Hand an der Wand fest.'],
];
function videoHint(it) {
  const s = `${it.name} ${it.doseText || ''} ${it.weight || ''}`;
  return VIDEO_HINTS.find(([id, re]) => id === it.exId && re.test(s))?.[2] || null;
}

/** Video aus public/videos/index.json – sonst Schritte als Liste */
async function mountMedia(it) {
  const box = document.getElementById('media');
  const idx = await loadVideos();
  if (!box.isConnected || ctx.items[ctx.i] !== it) return;
  const { key, v } = pickVideo(idx, it);
  if (!v) { box.innerHTML = stepsFallback(it); return; }
  const chapters = Array.isArray(v.chapters) ? v.chapters : [];
  box.innerHTML = `<div class="video">
      <video playsinline muted loop preload="metadata" ${reduced() ? '' : 'autoplay'} ${v.poster ? `poster="${esc(videoUrl(v.poster))}"` : ''} src="${esc(videoUrl(v.src, `${key}.mp4`))}" aria-label="Video: ${esc(it.name)}"></video>
    </div>
    ${videoHint(it) ? `<p class="v-hint"><b>Heute anders:</b> ${esc(videoHint(it).replace(/^Heute /, '').replace(/^./, (c) => c.toUpperCase()))}</p>` : ''}
    <div class="v-row${chapters.length > 3 ? ' many' : ''}"><div class="v-ctrls"><button class="round" data-v="back" aria-label="5 Sekunden zurück">${icon('back5')}</button><button class="round" data-v="play" aria-label="Pause">${icon('pause')}</button></div>
    ${chapters.length ? `<div class="chapters" role="group" aria-label="Schritte im Video">${chapters.map((c, k) => `<button data-ch="${k}" class="${/fehler/i.test(c.label) ? 'wrong' : ''}"><i></i><span>${esc(c.label)}</span></button>`).join('')}</div>` : ''}</div>
    ${chapters.length ? `
    <p class="ch-text" aria-live="polite"></p>` : ''}`;
  const vid = box.querySelector('video');
  const play = box.querySelector('[data-v="play"]');
  const setPlayIcon = () => { const p = vid.paused; play.innerHTML = icon(p ? 'play' : 'pause'); play.setAttribute('aria-label', p ? 'Abspielen' : 'Pause'); };
  play.onclick = () => { if (vid.paused) vid.play().catch(() => {}); else vid.pause(); };
  box.querySelector('[data-v="back"]').onclick = () => { vid.currentTime = Math.max(0, vid.currentTime - 5); };
  vid.addEventListener('play', setPlayIcon); vid.addEventListener('pause', setPlayIcon);
  vid.addEventListener('error', () => { box.innerHTML = stepsFallback(it); }, { once: true });
  setPlayIcon();
  if (chapters.length) {
    const btns = [...box.querySelectorAll('[data-ch]')];
    const txt = box.querySelector('.ch-text');
    let cur = -1;
    const upd = () => {
      let k = 0;
      chapters.forEach((c, j) => { if (vid.currentTime + 0.05 >= (+c.t || 0)) k = j; });
      if (k === cur) return;
      cur = k;
      btns.forEach((b, j) => { b.classList.toggle('on', j === k); b.classList.toggle('past', j < k); });
      txt.textContent = chapters[k].text || '';
    };
    btns.forEach((b) => b.onclick = () => { vid.currentTime = +chapters[+b.dataset.ch].t || 0; vid.play().catch(() => {}); upd(); });
    vid.addEventListener('timeupdate', upd);
    upd();
  }
}

/** Frage an den Coach direkt aus der Übung (POST /note) */
function askCoach(it) {
  const n = ctx.i + 1;
  openSheet(`<div class="sheet-body">
    <div class="sheet-kicker">${icon('coach')}Frage an den Coach</div>
    <label class="f" for="ask-text">Deine Frage zu „${esc(it.name)}“</label>
    <textarea class="in" id="ask-text" name="frage" rows="4" autocomplete="off" placeholder="Schreib hier deine Frage …"></textarea>
    <button class="btn primary block" id="ask-send">Frage senden</button>
    <p class="small muted" id="ask-reply" aria-live="polite">${esc(replyPromise())}</p>
  </div>`, {
    label: 'Frage an den Coach',
    onBind: (el) => {
      const ta = el.querySelector('#ask-text');
      setTimeout(() => { ta.focus(); }, 60);
      el.querySelector('#ask-send').onclick = async (ev) => {
        const q = ta.value.trim();
        if (q.length < 3) { ta.focus(); return toast('Schreib noch kurz deine Frage dazu.'); }
        const text = `Übung ${n} (${it.name}): ${q}`;
        ev.target.disabled = true; ev.target.textContent = 'Sende …';
        try {
          const r = await api('/note', { method: 'POST', body: { date: today(), text } });
          toast(r.coach || r.promise || replyPromise(), 4500);
          closeSheet();
        } catch (e) { toast(e.message); ev.target.disabled = false; ev.target.textContent = 'Frage senden'; }
      };
    },
  });
}
