// Kalender: Monat mit R / K / –, Monats-Balken (Ist + Soll), Tages-Sheet
import { AuthError } from '../api.js';
import { app, esc, today, dayLabel, wdShort, viewKey } from '../core/state.js';
import { icon, nav, spinner, openSheet, closeSheet } from '../core/ui.js';
import { loadMonth } from '../core/data.js';
import { statsHtml } from './heute.js';
import { renderLogin } from './login.js';

const monthName = (m) => new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${m}-15T12:00:00Z`));
const shiftMonth = (m, n) => { const d = new Date(`${m}-15T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
const isTrain = (d) => d.type === 'run' || d.type === 'strength';

function cellState(d, known = true) {
  if (d.sick) return 'sick';
  if (d.paused) return 'rest';
  if (d.done) return 'done';
  if (d.today && (isTrain(d) || d.type === 'fp')) return 'today';
  if (isTrain(d) && d.past) return known ? 'missed' : 'open';
  if (!isTrain(d)) return 'rest';
  return 'open';
}
const STATUS = { done: ['green', 'Geschafft'], today: ['cyan', 'Heute dran'], missed: ['', 'Nicht gemacht'], sick: ['sick', 'Krank'], rest: ['', 'Ruhetag'], open: ['', 'Kommt noch'] };

function statsOf(d) {
  if (d.type === 'run') return [d.hr && { label: 'Puls', value: String(d.hr) }, d.km && { label: 'Strecke', value: String(d.km).replace(/^ca\.\s*/, ''), unit: 'km', pre: 'ca.' }, d.minutes && { label: 'Dauer', value: String(d.minutes), unit: 'min' }].filter(Boolean);
  if (d.type === 'strength') return [d.exercises && { label: 'Übungen', value: String(d.exercises) }, d.minutes && { label: 'Dauer', value: String(d.minutes), unit: 'min' }].filter(Boolean);
  if (d.type === 'fp') return [{ label: 'Dauer', value: String(d.minutes || 12), unit: 'min' }];
  return [];
}

function barHtml(p, doneKnown) {
  const total = Math.max(p.total || 0, 1);
  const pct = (x) => Math.max(0, Math.min(100, (x / total) * 100));
  const lab = (x) => { const v = pct(x); return v < 32 ? 'left:0;transform:none' : v > 68 ? 'left:auto;right:0;transform:none' : `left:${v}%`; };
  const diff = p.expected - p.done;
  const say = !doneKnown ? 'Offline: Erledigtes wird gerade nicht angezeigt.' : diff <= 0 ? 'Du bist im Plan.' : diff === 1 ? 'Dir fehlt 1 Training zum Soll.' : `Dir fehlen ${diff} Trainings zum Soll.`;
  return `<section class="card mbar" aria-label="Monats-Fortschritt">
    <div class="mbar-top"><span class="mbar-num"><b>${p.done}</b> / ${p.total}</span><span class="sub">Trainings diesen Monat</span></div>
    <div class="mbar-area">
      ${doneKnown ? `<span class="mbar-ist" style="${lab(p.done)}">Da bist du</span>` : ''}
      <div class="mbar-track"><i style="transform:scaleX(${pct(p.done) / 100})"></i><span class="soll" style="left:${pct(p.expected)}%"></span>${doneKnown ? `<span class="ist" style="left:${pct(p.done)}%"></span>` : ''}</div>
      <span class="mbar-soll" style="${lab(p.expected)}">Hier solltest du sein</span>
    </div>
    <p class="sub">${esc(say)}${p.sickDays ? ` Krankheitstage zählen nicht (${p.sickDays}).` : ''}</p>
  </section>`;
}

export async function renderKalender(m) {
  nav('kalender');
  const month = /^\d{4}-\d{2}$/.test(m || '') ? m : today().slice(0, 7);
  app.innerHTML = spinner();
  let r; const at = viewKey();
  try { r = await loadMonth(month); } catch (e) { if (e instanceof AuthError) return renderLogin(e.message); throw e; }
  if (viewKey() !== at) return;
  const days = r.days;
  const lead = ((days[0]?.weekday ?? new Date(`${month}-01T12:00:00Z`).getUTCDay()) + 6) % 7;
  const doneKnown = !r.fallback || r.doneKnown;
  app.innerHTML = `<main class="page" id="main">
    <header class="cal-head">
      <button class="round" id="m-prev" aria-label="Monat davor">${icon('left')}</button>
      <h1 class="cal-title">${esc(monthName(month).split(' ')[0].toUpperCase())}<small>${month.slice(0, 4)}</small></h1>
      <button class="round" id="m-next" aria-label="Nächster Monat">${icon('right')}</button>
    </header>
    <div class="cal" role="grid" aria-label="${esc(monthName(month))}">
      ${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((w) => `<span class="cal-wd" aria-hidden="true">${w}</span>`).join('')}
      ${'<span class="cal-empty"></span>'.repeat(lead)}
      ${days.map((d, k) => { const st = cellState(d, doneKnown); return `<button class="cell ${st} t-${d.type}" data-k="${k}" aria-label="${esc(`${wdShort(d.date)} ${+d.date.slice(8)}.: ${d.title}, ${STATUS[st][1]}`)}"><small>${+d.date.slice(8)}</small><b>${esc(d.letter || '–')}</b>${st === 'done' ? icon('check', 'tick') : ''}</button>`; }).join('')}
    </div>
    <div class="legend" aria-hidden="true"><span><i class="sw done"></i>Gemacht</span><span><i class="sw today"></i>Heute</span><span><i class="sw missed"></i>Verpasst</span><span><i class="sw sick"></i>Krank</span></div>
    <p class="legend2 muted">R = Lauf · K = Kraft · – = Ruhe oder Lockern</p>
    ${barHtml(r.progress || { done: 0, expected: 0, total: 0 }, doneKnown)}
  </main>`;
  const goM = (n) => { location.hash = `#kalender/${shiftMonth(month, n)}`; };
  app.querySelector('#m-prev').onclick = () => goM(-1);
  app.querySelector('#m-next').onclick = () => goM(1);
  app.querySelectorAll('.cell').forEach((b) => b.onclick = () => openDay(days[+b.dataset.k], doneKnown));
}

function openDay(d, known) {
  const st = cellState(d, known);
  const lbl = dayLabel(d.date);
  const head = /^\D+$/.test(lbl) ? `${lbl} (${wdShort(d.date)} ${+d.date.slice(8)}.${+d.date.slice(5, 7)}.)` : lbl;
  const [cls, text] = STATUS[st];
  openSheet(`<div class="sheet-body">
    <div class="sheet-kicker">${icon(d.type === 'run' ? 'run' : d.type === 'strength' ? 'strength' : d.type === 'fp' ? 'fp' : 'rest')}${esc(head)}</div>
    <h2 class="sheet-title">${esc(d.title)}</h2>
    ${statsHtml(statsOf(d))}
    ${!isTrain(d) && d.type !== 'fp' ? '<p class="sub">Pause macht dich schneller.</p>' : ''}
    <p><span class="pill ${cls}">${st === 'done' ? icon('check') : ''}${text}</span></p>
    <a class="btn primary block" href="${d.date === today() ? '#heute' : `#heute/${d.date}`}">Öffnen</a>
  </div>`, { label: `${head}: ${d.title}`, onBind: (el) => el.querySelector('a.btn').addEventListener('click', closeSheet) });
}
