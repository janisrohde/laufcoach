// Kapseln: heute abhaken, Wochen-Box füllen, Produkte und Bestand
import { api, AuthError } from '../api.js';
import { app, esc, wdShort, dm } from '../core/state.js';
import { icon, nav, toast, spinner, openSheet, closeSheet, vibrate } from '../core/ui.js';
import { renderLogin } from './login.js';

const SLOT = { am: 'Nach dem Frühstück', pm: 'Am Abend' };
let k = null; let sel = null;
const colorOf = (id) => `var(--cap-${(Math.max(0, k.products.findIndex((p) => p.id === id)) % 8) + 1})`;
const qty = (c) => `${c.amount} ${c.amount === 1 ? c.unit : c.units}`;
const pill = (id) => `<i class="cap" style="--c:${colorOf(id)}" aria-hidden="true"></i>`;

async function send(path, body, msg) {
  try { k = await api(path, { method: 'POST', body }); if (location.hash === '#kapseln') draw(); if (msg) toast(msg); return true; } catch (e) {
    if (e instanceof AuthError) { closeSheet(); renderLogin(e.message); } else toast(e.message, 4500);
    return false;
  }
}

/** Hinweis direkt beim Abhaken */
const tell = (id) => {
  const p = k.products.find((x) => x.id === id) || {};
  return p.maxPerWeek ? '. Sag deinen Eltern, dass du das nimmst.' : p.limitMg && !p.unitMg ? '. Trag erst unten die mg vom Etikett ein, dann nimm sie.' : '';
};
function todayHtml() {
  if (k.sunday) return `<section class="card"><h2>Heute ist frei</h2><p class="sub">Sonntags nimmst du nichts. Füll dafür unten die Box für die neue Woche.</p></section>`;
  if (!k.items.length) return '<section class="card"><h2>Heute ist nichts dran</h2><p class="sub">Unten kannst du sehen, was eingeschaltet ist.</p></section>';
  return `<section class="card caps-today"><h2>Heute</h2>${Object.keys(SLOT).map((s) => {
    const list = k.items.filter((c) => c.slot === s);
    return list.length ? `<h3 class="slot">${SLOT[s]}</h3>${list.map((c) => `<button class="take ${c.taken ? 'done' : ''}" data-take="${c.id}" aria-pressed="${c.taken}">${pill(c.id)}<span class="grow"><b>${esc(c.name)}</b><small>${qty(c)}${c.sport ? ', weil heute Training ist' : ''}${tell(c.id)}</small></span><span class="tickbox">${c.taken ? icon('check') : ''}</span></button>`).join('')}` : '';
  }).join('')}</section>`;
}

function boxHtml() {
  const day = k.days.find((d) => d.date === sel) || k.days[0];
  const cell = (d, s) => {
    const list = d.items.filter((c) => c.slot === s);
    return `<span class="well">${list.map((c) => pill(c.id).repeat(c.amount)).join('')}</span>`;
  };
  const chg = k.changed;
  return `<section class="card"><div class="row-head"><div class="grow"><h2>Deine Box</h2><div class="sub">${dm(k.days[0].date)} bis ${dm(k.days[5].date)}${k.filledAt && !chg.length ? ', gefüllt' : ''}</div></div>${k.filledAt && !chg.length ? `<span class="pill green">${icon('check')}Gefüllt</span>` : ''}</div>
    ${chg.length ? `<div class="hint">${icon('info')}<p><b>${chg.map(wdShort).join(', ')} geändert.</b> Dein Training ist anders. Leg das Fach neu, dann tippe auf „Fächer stimmen wieder“.</p></div>` : ''}
    <div class="pillbox"><div class="pb-side" aria-hidden="true"><span></span><span>früh</span><span>abends</span></div>${k.days.map((d) => `<button class="pb-day ${d.date === day.date ? 'on' : ''} ${d.date < k.today ? 'past' : ''} ${chg.includes(d.date) ? 'chg' : ''}" data-day="${d.date}" aria-pressed="${d.date === day.date}" aria-label="${wdShort(d.date)}: ${d.items.map((c) => `${qty(c)} ${esc(c.name)}`).join(', ') || 'leer'}${chg.includes(d.date) ? ', geändert' : ''}"><b>${wdShort(d.date)}</b>${cell(d, 'am')}${cell(d, 'pm')}</button>`).join('')}</div>
    <div class="pb-detail" aria-live="polite"><h3>${wdShort(day.date)} ${dm(day.date)}</h3>${Object.keys(SLOT).map((s) => { const l = day.items.filter((c) => c.slot === s); return `<p><b>${SLOT[s]}:</b> ${l.length ? l.map((c) => `${qty(c)} ${esc(c.name)}`).join(', ') : 'nichts'}</p>`; }).join('')}</div>
    ${k.pack.length ? `<details class="how"><summary>Das brauchst du zum Füllen</summary><div class="how-body">${k.pack.map((p) => `<p class="pack">${pill(p.id)}<b>${p.total}</b> ${esc(p.name)}</p>`).join('')}</div></details>` : ''}
    ${!k.filledAt || chg.length ? `<button class="btn primary block" id="filled">${chg.length ? 'Fächer stimmen wieder' : 'Box ist gefüllt'}</button>` : '<button class="linkbtn center" id="unfill">Doch nicht gefüllt</button>'}
  </section>`;
}

const left = (p) => (p.daysLeft == null ? '' : p.daysLeft === 0 ? 'leer' : p.daysLeft >= 180 ? 'reicht über 6 Monate' : `reicht ${p.daysLeft} Tage`);
const missing = (p) => (p.blocked ? 'nicht für Jugendliche, steht auf der Dose' : p.needsOk && !p.ok ? 'fehlt: Haken „geklärt“' : p.needsLabel && !p.label.trim() ? 'fehlt: Dosis vom Etikett' : p.needsEvery && !p.everyDays ? 'fehlt: alle wie viele Tage' : 'kannst du einschalten');
function productsHtml() {
  const row = (p) => `<button class="prod" data-prod="${p.id}">${pill(p.id)}<span class="grow"><b>${esc(p.name)}</b><small>${p.on ? [SLOT[p.slot], left(p)].filter(Boolean).join(', ') : missing(p)}</small></span>${p.on && p.daysLeft != null && p.daysLeft <= 14 ? '<span class="pill yellow">bald leer</span>' : ''}${icon('right', 'go')}</button>`;
  const on = k.products.filter((p) => p.on); const off = k.products.filter((p) => !p.on);
  return `<section class="card"><h2>Alle Produkte</h2>${on.length ? `<h3 class="slot">In deinem Plan</h3>${on.map(row).join('')}` : ''}${off.length ? `<h3 class="slot">Nicht im Plan</h3>${off.map(row).join('')}` : ''}</section>`;
}

function openProduct(id) {
  const p = k.products.find((x) => x.id === id);
  openSheet(`<div class="sheet-body">
    <h2 class="sheet-title">${esc(p.name)}</h2>
    ${p.why ? `<p>${esc(p.why)}</p>` : ''}${p.advice ? `<p class="muted">${esc(p.advice)}</p>` : ''}
    <form id="pf" class="how-body">
      ${p.blocked ? `<div class="hint">${icon('info')}<p>${esc(p.blocked)}</p></div>` : ''}${p.needsOk && !p.blocked ? `<label class="check"><input type="checkbox" name="ok" ${p.ok ? 'checked' : ''}> Mit Eltern oder Arzt geklärt</label>` : ''}
      ${p.needsLabel && !p.blocked ? `<label class="f" for="p-label">Dosis vom Etikett</label><input class="in" id="p-label" name="label" maxlength="80" autocomplete="off" value="${esc(p.label)}" placeholder="So, wie es auf der Dose steht …">` : ''}
      ${p.needsEvery && !p.blocked ? `<label class="f" for="p-every">Alle wie viele Tage? (vom Etikett)</label><input class="in" id="p-every" name="everyDays" inputmode="numeric" autocomplete="off" value="${p.everyDays ?? ''}" placeholder="zum Beispiel 20 …">` : ''}
      ${p.limitMg ? `<label class="f" for="p-mg">Milligramm pro ${esc(p.unit)} (vom Etikett)</label><input class="in" id="p-mg" name="unitMg" inputmode="decimal" autocomplete="off" value="${p.unitMg ?? ''}">` : ''}
      <label class="f" for="p-stock">Wie viele hast du noch? (auch die in der Box)</label><input class="in" id="p-stock" name="stock" inputmode="numeric" autocomplete="off" value="${p.stock ?? ''}">
      <label class="check" ${p.blocked ? 'hidden' : ''}><input type="checkbox" name="on" ${p.on ? 'checked' : ''}> In meinem Plan</label>
      <button class="btn primary block">Speichern</button>
    </form></div>`, { label: p.name, onBind: (el) => {
    el.querySelector('#pf').onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target.elements; const b = { product: id, on: f.on.checked, stock: f.stock.value.trim() };
      if (!/^\d*$/.test(b.stock)) return toast('Bitte eine ganze Zahl eintragen, zum Beispiel 60.');
      if (f.ok) b.ok = f.ok.checked;
      if (f.label) b.label = f.label.value;
      if (f.everyDays) b.everyDays = f.everyDays.value.trim();
      if (f.unitMg) b.unitMg = f.unitMg.value.trim();
      if (await send('/kapseln/product', b, 'Gespeichert')) closeSheet();
    };
  } });
}

function draw() {
  app.innerHTML = `<main class="page" id="main"><header class="head compact"><h1 class="big">Kapseln</h1></header>
    ${k.warnings.map((w) => `<div class="hint">${icon('info')}<p>${esc(w)}</p></div>`).join('')}
    ${k.products.length ? todayHtml() + boxHtml() + productsHtml() : '<section class="card"><h2>Noch keine Produkte</h2><p class="sub">Claude trägt sie für dich ein.</p></section>'}
    <p class="aside">Vergessen? Lass es aus, nie doppelt nehmen. Verträgst du etwas nicht, lass es weg und sag es deinen Eltern. Kapseln ersetzen kein gutes Essen.</p>
  </main>`;
  app.querySelectorAll('[data-take]').forEach((b) => b.onclick = () => { b.disabled = true; vibrate(20); const c = k.items.find((x) => x.id === b.dataset.take); send('/kapseln/take', { date: k.today, product: c.id, on: !c.taken }).then((ok) => { if (!ok) b.disabled = false; }); });
  app.querySelectorAll('[data-day]').forEach((b) => b.onclick = () => { sel = b.dataset.day; const y = window.scrollY; draw(); window.scrollTo(0, y); app.querySelector(`[data-day="${sel}"]`).focus({ preventScroll: true }); });
  app.querySelectorAll('[data-prod]').forEach((b) => b.onclick = () => openProduct(b.dataset.prod));
  const f = app.querySelector('#filled'); if (f) f.onclick = () => send('/kapseln/box', { filled: true }, 'Box ist gefüllt');
  const u = app.querySelector('#unfill'); if (u) u.onclick = () => send('/kapseln/box', { filled: false });
}

export async function renderKapseln() {
  nav('kapseln');
  app.innerHTML = spinner();
  try { k = await api('/kapseln'); } catch (e) {
    if (e instanceof AuthError) return renderLogin(e.message);
    app.innerHTML = `<main class="page" id="main"><header class="head compact"><h1 class="big">Kapseln</h1></header><div class="hint soft">${icon('info')}<p>${esc(e.message)}. Die Kapseln brauchen Netz.</p></div></main>`; return;
  }
  if (location.hash !== '#kapseln') return;
  if (!k.days.some((d) => d.date === sel)) sel = k.days.some((d) => d.date === k.today) ? k.today : k.days[0]?.date;
  draw();
}
