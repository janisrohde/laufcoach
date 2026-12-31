// Verbindung zum Server
export const API = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
  ? (localStorage.getItem('apiOverride') || 'https://laufcoach-api.janis-rohde.workers.dev')
  : 'https://laufcoach-api.janis-rohde.workers.dev';

const TOKEN_KEY = 'laufcoach_token';

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function setToken(t) {
  try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch { /* egal */ }
}

/** Beim Abmelden auch den gemerkten Tages-Stand löschen. */
export function clearLocal() { setToken(null); try { localStorage.removeItem('laufcoach_days'); } catch { /* egal */ } }

export class AuthError extends Error {}

export async function api(path, { method = 'GET', body } = {}) {
  const send = () => fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let res;
  // Haken und Lesen dürfen einmal wiederholt werden (doppelt senden schadet nicht)
  try { res = await send().catch((e) => { if (method !== 'GET' && path !== '/done') throw e; return new Promise((ok) => { setTimeout(ok, 900); }).then(send); }); } catch { throw new Error('Kein Netz. Bitte gleich nochmal versuchen'); }
  const fresh = res.headers.get('X-Token'); if (fresh && getToken()) setToken(fresh); // Anmeldung verlängert sich von allein
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path.startsWith('/coach/')) throw new Error(data.error || 'Fehler 401'); // Coach-Pfade melden nie ab
  if (res.status === 401 && path !== '/auth') { setToken(null); throw new AuthError('Bitte neu anmelden.'); }
  if (!res.ok) throw new Error(data.error || `Fehler ${res.status}`);
  return data;
}
