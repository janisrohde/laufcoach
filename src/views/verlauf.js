// Verlauf: Kennzahlen, Beschwerden, Puls-Diagramm, km pro Woche, alle Läufe
import { api, AuthError } from '../api.js';
import { PLAN, addDays } from '../../shared/plan.js';
import { app, esc, fmtSec, today, dm } from '../core/state.js';
import { nav, spinner } from '../core/ui.js';
import { dot, dotFor } from './shared-cards.js';
import { subHead } from './mehr.js';
import { renderLogin } from './login.js';

const AREA_NAMES = { knie: 'Knie', schienbein: 'Schienbein', innenknoechel: 'Innenknöchel', aussenknoechel: 'Außenknöchel', grosszehe: 'Großzehe', wade: 'Wade', huefte: 'Hüfte', schulter: 'Schulter', ferse: 'Ferse' };

function lineChart(points, { band = null, yLabel = '' } = {}) {
  if (points.length < 2) return '<p class="small muted">Noch zu wenig Daten. Nach ein paar Läufen erscheint hier ein Diagramm.</p>';
  const W = 340, H = 190, L = 34, R = 10, T = 18, B = 34;
  const vals = points.map((p) => p.v);
  let min = Math.min(...vals, band ? band[0] : Infinity) - 3, max = Math.max(...vals, band ? band[1] : -Infinity) + 3;
  min = Math.floor(min / 5) * 5; max = Math.ceil(max / 5) * 5;
  const x = (i) => L + (i * (W - L - R)) / (points.length - 1);
  const y = (v) => T + (1 - (v - min) / (max - min || 1)) * (H - T - B);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const grid = [];
  for (let g = min; g <= max; g += (max - min) / 4) grid.push(Math.round(g));
  const every = Math.ceil(points.length / 6);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Puls der lockeren Läufe">
    ${band ? `<rect x="${L}" y="${y(band[1])}" width="${W - L - R}" height="${y(band[0]) - y(band[1])}" fill="var(--done)" opacity=".14"/>
      <text x="${W - R - 4}" y="${y(band[1]) + 12}" font-size="10" fill="var(--done)" text-anchor="end">Ziel ${band[0]}–${band[1]}</text>` : ''}
    ${grid.map((g) => `<line x1="${L}" x2="${W - R}" y1="${y(g)}" y2="${y(g)}" stroke="var(--line)" stroke-width="1"/><text x="${L - 6}" y="${y(g) + 4}" font-size="10" fill="var(--muted)" text-anchor="end">${g}</text>`).join('')}
    <text x="4" y="10" font-size="10" fill="var(--muted)">${esc(yLabel)}</text>
    <path d="${d}" fill="none" stroke="var(--muted)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    ${points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.v)}" r="4.5" fill="${band ? (p.v > band[1] + 2 ? 'var(--hint)' : p.v >= band[0] - 10 ? 'var(--done)' : 'var(--muted)') : 'var(--cyan)'}"/><text x="${x(i)}" y="${y(p.v) - 9}" font-size="10" font-weight="700" fill="var(--text)" text-anchor="middle">${p.v}</text>`).join('')}
    ${points.map((p, i) => (i % every === 0 || i === points.length - 1 ? `<text x="${x(i)}" y="${H - 14}" font-size="10" fill="var(--muted)" text-anchor="middle">${p.l}</text>` : '')).join('')}
    <text x="${(W + L) / 2}" y="${H - 2}" font-size="10" fill="var(--muted)" text-anchor="middle">Datum des Laufs</text>
  </svg>`;
}
function barChart(points) {
  if (!points.length) return '<p class="small muted">Noch keine Daten.</p>';
  const W = 340, H = 190, L = 10, R = 10, T = 22, B = 34;
  const max = Math.max(...points.map((p) => p.v), 1);
  const bw = (W - L - R) / points.length;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kilometer pro Woche">
    ${points.map((p, i) => {
      const h = ((H - T - B) * p.v) / max;
      const cx = L + i * bw + bw / 2;
      const last = i === points.length - 1;
      return `<rect x="${L + i * bw + bw * 0.2}" y="${H - B - h}" width="${bw * 0.6}" height="${Math.max(h, 1)}" rx="4" fill="var(--cyan)" opacity="${last ? 0.45 : 0.9}"/>
        <text x="${cx}" y="${H - B - h - 6}" font-size="11" font-weight="700" fill="var(--text)" text-anchor="middle">${p.v}</text>
        <text x="${cx}" y="${H - B + 14}" font-size="10" fill="var(--muted)" text-anchor="middle">${p.l}</text>`;
    }).join('')}
    <text x="${W / 2}" y="${H - 2}" font-size="10" fill="var(--muted)" text-anchor="middle">Woche ab Montag (blass = diese Woche, läuft noch)</text>
  </svg>`;
}

export async function renderHistory() {
  nav('mehr');
  app.innerHTML = spinner();
  let h;
  try { h = await api('/history'); } catch (e) { if (e instanceof AuthError) return renderLogin(e.message); app.innerHTML = `<main class="page">${subHead('Verlauf')}<div class="hint soft"><p>${esc(e.message)}. Der Verlauf braucht Netz.</p></div></main>`; return; }
  const runs = h.runs;
  const asc = [...runs].reverse();
  const easy = asc.filter((r) => ['easy', 'long'].includes(PLAN.workouts[r.workout]?.kind) && r.hr_avg && (r.distance_m || 0) > 3000).slice(-10).map((r) => ({ v: r.hr_avg, l: dm(r.date) }));
  const weeks = {};
  const thisMon = addDays(today(), -((new Date(today() + 'T12:00:00Z').getUTCDay() + 6) % 7));
  for (let i = 7; i >= 0; i--) weeks[addDays(thisMon, -7 * i)] = 0;
  for (const r of asc) { const mon = addDays(r.date, -((new Date(r.date + 'T12:00:00Z').getUTCDay() + 6) % 7)); if (mon in weeks) weeks[mon] += (r.distance_m || 0) / 1000; }
  const km = Object.entries(weeks).map(([m, v]) => ({ v: Math.round(v), l: dm(m) }));
  const last5 = easy.slice(-5).map((p) => p.v);
  const prev5 = easy.slice(-10, -5).map((p) => p.v);
  const avgN = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
  const trend = avgN(last5) && avgN(prev5) ? avgN(last5) - avgN(prev5) : null;
  const weekKm = km[km.length - 1].v;
  const monthRuns = runs.filter((r) => r.date >= addDays(today(), -30) && (r.distance_m || 0) > 2000).length;
  const feels = asc.filter((r) => r.rpe && ['easy', 'long'].includes(PLAN.workouts[r.workout]?.kind)).slice(-5).map((r) => r.rpe);
  const feelAvg = feels.length ? (feels.reduce((a, b) => a + b, 0) / feels.length).toFixed(1).replace('.', ',') : null;
  const SA = { weg: ['Weg', 'green'], besser: ['Besser', 'green'], gleich: ['Gleich', 'yellow'], schlimmer: ['Schlimmer', 'yellow'] };
  const spots = (h.spots || []).map((s) => `<div class="spot-row"><div><b>${esc(AREA_NAMES[s.area] || s.area)}${s.side ? ` (${s.side === 'rechte' ? 'rechts' : s.side === 'linke' ? 'links' : esc(s.side)})` : ''}</b><div class="sub">zuletzt ${dm(s.last)} · ${s.count}× gemeldet</div></div><span class="pill ${s.closed ? 'green' : s.lastAnswer ? SA[s.lastAnswer][1] : 'yellow'}">${s.closed ? 'Weg' : s.lastAnswer ? SA[s.lastAnswer][0] : 'Wird beobachtet'}</span></div>`).join('');
  const tile = (l, v, s = '') => `<div class="tile"><span class="stat-l">${l}</span><span class="stat-v">${v}</span>${s ? `<small class="sub">${s}</small>` : ''}</div>`;
  app.innerHTML = `<main class="page" id="main">${subHead('Verlauf')}
    <section class="tiles">
      ${tile('Diese Woche', `${weekKm}<small>km</small>`)}
      ${tile('Läufe in 30 Tagen', monthRuns)}
      ${tile('Puls locker', avgN(last5) ?? '–', 'Schnitt der letzten 5 · Ziel 145–162')}
      ${tile('Gefühl locker', feelAvg ?? '–', 'Schnitt 1–10 · Ziel 2–4')}
    </section>
    <section class="card"><div class="label">Ausdauer</div><h2>${trend == null ? '–' : trend <= -2 ? 'Wird besser' : trend >= 2 ? 'Puls höher' : 'Gleich'}</h2><p class="sub">${trend == null ? 'Zeigt sich nach 10 lockeren Läufen.' : `${trend > 0 ? '+' : ''}${trend} Schläge zu den 5 Läufen davor.`}</p></section>
    ${spots ? `<section class="card"><div class="label">Deine Beschwerden</div><p class="sub">Der Coach fragt nach, bis alles weg ist.</p>${spots}</section>` : ''}
    <section class="card"><div class="label">Ø-Puls bei lockeren und langen Läufen</div>
      <p class="small muted">Jeder Punkt ist ein Lauf über 3 km. Grüner Streifen = dein Ziel. Grüner Punkt: passt. Gelber Punkt: zu schnell gelaufen.</p>
      ${lineChart(easy, { band: [145, 162], yLabel: 'Puls' })}</section>
    <section class="card"><div class="label">Kilometer pro Woche</div>${barChart(km)}
      <p class="small muted">Gleichmäßig ist besser als hohe Spitzen: höchstens etwa 10 % mehr pro Woche.</p></section>
    <section class="card"><div class="label">Alle Läufe (${runs.length})</div>
      ${runs.length ? runs.map((r) => `<div class="run-item"><div class="run-top"><b>${esc(r.workout || 'Lauf')}</b><span class="muted small">${dm(r.date)}</span></div>
        <div class="small">${[r.distance_m ? (r.distance_m / 1000).toFixed(1).replace('.', ',') + ' km' : null, r.duration_s ? fmtSec(r.duration_s) + ' min' : null, r.hr_avg ? 'Ø ' + r.hr_avg : null, r.rpe ? 'Gefühl ' + r.rpe : null, r.pain ? `Schmerz ${r.pain}${r.pain_where ? ' (' + esc(r.pain_where.split(',').map((x) => AREA_NAMES[x] || x).join(', ')) + (r.pain_side ? ', ' + esc(r.pain_side) : '') + ')' : ''}` : null, r.source === 'strava' ? 'Strava' : null].filter(Boolean).join(' · ')}</div>
        ${r.note ? `<div class="small muted">${esc(r.note)}</div>` : ''}
        ${r.auto ? `<details class="how"><summary>${dot(r.auto.verdict === 'gut' ? 'ok' : r.auto.verdict === 'achtung' ? 'warn' : 'info')}Coach-Auswertung</summary><div class="how-body">${r.auto.points.map((p) => `<p class="pt">${dot(dotFor(p.icon))}${esc(p.text)}</p>`).join('')}${r.auto.tip ? `<p><b>Tipp:</b> ${esc(r.auto.tip)}</p>` : ''}${r.analysis ? `<p><b>Claude:</b> ${esc(r.analysis)}</p>` : ''}</div></details>` : ''}</div>`).join('') : '<p class="empty">Noch keine Läufe eingetragen.</p>'}
    </section></main>`;
}
