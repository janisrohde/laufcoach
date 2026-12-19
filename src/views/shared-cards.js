// Karten, die mehrere Ansichten brauchen (Lauf-Auswertung, Punkte statt Emojis)
import { esc, fmtSec } from '../core/state.js';

/** Emoji aus der Auswertung → farbiger Punkt (kein Rot: Warnung = Gelb) */
export const dotFor = (ic) => (/✅|🟢/.test(ic) ? 'ok' : /⚠|🔴|🟠|🟡/.test(ic) ? 'warn' : 'info');
export const dot = (cls) => `<i class="dot ${cls}" aria-hidden="true"></i>`;

export function runSummary(r) {
  const pace = r.distance_m && r.duration_s ? r.duration_s / (r.distance_m / 1000) : null;
  return [r.distance_m ? (r.distance_m / 1000).toFixed(1).replace('.', ',') + ' km' : null, r.duration_s ? Math.round(r.duration_s / 60) + ' min' : null, pace ? fmtSec(Math.round(pace)) + ' /km' : null, r.hr_avg ? 'Puls ' + r.hr_avg : null].filter(Boolean).join(' · ');
}
export function analysisHtml(r) {
  const a = r.auto;
  if (!a && !r.analysis) return '';
  const cls = a ? (a.verdict === 'gut' ? 'good' : a.verdict === 'achtung' ? 'warn' : 'info') : 'info';
  return `<div class="card note ${cls}"><div class="label">Auswertung: ${esc(r.workout || 'Lauf')}</div>
    ${r.analysis ? `<p class="coach-text">${esc(r.analysis)}</p>` : ''}
    ${a ? `<details class="how"><summary>${esc(a.title)}</summary><div class="how-body">${a.points.map((p) => `<p class="pt">${dot(dotFor(p.icon))}${esc(p.text)}</p>`).join('')}${a.tip ? `<p><b>Tipp:</b> ${esc(a.tip)}</p>` : ''}</div></details>` : ''}
  </div>`;
}
