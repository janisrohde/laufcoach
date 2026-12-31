// Oberflächen-Helfer: Icons, Navigation, Toast, Sheet, Ton, Konfetti
import { esc } from './state.js';

// Eigene Linien-Icons (2 px), keine Emojis
const IC = {
  run: '<circle cx="14.5" cy="4.5" r="1.8"/><path d="M7 21l3.2-6 3 2.2V22M10.2 15l1.2-5.2 4 3 3.1-1M7.5 9.5l3.6-2.2 2.4 1.2"/>',
  strength: '<path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12"/>',
  fp: '<path d="M4 17c3-6 5-6 8 0s5 6 8 0"/><path d="M4 11c3-6 5-6 8 0s5 6 8 0"/>',
  rest: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  before: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  heute: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  kalender: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8.5 3v4M15.5 3v4"/><path d="M8 14.5h2M14 14.5h2"/>',
  coach: '<path d="M4 5.5h16v10.5H9l-5 4z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/>',
  mehr: '<circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/>',
  flame: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.4-5.4 3.6-8.3.4 1.8 1.4 3 2.6 3.4-.3-2.9.8-5.6 3.3-7.4-.2 3 1.2 4.6 2.6 6.4 1.2 1.6 1.9 3.3 1.9 5.2C19.5 18.4 16.5 21 12 21z"/><path d="M12 21c-1.7 0-2.8-1.1-2.8-2.7 0-1.8 1.6-2.7 2.3-4.3.9 1 3.3 2.2 3.3 4.3 0 1.6-1.1 2.7-2.8 2.7z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  checklist: '<path d="M9 4h6v3H9z"/><path d="M7 5.5H5V20h14V5.5h-2"/><path d="M8.5 13l2.5 2.5L16 10"/>',
  watch: '<rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 6l1-3h4l1 3M9 18l1 3h4l1-3M12 9v3l2 1"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
  send: '<path d="M4.5 12h13M12.5 6l6 6-6 6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  back5: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/><path d="M11 9.5h3.5M11 9.5v2.6c1.8-.4 3.6.4 3.6 2.1 0 2-2.5 2.6-3.8 1.4"/>',
  chart: '<path d="M4 19V5M4 19h16M8 15l3-4 3 2 5-6"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  report: '<path d="M6 3.5h9l3.5 3.5v13.5H6z"/><path d="M9 12h6M9 15.5h6M9 8.5h3"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h3M11 17h9"/><circle cx="16" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  undo: '<path d="M9 5L4 10l5 5"/><path d="M4 10h10a5 5 0 0 1 0 10h-3"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  kapseln: '<path d="M13.8 4.6a4 4 0 0 1 5.6 5.6l-9.2 9.2a4 4 0 0 1-5.6-5.6z"/><path d="M9.2 9.2l5.6 5.6"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 21h4"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5M9.5 3h5"/>',
};
export const icon = (k, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k] || IC.info}</svg>`;

/** Das Zeichen: das 3D-Männchen aus den Videos im Sprint (gebaut mit videos/blender2/logo*.py). */
export const LOGO_MARK = '<svg class="logo-mark" viewBox="0 8 100 84" aria-hidden="true"><path d="M8 32H26" stroke="currentColor" stroke-opacity="1" stroke-width="5" stroke-linecap="round"/><path d="M4 45H20" stroke="currentColor" stroke-opacity="0.75" stroke-width="5" stroke-linecap="round"/><path d="M9 58H18" stroke="currentColor" stroke-opacity="0.5" stroke-width="5" stroke-linecap="round"/><path d="M72.9 13.9Q72.1 13.1 70.6 12.6Q69.0 12.0 67.9 12.1Q66.7 12.3 65.6 12.9Q64.5 13.4 63.5 14.5Q62.6 15.6 62.1 16.9Q61.6 18.3 61.5 19.3Q61.5 20.4 62.0 22.1Q62.5 23.8 63.5 24.9Q64.5 26.1 64.1 26.5Q63.7 26.9 61.0 25.2Q58.2 23.5 56.9 22.9Q55.5 22.4 54.5 22.4Q53.5 22.4 52.6 22.8Q51.7 23.2 51.0 24.1Q50.2 25.1 49.2 27.9Q48.1 30.8 47.3 34.1Q46.6 37.4 44.8 40.2Q43.0 43.0 42.9 43.5Q42.9 44.1 43.1 44.7Q43.3 45.2 43.9 45.7Q44.4 46.1 45.0 46.1Q45.6 46.1 46.0 45.9Q46.4 45.7 46.9 44.3Q47.4 43.0 48.3 42.4Q49.3 41.8 50.5 38.9Q51.7 36.0 53.4 33.1Q55.2 30.2 56.9 31.7Q58.6 33.2 58.8 34.9Q58.9 36.7 58.1 38.6Q57.2 40.6 55.4 45.7Q53.7 50.8 52.8 54.2Q52.0 57.6 50.0 62.3Q48.1 67.0 47.1 70.7Q46.1 74.5 46.1 75.8Q46.0 77.1 45.8 77.2Q45.7 77.3 45.0 76.8Q44.3 76.4 43.1 75.9Q41.9 75.4 40.2 75.0Q38.5 74.6 36.8 74.5Q35.2 74.4 31.4 74.4Q27.5 74.5 25.8 74.0Q24.1 73.5 23.1 73.6Q22.1 73.7 21.5 74.0Q20.8 74.4 20.4 74.9Q20.0 75.5 19.2 77.2Q18.4 78.9 16.7 81.7Q15.0 84.4 14.9 85.5Q14.7 86.6 15.0 87.0Q15.3 87.4 15.8 87.6Q16.3 87.7 16.9 87.4Q17.4 87.1 17.7 86.7Q18.0 86.2 20.3 84.0Q22.5 81.9 24.3 81.4Q26.0 80.9 27.7 81.0Q29.4 81.2 37.5 83.9Q45.6 86.6 47.0 86.7Q48.4 86.7 49.3 86.4Q50.2 86.2 51.2 85.6Q52.1 85.0 53.7 83.0Q55.4 81.0 57.3 77.6Q59.3 74.2 61.1 70.2Q62.9 66.3 65.6 66.1Q68.3 65.8 71.8 65.1Q75.4 64.4 76.3 64.1Q77.2 63.7 77.4 63.8Q77.5 63.9 77.2 65.3Q76.8 66.8 77.0 69.3Q77.2 71.8 78.4 76.2Q79.7 80.6 79.9 82.7Q80.1 84.9 80.7 86.0Q81.4 87.1 82.1 87.5Q82.9 87.9 83.9 87.8Q84.9 87.7 87.2 86.7Q89.5 85.6 92.5 84.6Q95.6 83.6 96.2 83.2Q96.8 82.7 97.0 82.0Q97.1 81.3 96.8 81.0Q96.6 80.6 96.1 80.5Q95.7 80.3 94.8 80.6Q93.9 80.9 92.4 81.0Q90.9 81.2 89.0 81.1Q87.0 81.0 86.5 80.7Q85.9 80.3 86.2 70.2Q86.5 60.2 86.3 59.3Q86.0 58.5 85.3 57.2Q84.5 56.0 83.3 55.3Q82.2 54.6 80.4 54.1Q78.7 53.6 72.3 53.2Q66.0 52.8 66.2 52.3Q66.4 51.8 67.9 51.3Q69.3 50.9 70.8 50.0Q72.4 49.1 76.1 46.1Q79.8 43.1 82.1 42.0Q84.3 41.0 85.7 40.6Q87.0 40.3 87.4 39.6Q87.7 39.0 87.6 37.9Q87.5 36.9 87.0 36.5Q86.6 36.1 86.0 36.1Q85.3 36.0 84.1 36.9Q82.8 37.7 82.1 37.4Q81.5 37.1 80.8 37.3Q80.1 37.4 76.8 39.4Q73.5 41.4 71.1 42.4Q68.6 43.4 68.4 43.3Q68.3 43.3 68.3 42.0Q68.3 40.7 68.9 37.7Q69.4 34.7 69.5 32.0Q69.6 29.2 69.3 28.2Q69.0 27.2 70.3 26.7Q71.6 26.2 72.5 25.4Q73.4 24.5 74.0 23.5Q74.5 22.5 74.8 21.3Q75.1 20.1 75.0 18.9Q75.0 17.7 74.3 16.2Q73.7 14.7 72.9 13.9Z" fill="#F2F7FF" fill-rule="evenodd"/></svg>';
export const logo = () => `<div class="logo">${LOGO_MARK}<span class="wordmark" translate="no">LAUFCOACH</span></div>`;

// ---------- Navigation unten ----------
const NAV = [['heute', 'Heute'], ['kalender', 'Kalender'], ['kapseln', 'Kapseln'], ['coach', 'Coach'], ['mehr', 'Mehr']];
export function nav(active) {
  let n = document.querySelector('nav.tabs');
  if (!n) { n = document.createElement('nav'); n.className = 'tabs'; n.setAttribute('aria-label', 'Hauptmenü'); document.body.appendChild(n); }
  n.innerHTML = `<div class="inner">${NAV.map(([id, label]) => `<a href="#${id}" class="${id === active ? 'on' : ''}" ${id === active ? 'aria-current="page"' : ''}>${icon(id)}<span>${label}</span></a>`).join('')}</div>`;
  document.body.classList.add('has-nav');
}
export function hideNav() { document.querySelector('nav.tabs')?.remove(); document.body.classList.remove('has-nav'); }

// ---------- Toast ----------
export function toast(msg, ms = 2600) {
  let live = document.getElementById('toasts');
  if (!live) { live = document.createElement('div'); live.id = 'toasts'; live.setAttribute('aria-live', 'polite'); document.body.appendChild(live); }
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  live.replaceChildren(t); // neue Meldung ersetzt die alte
  setTimeout(() => t.remove(), ms);
}

// ---------- Sheet von unten ----------
let sheetEl = null;
/** Öffnet ein Sheet. html = Inhalt, onBind(el) bindet Knöpfe. Schließen: X, Hintergrund, Esc. */
export function openSheet(html, { label = 'Details', onBind } = {}) {
  closeSheet();
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet-bg" data-close></div><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}"><div class="grab" aria-hidden="true"></div><button class="sheet-x" data-close aria-label="Schließen">${icon('close')}</button>${html}</div>`;
  document.body.appendChild(wrap);
  document.body.classList.add('sheet-open');
  wrap.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeSheet));
  const onKey = (e) => { if (e.key === 'Escape') closeSheet(); };
  document.addEventListener('keydown', onKey);
  sheetEl = { wrap, onKey };
  wrap.querySelector('.sheet-x').focus({ preventScroll: true });
  if (onBind) onBind(wrap.querySelector('.sheet'));
  return wrap;
}
export function closeSheet() {
  if (!sheetEl) return;
  document.removeEventListener('keydown', sheetEl.onKey);
  sheetEl.wrap.remove(); sheetEl = null;
  document.body.classList.remove('sheet-open');
}

// ---------- Ton + Vibration ----------
let audioCtx;
export function audio() {
  try { audioCtx ||= new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch { /* egal */ }
  return audioCtx;
}
export function beep(times = 2) {
  try {
    const ctx = audio();
    for (let i = 0; i < times; i++) {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      const t0 = ctx.currentTime + i * 0.28;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.4, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      o.start(t0); o.stop(t0 + 0.24);
    }
  } catch { /* kein Ton */ }
  vibrate([200, 100, 200]);
}
export const vibrate = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch { /* egal */ } };

// ---------- Konfetti (in den App-Farben, nur ohne „weniger Bewegung“) ----------
export function confetti() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#49F2FF', '#22E06B', '#3D8BFF', '#F2F7FF', '#FFC400'];
  for (let i = 0; i < 60; i++) {
    const c = document.createElement('i');
    c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = colors[i % colors.length];
    c.style.animationDuration = 1.6 + Math.random() * 1.6 + 's';
    c.style.animationDelay = Math.random() * 0.4 + 's';
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 4000);
  }
}

/** Schieberegler 0–10 mit Zahl daneben */
export function slider(id, label, val) {
  return `<label class="f" for="s-${id}">${esc(label)}</label><div class="slider"><input type="range" min="0" max="10" step="1" id="s-${id}" value="${val}" oninput="this.nextElementSibling.value=this.value"><output for="s-${id}">${val}</output></div>`;
}
export const spinner = () => '<div class="spinner" role="status">Lade …</div>';
