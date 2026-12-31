// Einstellungen: Benachrichtigungen, Schlaf-Link, FP-Woche, Läufe, Abmelden
import { api, AuthError, clearLocal } from '../api.js';
import { planWeek, expectedFpWeek } from '../../shared/plan.js';
import { app, state, esc, today, dm, timeOf, berlinDay } from '../core/state.js';
import { nav, toast, spinner } from '../core/ui.js';
import { enablePush, isStandalone, pushState } from '../core/push.js';
import { subHead } from './mehr.js';
import { renderLogin } from './login.js';
import { renderOnboarding } from './onboarding.js';

export async function renderSettings() {
  nav('mehr');
  app.innerHTML = spinner();
  let s;
  try { s = await api('/settings'); } catch (e) { if (e instanceof AuthError) return renderLogin(e.message); app.innerHTML = `<main class="page">${subHead('Einstellungen')}<div class="hint soft"><p>${esc(e.message)}. Einstellungen brauchen Netz.</p></div></main>`; return; }
  const pst = pushState(); const ps = s.pushStatus || {};
  const when = (iso) => `${berlinDay(iso) === today() ? 'heute' : dm(berlinDay(iso))} um ${timeOf(iso)} Uhr`;
  const pushText = !s.push ? 'Ausgeschaltet' : pst === 'denied' ? 'Vom iPhone blockiert' : pst === 'install' ? 'Erst zum Home-Bildschirm hinzufügen' : pst !== 'ok' || !ps.devices ? 'Noch nicht eingeschaltet' : 'An';
  const fpExpected = expectedFpWeek(Math.max(1, planWeek(today())));
  app.innerHTML = `<main class="page" id="main">${subHead('Einstellungen')}
    <section class="card"><h2>Nachrichten</h2>
      <p><b>${pushText}</b>${ps.lastOk ? `. Zuletzt zugestellt: ${when(ps.lastOk.at)}` : ''}</p>
      ${s.push && ps.errorText && pst !== 'install' ? `<div class="hint"><p>${esc(ps.errorText)} (${when(ps.lastError.at)})</p></div>` : ''}
      ${pst === 'denied' ? '<p class="small">iPhone-Einstellungen, dann Mitteilungen, dann Laufcoach, dann „Mitteilungen erlauben“.</p>' : ''}
      ${!isStandalone() ? '<ol class="steps small"><li>In Safari unten auf <b>Teilen</b> (Quadrat mit Pfeil).</li><li><b>Zum Home-Bildschirm</b> → Hinzufügen.</li><li>Die App <b>vom Home-Bildschirm</b> öffnen.</li><li>Hier auf „Nachrichten einschalten“ tippen.</li></ol>' : ''}
      <div class="row"><button class="btn ${pushText === 'An' ? '' : 'primary'}" id="allow">${pushText === 'An' ? 'Neu anmelden' : 'Nachrichten einschalten'}</button><button class="btn" id="test">Test senden</button></div>
      <label class="check"><input type="checkbox" id="push" ${s.push ? 'checked' : ''}> Nachrichten schicken</label>
      <div class="grid2"><div><label class="f" for="mw">Morgens Mo–Fr</label><input class="in" type="time" id="mw" value="${esc(s.morningWeek)}"></div><div><label class="f" for="me">Morgens Sa/So</label><input class="in" type="time" id="me" value="${esc(s.morningWeekend)}"></div></div>
      <details class="how"><summary>Welche Nachrichten?</summary><div class="how-body" id="kinds">${(s.notifyKinds || []).map((x) => `<div class="kind-row"><label class="check"><input type="checkbox" data-kind="${esc(x.id)}" ${s.notify.off.includes(x.id) ? '' : 'checked'}> ${esc(x.label)}</label>${['capsAM', 'capsPM', 'stretch', 'box'].includes(x.id) ? `<input class="in" type="time" data-time="${esc(x.id)}" value="${esc(x.time)}" aria-label="Uhrzeit: ${esc(x.label)}">` : ''}</div>`).join('')}<p class="small muted">Höchstens 5 Erinnerungen am Tag. Ist etwas abgehakt, kommt keine. Antworten von deinem Coach kommen immer.</p></div></details>
    </section>
    <section class="card"><div class="label">Schlaf von der Uhr</div>
      <p>${s.lastWellness ? `Zuletzt angekommen: <b>${dm(s.lastWellness.date)}</b>${s.lastWellness.sleep_min ? ` · ${Math.floor(s.lastWellness.sleep_min / 60)} h ${s.lastWellness.sleep_min % 60} min` : ''}${s.lastWellness.rhr ? ` · Ruhepuls ${s.lastWellness.rhr}` : ''}` : 'Noch keine Schlafdaten angekommen.'}</p>
      <p class="small muted">Der Kurzbefehl auf deinem iPhone schickt jeden Morgen deinen Schlaf aus Apple Health hierher. Dafür brauchst du diesen Link. Nur im Kurzbefehl einfügen, nirgends sonst.</p>
      <button class="btn primary" id="wcopy">Link kopieren</button>
    </section>
    <section class="card"><div class="label">Lockern (Functional Patterns)</div>
      <label class="f" for="fp">Welche FP-Woche ist bei dir im Kurs gerade frei?</label>
      <select class="in" id="fp">${Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}" ${(s.fpFree ?? fpExpected) === i + 1 ? 'selected' : ''}>Woche ${i + 1}${i + 1 === fpExpected ? ' (laut Plan)' : ''}</option>`).join('')}</select>
      <p class="small muted">Hängst du hinterher, zeigt die App einfach die freie Woche weiter. Kein Stress.</p>
      <details class="how"><summary>Video-Link anpassen</summary><div class="how-body"><p class="small">Passt ein Lektions-Link nicht? Lektions-Nummer und richtigen Link eintragen.</p>
        <div class="grid2"><div><label class="f" for="lid">Nummer</label><input class="in" id="lid" placeholder="z. B. 14 …" inputmode="numeric" autocomplete="off"></div><div><label class="f" for="lurl">Link</label><input class="in" id="lurl" type="url" placeholder="https://…" autocomplete="off"></div></div><button class="btn small" id="lsave">Link speichern</button></div></details>
    </section>
    <section class="card"><div class="label">Läufe von der Uhr</div>
      <p>Kommen automatisch: <b>Garmin → Tredict → Coach → App</b>. Der Coach holt sie um 7, 10, 13, 18, 20 und 22 Uhr.</p>
      <p class="small muted">Fehlt der Puls? Öffne tredict.de/app und beantworte dort zusammen mit deinen Eltern die Frage zu den Gesundheitsdaten.</p>
    </section>
    <section class="card"><button class="btn block" id="onb">Einführung nochmal ansehen</button><button class="btn block quiet" id="logout">Abmelden</button></section>
  </main>`;
  const saveS = async (b) => { try { await api('/settings', { method: 'POST', body: b }); toast('Gespeichert'); } catch (e) { toast(e.message); } };
  app.querySelector('#allow').onclick = async () => { if (await enablePush()) { toast('Nachrichten sind an'); renderSettings(); } };
  const saveKinds = () => saveS({ notify: { off: [...app.querySelectorAll('[data-kind]')].filter((c) => !c.checked).map((c) => c.dataset.kind), times: Object.fromEntries([...app.querySelectorAll('[data-time]')].filter((t) => t.value).map((t) => [t.dataset.time, t.value])) } });
  app.querySelectorAll('[data-kind], [data-time]').forEach((x) => { x.onchange = saveKinds; });
  app.querySelector('#wcopy').onclick = async () => {
    try { await navigator.clipboard.writeText(s.wellnessUrl); toast('Link kopiert. Jetzt im Kurzbefehl einfügen.'); }
    catch { prompt('Link lange antippen und kopieren:', s.wellnessUrl); }
  };
  app.querySelector('#test').onclick = async () => { try { const r = await api('/push/test', { method: 'POST' }); toast(r.sent ? 'Gesendet. Sie kommt gleich an.' : r.error, 5000); if (!r.sent) renderSettings(); } catch (e) { toast(e.message); } };
  app.querySelector('#push').onchange = (e) => saveS({ push: e.target.checked });
  for (const [id, key] of [['#mw', 'morningWeek'], ['#me', 'morningWeekend']]) {
    app.querySelector(id).onchange = (e) => { if (e.target.value) { s[key] = e.target.value; saveS({ [key]: e.target.value }); } else { e.target.value = s[key]; toast('Bitte eine Uhrzeit wählen.'); } };
  }
  app.querySelector('#fp').onchange = (e) => { state.data = null; saveS({ fpFree: +e.target.value }); };
  app.querySelector('#lsave').onclick = () => {
    const id = app.querySelector('#lid').value.trim(); const u = app.querySelector('#lurl').value.trim();
    if (!id || !/^https:\/\//.test(u)) return toast('Nummer und https-Link eintragen.');
    saveS({ fpLinks: { ...(s.fpLinks || {}), [id]: u } });
  };
  app.querySelector('#onb').onclick = () => renderOnboarding(0);
  app.querySelector('#logout').onclick = () => { if (confirm('Wirklich abmelden? Du brauchst dann wieder den Zugangscode.')) { clearLocal(); renderLogin(); } };
}
