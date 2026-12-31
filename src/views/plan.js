// Plan als Tabelle: Teil 1 (Woche 1–12) und Teil 2 (12 Wochen ab Februar, Vorschlag)
import { PLAN, planWeek } from '../../shared/plan.js';
import { app, esc, today } from '../core/state.js';
import { nav } from '../core/ui.js';
import { subHead } from './mehr.js';

export function renderPlan() {
  nav('mehr');
  const cur = planWeek(today());
  const table = (weeks, minus) => `<div class="scroll-x"><table class="plan"><thead><tr><th>Wo</th><th>Dienstag</th><th>Donnerstag</th><th>Sonntag</th></tr></thead><tbody>
    ${weeks.map((w) => `<tr class="${w.n === cur ? 'cur' : ''}" ${w.n === cur ? 'aria-current="true"' : ''}><td><b>${w.n - minus}</b>${w.easy ? '<br><span class="small muted">leicht</span>' : ''}</td><td>${esc(w.tue)}</td><td>${esc(w.thu)}</td><td>${esc(w.sun)}</td></tr>`).join('')}
    </tbody></table></div>`;
  const b = PLAN.block2;
  const part = (title, sub, body, open) => `<details class="card" ${open ? 'open' : ''}><summary><b>${title}</b><br><span class="small muted">${sub}</span></summary>${body}</details>`;
  app.innerHTML = `<main class="page" id="main">${subHead('Dein Plan')}
    <p class="aside">Mo Ruhetag, Lockern und Dehnen · Mi Kraft A · Fr Kraft B · Sa Ruhetag und Dehnen. Der lange Lauf kann kürzer sein als hier: Er wächst nur in kleinen Schritten mit dem, was du wirklich gelaufen bist.</p>
    ${part('Teil 1', '16. November bis 7. Februar', table(PLAN.weeks.filter((w) => w.n <= 12), 0), cur <= 12)}
    ${part('Teil 2', `8. Februar bis 2. Mai · ${esc(b.status)}`, `<p>${esc(b.goal)} Willst du etwas anders haben? Schreib es dem Coach.</p>${table(PLAN.weeks.filter((w) => w.n > 12), 12)}<ul>${b.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>`, cur > 12)}
  </main>`;
}
