// Automatisch aktualisieren (version.json) + sanft neu laden, wenn die App wieder sichtbar wird
import { state, today } from './state.js';
import { timerRunning } from './timer.js';
import { route, page } from './router.js';
import { renderToday } from '../views/heute.js';

const BUILD = typeof __BUILD__ !== 'undefined' ? __BUILD__ : 'dev';

export async function checkUpdate() {
  if (BUILD === 'dev') return;
  try {
    const v = await fetch('./version.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.json());
    if (!v.build || v.build === BUILD) return;
    const h = location.hash;
    const busy = timerRunning() || h.startsWith('#lauf') || h.startsWith('#training') || [...document.querySelectorAll('textarea, input.in')].some((x) => x.value && x.id !== 'c-rhr') || document.querySelector('.feel.on, .sheet-wrap');
    let tried = null; try { tried = JSON.parse(sessionStorage.getItem('reloadedFor') || 'null'); } catch { /* egal */ }
    if (busy || (tried && tried.b === v.build && Date.now() - tried.t < 120000)) return;
    try { sessionStorage.setItem('reloadedFor', JSON.stringify({ b: v.build, t: Date.now() })); } catch { /* egal */ }
    // Service Worker aktualisieren, dann neu laden (holt die neue index.html am Cache vorbei)
    try { const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); } catch { /* egal */ }
    location.replace(location.pathname + '?v=' + encodeURIComponent(v.build) + location.hash);
  } catch { /* offline */ }
}

export function softRefresh({ vordergrund = false } = {}) {
  const h = page();
  const typing = document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
  if (typing || timerRunning() || document.querySelector('details[open], .sheet-wrap') || h.startsWith('lauf') || h.startsWith('training') || document.getElementById('cn-text')?.value || document.querySelector('.feel.on, .check-body:not([hidden]), .ans:disabled')) return;
  if (h === 'heute' || h.startsWith('tag/') || h.startsWith('heute/')) renderToday();
  else if (['verlauf', 'bericht'].includes(h)) route();
  else if (vordergrund && (h === 'coach' || h.startsWith('kalender'))) route(); // Coach/Kalender nur beim Zurückkehren in die App neu laden
}

/** Netz ist zurück: Offline-Ansicht durch den echten Stand ersetzen. */
function backOnline() {
  if (!state.data?.offline || timerRunning() || document.querySelector('.sheet-wrap') || document.getElementById('cn-text')?.value) return;
  if (/^(heute|tag|training|dehnen|check)/.test(page())) { state.data = null; route(); }
}

export function startAutoUpdate() {
  window.addEventListener('online', () => setTimeout(backOnline, 800));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    // Nach Mitternacht oder Rückkehr: auf heute springen
    if ((location.hash === '#heute' || !location.hash) && state.date !== today() && state.lastToday !== today()) { state.date = today(); state.lastToday = today(); route(); }
    checkUpdate(); softRefresh({ vordergrund: true });
  });
  setInterval(() => { if (document.visibilityState === 'visible') { checkUpdate(); softRefresh(); } }, 60000);
  checkUpdate();
}
