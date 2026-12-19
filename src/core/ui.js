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
  undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 0 12"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5M9.5 3h5"/>',
};
export const icon = (k, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k] || IC.info}</svg>`;

/** Das Zeichen: Kreis + zwei Pfeile nach vorn (Läufer-Tempo). */
export const LOGO_MARK = '<svg class="logo-mark" viewBox="12 12 76 76" aria-hidden="true"><circle cx="50" cy="50" r="33" fill="none" stroke="currentColor" stroke-width="6"/><path d="M48 35.5L61.5 50 48 64.5" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M37.5 35.5L51 50 37.5 64.5" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const logo = () => `<div class="logo">${LOGO_MARK}<span class="wordmark" translate="no">LAUFCOACH</span></div>`;

// ---------- Navigation unten ----------
const NAV = [['heute', 'Heute'], ['kalender', 'Kalender'], ['coach', 'Coach'], ['mehr', 'Mehr']];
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
  live.appendChild(t);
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
