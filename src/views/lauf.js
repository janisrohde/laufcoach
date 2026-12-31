// Lauf eintragen (#lauf/<datum>) – Logik wie bisher
import { api, AuthError } from '../api.js';
import { PLAN, getDay, formatLong } from '../../shared/plan.js';
import { parseTime } from '../../shared/coach.js';
import { app, state, esc, fmtSec, today, viewKey } from '../core/state.js';
import { nav, toast, slider, icon } from '../core/ui.js';
import { renderLogin } from './login.js';

const SPOTS = [['knie', 'Knie'], ['schienbein', 'Schienbein'], ['aussenknoechel', 'Knöchel außen'], ['innenknoechel', 'Knöchel innen'], ['ferse', 'Ferse'], ['wade', 'Wade'], ['grosszehe', 'Großzehe'], ['huefte', 'Hüfte'], ['schulter', 'Schulter'], ['sonstiges', 'Sonstiges']];

export async function renderRunForm(runId = null) {
  nav('heute');
  let data = null; const at = viewKey();
  try { data = await api(`/day?date=${state.date}`); state.data = data; } catch (e) { if (e instanceof AuthError) return renderLogin(e.message); }
  if (viewKey() !== at) return;
  const day = data?.day || getDay(state.date);
  const runs = data?.runs || [];
  const r = runs.find((x) => x.id === runId) || runs[0] || {};
  const wname = day.workout || r.workout || 'Locker (frei)';
  const w = PLAN.workouts[wname] || {};
  const sel = { rpe: r.rpe ?? null, where: new Set((r.pain_where || '').split(',').filter(Boolean)), side: r.pain_side || null, when: r.pain_when || null, gone: r.pain_gone || null };
  const back = state.date === today() ? '#heute' : `#heute/${state.date}`;
  const field = (id, label, ph, val, mode = 'numeric') => `<div><label class="f" for="${id}">${label}</label><input class="in" id="${id}" name="${id}" inputmode="${mode}" autocomplete="off" placeholder="${ph}" value="${val}"></div>`;
  app.innerHTML = `<main class="page" id="main">
    <header class="t-head"><a class="round" href="${back}" aria-label="Zurück">${icon('left')}</a><h1 class="t-title big-sub">Lauf eintragen</h1></header>
    ${!data ? `<div class="hint soft">${icon('info')}<p>Offline. Speichern geht erst wieder mit Netz.</p></div>` : ''}
    <section class="card"><div class="label">${esc(formatLong(state.date))}</div><h2>${esc(wname)}</h2>
      <p class="small muted">${r.source === 'strava' || r.source === 'garmin' ? 'Werte kommen von der Uhr. Du musst nur Gefühl und Schmerz ergänzen.' : 'Alles optional außer dem Gefühl. Werte findest du in Garmin Connect.'}</p>
      <div class="grid2">
        ${field('dur', 'Dauer (min:s)', '45:30 …', r.duration_s ? fmtSec(r.duration_s) : '', 'text')}
        ${field('dist', 'Distanz (km)', '7,2 …', r.distance_m ? (r.distance_m / 1000).toFixed(2).replace('.', ',') : '', 'decimal')}
        ${field('hr', 'Ø-Puls', '158 …', r.hr_avg ?? '')}
        ${field('hrmax', 'Max-Puls', '175 …', r.hr_max ?? '')}
        ${field('cad', 'Ø-Schrittfrequenz', '170 …', r.cadence ?? '')}
        ${w.test ? field('test', esc(w.testLabel), w.test === 'threshold' ? '176 …' : w.test === '5k' ? '22:30 …' : '6:15 …', esc(r.test_value ?? ''), 'text') : ''}
      </div>
    </section>
    <section class="card"><h2>Wie hat es sich angefühlt?</h2><p class="small muted">1 = super leicht · 10 = am Limit</p>
      <div class="faces" role="group" aria-label="Gefühl 1 bis 10">${Array.from({ length: 10 }, (_, i) => `<button data-rpe="${i + 1}" class="${sel.rpe === i + 1 ? 'on' : ''}">${i + 1}</button>`).join('')}</div>
      <div class="scale-l small muted"><span>leicht</span><span>Limit</span></div>
    </section>
    <section class="card"><h2>Hat etwas wehgetan oder gezwickt?</h2>
      ${slider('pain', 'Schmerz (0 = nichts)', r.pain ?? 0)}
      <div id="painmore" ${(r.pain ?? 0) > 0 ? '' : 'hidden'}>
        <div class="mini-label">Wo?</div><div class="chips" id="where">${SPOTS.map(([k, l]) => `<button class="chip ${sel.where.has(k) ? 'on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>
        <div class="mini-label">Welche Seite?</div><div class="chips" id="side">${['links', 'rechts', 'beide'].map((s) => `<button class="chip ${sel.side === s ? 'on' : ''}" data-k="${s}">${s}</button>`).join('')}</div>
        <div class="mini-label">Wann?</div><div class="chips" id="when">${[['anfang', 'am Anfang'], ['waehrend', 'während'], ['ende', 'am Ende'], ['danach', 'danach']].map(([k, l]) => `<button class="chip ${sel.when === k ? 'on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>
        <div class="mini-label">War es schnell wieder weg?</div><div class="chips" id="gone">${[['schnell', 'ja, nach ≤ 1 h weg'], ['noch', 'nein, ist noch da']].map(([k, l]) => `<button class="chip ${sel.gone === k ? 'on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>
      </div>
      <label class="f" for="note">Notiz</label><textarea class="in" id="note" name="note" autocomplete="off" placeholder="Wetter, Strecke, Gefühl …">${esc(r.source === 'strava' && !r.rpe ? '' : r.note ?? '')}</textarea>
    </section>
    <button class="btn primary block" id="save">Lauf speichern</button>
    <a class="btn block" id="cancel" href="${back}">Abbrechen</a>
    <div id="reply" aria-live="polite"></div>
  </main>`;
  app.querySelectorAll('[data-rpe]').forEach((b) => b.onclick = () => { sel.rpe = +b.dataset.rpe; app.querySelectorAll('[data-rpe]').forEach((x) => x.classList.toggle('on', x === b)); });
  const painEl = app.querySelector('#s-pain');
  painEl.addEventListener('input', () => { app.querySelector('#painmore').hidden = !(+painEl.value > 0); });
  app.querySelectorAll('#where .chip').forEach((c) => c.onclick = () => { const k = c.dataset.k; sel.where.has(k) ? sel.where.delete(k) : sel.where.add(k); c.classList.toggle('on'); });
  for (const g of ['side', 'when', 'gone']) {
    app.querySelectorAll(`#${g} .chip`).forEach((c) => c.onclick = () => { sel[g] = sel[g] === c.dataset.k ? null : c.dataset.k; app.querySelectorAll(`#${g} .chip`).forEach((x) => x.classList.toggle('on', x.dataset.k === sel[g])); });
  }
  app.querySelector('#save').onclick = async () => {
    if (!sel.rpe) { toast('Bitte noch das Gefühl (1–10) antippen.'); return; }
    const dist = app.querySelector('#dist').value.replace(',', '.');
    const val = (id) => app.querySelector(id).value.trim();
    const durTxt = val('#dur');
    const dur = /^\d{1,3}$/.test(durTxt) ? +durTxt * 60 : parseTime(durTxt); // „45“ = 45 Minuten
    if (durTxt && !(dur >= 60 && dur <= 36000)) return toast('Dauer bitte so eintragen: 45:30 (Minuten:Sekunden).', 4000);
    if (dist && !(parseFloat(dist) >= 0.1 && parseFloat(dist) <= 60)) return toast('Distanz bitte in km eintragen, zum Beispiel 7,2.', 4000);
    for (const id of ['#hr', '#hrmax']) if (val(id) && !(+val(id) >= 60 && +val(id) <= 230)) return toast('Der Puls muss zwischen 60 und 230 liegen.', 4000);
    const body = {
      id: r.id || undefined, date: state.date, workout: wname,
      duration_s: dur, distance_m: dist ? Math.round(parseFloat(dist) * 1000) : null,
      hr_avg: app.querySelector('#hr').value, hr_max: app.querySelector('#hrmax').value, cadence: app.querySelector('#cad').value,
      test_value: app.querySelector('#test')?.value || null, rpe: sel.rpe, pain: +painEl.value,
      pain_where: +painEl.value > 0 ? [...sel.where].join(',') || null : null, pain_side: +painEl.value > 0 ? sel.side : null,
      pain_when: +painEl.value > 0 ? sel.when : null, pain_gone: +painEl.value > 0 ? sel.gone : null, note: app.querySelector('#note').value,
    };
    const sv = app.querySelector('#save');
    sv.disabled = true; sv.textContent = 'Speichere …';
    try {
      const res = await api('/run', { method: 'POST', body });
      state.data = null;
      const up = res.upcoming || [];
      app.querySelector('#reply').innerHTML = `<section class="card note good"><div class="label">Gespeichert</div>${res.coach ? `<p class="coach-text">${esc(res.coach)}</p>` : ''}
        ${(res.messages || []).map((m) => `<p>${esc(m.text)}</p>`).join('')}
        ${up.length ? `<details class="how"><summary>Was sich ändert (${up.length})</summary><div class="how-body">${up.map((u) => `<p><b>${esc(u.label)}:</b> ${esc(u.reasons.join(' '))}</p>`).join('')}</div></details>` : res.coach ? '' : '<p>Alles gut. Der Plan bleibt, wie er ist.</p>'}
        <a class="btn primary block" href="${back}">Fertig</a></section>`;
      sv.hidden = true; app.querySelector('#cancel').hidden = true;
      app.querySelector('#reply').scrollIntoView({ behavior: 'smooth' });
    } catch (e) { if (e instanceof AuthError) return renderLogin(e.message); toast(e.message); sv.disabled = false; sv.textContent = 'Lauf speichern'; }
  };
}
