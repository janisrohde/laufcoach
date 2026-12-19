// Mehr: Liste zu Verlauf, Plan, Wochenbericht, Hilfe, Einstellungen
import { app, today } from '../core/state.js';
import { icon, nav, logo } from '../core/ui.js';

const ITEMS = [
  ['verlauf', 'chart', 'Verlauf', 'Puls, Kilometer, alle Läufe'],
  ['plan', 'list', 'Plan', 'Alle 12 Wochen auf einen Blick'],
  ['bericht', 'report', 'Wochenbericht', 'Was du diese Woche geschafft hast'],
  ['lauf', 'pen', 'Lauf selbst eintragen', 'Falls er nicht von der Uhr kommt'],
  ['hilfe', 'help', 'Hilfe', 'Zonen, Regeln, Übungen'],
  ['einstellungen', 'settings', 'Einstellungen', 'Benachrichtigungen, Schlaf, Strava'],
];
export function renderMehr() {
  nav('mehr');
  const build = typeof __BUILD__ !== 'undefined' ? __BUILD__ : 'dev';
  app.innerHTML = `<main class="page" id="main">
    <header class="head compact"><h1 class="big">MEHR</h1></header>
    <nav class="menu" aria-label="Weitere Seiten">${ITEMS.map(([h, ic, t, s]) => `<a href="#${h === 'lauf' ? `lauf/${today()}` : h}" class="menu-row">${icon(ic)}<span class="grow"><b>${t}</b><small>${s}</small></span>${icon('right', 'go')}</a>`).join('')}</nav>
    <footer class="mehr-foot">${logo()}<small>Stand ${build === 'dev' ? 'Entwicklung' : new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Berlin' }).format(new Date(build))}</small></footer>
  </main>`;
}
/** Kopf für Unterseiten von „Mehr“ mit Zurück-Knopf */
export const subHead = (title, back = '#mehr') => `<header class="t-head"><a class="round" href="${back}" aria-label="Zurück">${icon('left')}</a><h1 class="t-title big-sub">${title}</h1></header>`;
