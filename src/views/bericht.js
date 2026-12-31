// Wochenbericht (#bericht) – auch aus der Sonntags-Benachrichtigung
import { api, AuthError } from '../api.js';
import { app, state, esc, today } from '../core/state.js';
import { nav, spinner } from '../core/ui.js';
import { subHead } from './mehr.js';
import { renderLogin } from './login.js';

// Ampel als Punkte: Grün, Gelb, „Pause“ in Lila-Grau (kein Rot in der App)
const AMP = { gruen: ['ok', 'Grün'], gelb: ['warn', 'Gelb'], rot: ['sick', 'Pause'], '–': ['none', 'kein Check'] };
const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export async function renderReport() {
  nav('mehr');
  app.innerHTML = spinner();
  let r;
  try { r = await api(`/report?date=${today()}`); } catch (e) { if (e instanceof AuthError) return renderLogin(e.message); app.innerHTML = `<main class="page">${subHead('Wochenbericht')}<div class="hint soft"><p>${esc(e.message)}. Der Bericht braucht Netz.</p></div></main>`; return; }
  const tile = (l, v) => `<div class="tile"><span class="stat-l">${l}</span><span class="stat-v">${v}</span></div>`;
  app.innerHTML = `<main class="page" id="main">${subHead(`Wochenbericht${r.week >= 1 && r.week <= 24 ? ` · Woche ${r.week > 12 ? r.week - 12 : r.week}` : ''}`)}
    <section class="tiles">
      ${tile('Erledigt', `${r.done}<small>von ${r.planned}</small>`)}
      ${tile('Kilometer', String(r.km ?? 0).replace('.', ','))}
      ${tile('Ø-Puls locker', r.easyHr ?? '–')}
      ${tile('Längster Lauf', `${String(r.longest || '–').replace('.', ',')}<small>km</small>`)}
    </section>
    <section class="card"><div class="label">Morgen-Check Mo–So</div>
      <div class="amp">${(r.ampel || []).map((a, i) => { const [c, l] = AMP[a] || AMP['–']; return `<div><i class="dot big ${c}" aria-hidden="true"></i><small>${WD[i] || ''}</small><span class="sr">${l}</span></div>`; }).join('')}</div></section>
    <section class="card note"><div class="label">Coach für nächste Woche</div><p>${esc(r.coach)}</p></section>
    ${(r.nextMessages || []).map((m) => `<div class="hint">${esc(m.text)}</div>`).join('')}
  </main>`;
}
