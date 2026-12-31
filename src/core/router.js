// Hash-Router. Push-Nachrichten öffnen: #heute, #heute/<datum>, #check, #lauf/<datum>, #bericht
import { getToken } from '../api.js';
import { state, today, isDate, isMini } from './state.js';
import { closeSheet } from './ui.js';
import { stopTimer } from './timer.js';
import { renderLogin } from '../views/login.js';
import { renderToday } from '../views/heute.js';
import { renderKalender } from '../views/kalender.js';
import { renderTraining } from '../views/training.js';
import { renderCoach } from '../views/coach.js';
import { renderKapseln } from '../views/kapseln.js';
import { renderMehr } from '../views/mehr.js';
import { renderRunForm } from '../views/lauf.js';
import { renderHistory } from '../views/verlauf.js';
import { renderPlan } from '../views/plan.js';
import { renderReport } from '../views/bericht.js';
import { renderHelp } from '../views/hilfe.js';
import { renderSettings } from '../views/einstellungen.js';

/** Aktuelle Seite als Name (für Auto-Update und Soft-Refresh) */
export const page = () => (location.hash || '#heute').slice(1);

export function route() {
  stopTimer();
  closeSheet();
  window.scrollTo(0, 0);
  if (!getToken()) return renderLogin();
  const h = page();
  const [base, a, b] = h.split('/');
  if (base === 'tag' || base === 'heute') {
    if (a !== undefined) { state.date = isDate(a) ? a : today(); state.mini = isMini(state.date); return renderToday(); }
  }
  if (base === 'lauf') { if (isDate(a)) state.date = a; state.data = null; return renderRunForm(/^\d+$/.test(b || '') ? +b : null); }
  if (base === 'training') state.mini = isMini(isDate(a) ? a : today());
  if (base === 'training') return renderTraining(isDate(a) ? a : today(), b !== undefined && /^\d+$/.test(b) ? +b : null);
  if (base === 'dehnen') { state.mini = isMini(isDate(a) ? a : today()); return renderTraining(isDate(a) ? a : today(), b !== undefined && /^\d+$/.test(b) ? +b : null, 'dehnen'); }
  if (base === 'kalender') return renderKalender(a);
  switch (h) {
    case 'woche': history.replaceState(null, '', '#kalender'); return renderKalender();
    case 'coach': return renderCoach();
    case 'kapseln': return renderKapseln();
    case 'mehr': return renderMehr();
    case 'plan': return renderPlan();
    case 'verlauf': return renderHistory();
    case 'hilfe': return renderHelp();
    case 'einstellungen': return renderSettings();
    case 'bericht': return renderReport();
    case 'check': state.date = today(); state.mini = isMini(state.date); return renderToday({ openCheck: true });
    default:
      state.date = today(); state.mini = isMini(state.date);
      return renderToday();
  }
}
