// Einstellungen: Benachrichtigungen, Schlaf-Link, FP-Woche, Strava, Abmelden
import { api, AuthError, setToken } from '../api.js';
import { planWeek, expectedFpWeek } from '../../shared/plan.js';
import { app, state, esc, today, dm } from '../core/state.js';
import { nav, toast, spinner } from '../core/ui.js';
import { enablePush, isStandalone } from '../core/push.js';
import { subHead } from './mehr.js';
import { renderLogin } from './login.js';
import { renderOnboarding } from './onboarding.js';

export async function renderSettings() {
  nav('mehr');
  app.innerHTML = spinner();
  let s;
  try { s = await api('/settings'); } catch (e) { if (e instanceof AuthError) return renderLogin(e.message); app.innerHTML = `<main class="page">${subHead('Einstellungen')}<div class="hint soft"><p>${esc(e.message)}. Einstellungen brauchen Netz.</p></div></main>`; return; }
  const perm = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
  const fpExpected = expectedFpWeek(Math.max(1, planWeek(today())));
  app.innerHTML = `<main class="page" id="main">${subHead('Einstellungen')}
    <section class="card"><div class="label">Benachrichtigungen</div>
      <p>Status: <b>${perm === 'granted' ? 'erlaubt' : perm === 'denied' ? 'blockiert' : isStandalone() ? 'noch nicht erlaubt' : 'erst zum Home-Bildschirm hinzufügen'}</b></p>
      ${!isStandalone() ? '<ol class="steps small"><li>In Safari unten auf <b>Teilen</b> (Quadrat mit Pfeil).</li><li><b>Zum Home-Bildschirm</b> → Hinzufügen.</li><li>Die App <b>vom Home-Bildschirm</b> öffnen.</li><li>Hier auf „Erlauben“ tippen.</li></ol>' : ''}
      <div class="row"><button class="btn primary" id="allow">Erlauben</button><button class="btn" id="test">Test senden</button></div>
      <label class="check"><input type="checkbox" id="push" ${s.push ? 'checked' : ''}> Benachrichtigungen an</label>
      <div class="grid2"><div><label class="f" for="mw">Morgens Mo–Fr</label><input class="in" type="time" id="mw" value="${esc(s.morningWeek)}"></div><div><label class="f" for="me">Morgens Sa/So</label><input class="in" type="time" id="me" value="${esc(s.morningWeekend)}"></div></div>
      <p class="small muted">Außerdem: 15:00 an Lauftagen „Wie geht's dir?“ · 17:30 Erinnerung, wenn noch nichts erledigt ist · 20:00 Vorschau auf morgen · 20:30 „Wie war dein Lauf?“ · Sonntag 19:00 Wochenbericht. Dazu Nachrichten von deinem Coach.</p>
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
    <section class="card"><div class="label">Strava</div>
      <p>${s.strava ? 'Verbunden. Neue Läufe kommen automatisch.' : s.stravaClientId ? 'Noch nicht verbunden.' : 'Wird gerade eingerichtet.'}</p>
      <div class="row">${s.stravaClientId && !s.strava ? '<button class="btn primary" id="strava">Mit Strava verbinden</button>' : ''}${s.strava ? '<button class="btn" id="sync">Jetzt abrufen</button>' : ''}</div>
    </section>
    <section class="card"><button class="btn block" id="onb">Einführung nochmal ansehen</button><button class="btn block quiet" id="logout">Abmelden</button></section>
  </main>`;
  const saveS = async (b) => { try { await api('/settings', { method: 'POST', body: b }); toast('Gespeichert'); } catch (e) { toast(e.message); } };
  app.querySelector('#allow').onclick = enablePush;
  app.querySelector('#wcopy').onclick = async () => {
    try { await navigator.clipboard.writeText(s.wellnessUrl); toast('Link kopiert. Jetzt im Kurzbefehl einfügen.'); }
    catch { prompt('Link lange antippen und kopieren:', s.wellnessUrl); }
  };
  app.querySelector('#test').onclick = async () => { try { const r = await api('/push/test', { method: 'POST' }); toast(r.sent ? 'Gesendet. Schau aufs Handy und die Uhr.' : 'Kein Gerät angemeldet. Erst „Erlauben“ tippen.', 4000); } catch (e) { toast(e.message); } };
  app.querySelector('#push').onchange = (e) => saveS({ push: e.target.checked });
  app.querySelector('#mw').onchange = (e) => saveS({ morningWeek: e.target.value });
  app.querySelector('#me').onchange = (e) => saveS({ morningWeekend: e.target.value });
  app.querySelector('#fp').onchange = (e) => { state.data = null; saveS({ fpFree: +e.target.value }); };
  app.querySelector('#lsave').onclick = () => {
    const id = app.querySelector('#lid').value.trim(); const u = app.querySelector('#lurl').value.trim();
    if (!id || !/^https:\/\//.test(u)) return toast('Nummer und https-Link eintragen.');
    saveS({ fpLinks: { ...(s.fpLinks || {}), [id]: u } });
  };
  const st = app.querySelector('#strava');
  if (st) st.onclick = async () => { try { const r = await api('/strava/connect'); location.href = r.url; } catch (e) { toast(e.message); } };
  const sy = app.querySelector('#sync');
  if (sy) sy.onclick = async () => { try { const r = await api('/strava/sync', { method: 'POST' }); toast(`${r.imported} neue Läufe geholt`); } catch (e) { toast(e.message); } };
  app.querySelector('#onb').onclick = () => renderOnboarding(0);
  app.querySelector('#logout').onclick = () => { if (confirm('Wirklich abmelden? Du brauchst dann wieder den Zugangscode.')) { setToken(null); renderLogin(); } };
}
