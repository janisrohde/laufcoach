// 12-Wochen-Plan als Tabelle
import { PLAN, planWeek } from '../../shared/plan.js';
import { app, esc, today } from '../core/state.js';
import { nav } from '../core/ui.js';
import { subHead } from './mehr.js';

export function renderPlan() {
  nav('mehr');
  const cur = planWeek(today());
  app.innerHTML = `<main class="page" id="main">${subHead('12-Wochen-Plan')}
    <section class="card scroll-x"><table class="plan"><thead><tr><th>Wo</th><th>Dienstag</th><th>Donnerstag</th><th>Sonntag</th></tr></thead><tbody>
    ${PLAN.weeks.map((w) => `<tr class="${w.n === cur ? 'cur' : ''}" ${w.n === cur ? 'aria-current="true"' : ''}><td><b>${w.n}</b>${w.easy ? '<br><span class="small muted">leicht</span>' : ''}<br><span class="small muted">L${w.level}</span></td><td>${esc(w.tue)}</td><td>${esc(w.thu)}</td><td>${esc(w.sun)}</td></tr>`).join('')}
    </tbody></table></section>
    <p class="aside">Mo Ruhetag + Lockern · Mi Kraft A · Fr Kraft B · Sa Ruhetag. Level 1 = Woche 1–4, Level 2 = 5–8, Level 3 = 9–12.</p>
  </main>`;
}
