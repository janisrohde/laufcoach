// Gemeinsamer Zustand der App + kleine Text-Helfer
import { berlinDate, addDays, formatLong } from '../../shared/plan.js';

export const app = document.getElementById('app');
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const today = () => berlinDate();

/** date: angezeigter Tag · data: Antwort von /day · mini: kurze Version · exIdx: Übung im Training */
export const state = { date: today(), data: null, mini: false, chat: null, lastToday: today(), exIdx: null };

/** Gehört eine langsame Antwort noch zur Seite, die gerade offen ist? Vor dem Laden merken, danach vergleichen. */
export const viewKey = () => `${location.hash}|${state.date}`;

export const isDate = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x || '');
export const fmtSec = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export const timeOf = (iso) => { try { return new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); } catch { return ''; } };
export const berlinDay = (iso) => { try { return berlinDate(new Date(iso)); } catch { return ''; } };
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export const wdShort = (d) => WD[new Date(d + 'T12:00:00Z').getUTCDay()];
export const dm = (d) => `${+d.slice(8)}.${+d.slice(5, 7)}.`;
/** „Heute“, „Gestern“, „Morgen“ oder „Mo 14.12.“ */
export const dayLabel = (d) => {
  const t = today();
  if (d === t) return 'Heute';
  if (d === addDays(t, -1)) return 'Gestern';
  if (d === addDays(t, 1)) return 'Morgen';
  return `${wdShort(d)} ${dm(d)}`;
};
export { formatLong };

/** Kurze Version je Tag merken, damit sie beim Zurückgehen und Neuladen bleibt. */
export const isMini = (date) => { try { return localStorage.getItem(`mini:${date}`) === '1'; } catch { return false; } };
export const setMini = (date, on) => { try { if (on) localStorage.setItem(`mini:${date}`, '1'); else localStorage.removeItem(`mini:${date}`); } catch { /* egal */ } };
