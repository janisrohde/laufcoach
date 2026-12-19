// Timer (Pause + Halten) mit Wake-Lock und Piepen – wie bisher, nur im neuen Look
import { esc, fmtSec } from './state.js';
import { beep, toast, audio } from './ui.js';

let timer = null;
export const timerRunning = () => !!timer;
const SEQ_LABELS = ['Unterarmstütz', 'Seitstütz links', 'Seitstütz rechts'];

/** Mehrere Halte-Zeiten nacheinander (Stütz-Runde), danach onDone. */
export function startTimerSeq(list, onDone, i = 0) {
  if (i >= list.length) { if (onDone) onDone(); return; }
  startTimer(list[i], SEQ_LABELS[i] || 'Halten', () => { beep(1); startTimerSeq(list, onDone, i + 1); }, { kind: 'hold', next: i + 1 < list.length ? `Danach: ${SEQ_LABELS[i + 1] || 'weiter'}` : 'Danach: Pause' });
}

/** kind: 'pause' | 'hold'. onDone läuft am Ende oder bei „Weiter“. */
export function startTimer(seconds, label, onDone, opts = {}) {
  stopTimer(true);
  audio();
  const kind = opts.kind || (label === 'Pause' ? 'pause' : 'hold');
  const el = document.createElement('div');
  el.className = `timer-sheet ${kind}`;
  el.setAttribute('role', 'timer');
  el.setAttribute('aria-label', label);
  let total = seconds;
  let end = Date.now() + seconds * 1000;
  el.innerHTML = `<div class="ts-top"><span class="ts-label">${esc(label)}</span><span class="ts-time">${fmtSec(seconds)}</span></div>
    <div class="ts-bar"><i></i></div>
    ${opts.next ? `<div class="ts-next">${esc(opts.next)}</div>` : ''}
    <div class="ts-btns">${kind === 'pause' ? '<button class="btn" data-t="plus">+15 s</button>' : '<button class="btn" data-t="stop">Abbrechen</button>'}<button data-t="skip" class="btn primary">${kind === 'pause' ? 'Pause überspringen' : 'Fertig'}</button></div>`;
  document.body.appendChild(el);
  document.body.classList.add('has-timer');
  keepAwake(true);
  const finish = (skipped) => { stopTimer(); if (!skipped) beep(kind === 'pause' ? 3 : 2); if (onDone) onDone(); else if (kind === 'pause') toast('Pause vorbei – nächster Satz!'); };
  el.querySelector('[data-t="skip"]').onclick = () => finish(true);
  const plus = el.querySelector('[data-t="plus"]'); if (plus) plus.onclick = () => { end += 15000; total += 15; };
  const stop = el.querySelector('[data-t="stop"]'); if (stop) stop.onclick = () => stopTimer();
  const tick = () => {
    const ms = Math.max(0, end - Date.now());
    el.querySelector('.ts-time').textContent = fmtSec(Math.ceil(ms / 1000));
    el.querySelector('.ts-bar i').style.transform = `scaleX(${1 - ms / (total * 1000)})`;
    if (ms <= 0) finish(false);
  };
  const iv = setInterval(tick, 200);
  timer = { el, iv };
  tick();
}
export function stopTimer(keep = false) {
  if (!timer) return;
  clearInterval(timer.iv); timer.el.remove(); timer = null;
  document.body.classList.remove('has-timer');
  if (!keep) keepAwake(false);
}

/** Bildschirm bleibt an, solange ein Timer läuft (wenn das Handy es kann). */
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && !wakeLock && navigator.wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener?.('release', () => { wakeLock = null; }); }
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { wakeLock = null; }
}
