// Einstieg der Laufcoach-App (Remake „Arena“, 18.12.2026)
// Aufbau: core/ (Router, Zustand, Oberfläche, Timer, Push, Update, Daten) + views/ (je Bildschirm eine Datei)
import '@fontsource/archivo-black/latin-400.css';
import '@fontsource-variable/inter/wght.css';
import './style.css';
import { API } from './api.js';
import { route } from './core/router.js';
import { startAutoUpdate } from './core/update.js';
import { syncPush } from './core/push.js';

window.addEventListener('hashchange', route);
startAutoUpdate();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
route();
syncPush();
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncPush(); });
window.__API = API;
