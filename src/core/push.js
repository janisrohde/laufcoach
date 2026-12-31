// Nachrichten aufs Handy: anmelden, still erneuern, Stand anzeigen
import { api, getToken } from '../api.js';
import { VAPID_PUBLIC_KEY } from '../vapid-public.js';
import { toast } from './ui.js';

function urlB64ToUint8Array(b) {
  const pad = '='.repeat((4 - (b.length % 4)) % 4);
  const raw = atob((b + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && typeof Notification !== 'undefined';
/** 'ok' | 'ask' | 'denied' | 'install' | 'unsupported' */
export function pushState() {
  if (!pushSupported()) return isStandalone() ? 'unsupported' : 'install';
  return Notification.permission === 'granted' ? 'ok' : Notification.permission === 'denied' ? 'denied' : 'ask';
}

const sameKey = (sub, key) => { const k = sub.options?.applicationServerKey; if (!k) return true; const a = new Uint8Array(k); return a.length === key.length && a.every((x, i) => x === key[i]); };

/** Anmeldung holen (oder neu machen) und an den Server schicken. fresh = alte Anmeldung wegwerfen. */
async function subscribe(fresh = false) {
  const key = urlB64ToUint8Array(VAPID_PUBLIC_KEY);
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  let old = null;
  if (sub && (fresh || !sameKey(sub, key))) { old = sub.endpoint; await sub.unsubscribe().catch(() => {}); sub = null; }
  sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await api('/push/subscribe', { method: 'POST', body: { subscription: sub.toJSON(), old } });
}

let synced = false;
/** Beim App-Start: Erlaubnis da → Anmeldung prüfen und still erneuern. */
export async function syncPush() {
  if (synced || !getToken() || pushState() !== 'ok') return false;
  synced = true;
  try { await subscribe(); return true; } catch { synced = false; return false; }
}

/** Knopf „Nachrichten einschalten“ (muss direkt aus einem Tippen kommen, sonst fragt das iPhone nicht). */
export async function enablePush() {
  const st = pushState();
  if (st === 'install') { toast('Erst die App zum Home-Bildschirm hinzufügen und von dort öffnen.', 5000); return false; }
  if (st === 'unsupported') { toast('Dieses Gerät kann keine Nachrichten empfangen.', 4000); return false; }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') { toast('Nicht erlaubt. iPhone-Einstellungen → Mitteilungen → Laufcoach → einschalten.', 6000); return false; }
  try { await subscribe(true); } catch (e) { toast(`Anmelden hat nicht geklappt: ${e.message}`, 5000); return false; }
  synced = true;
  return true;
}
