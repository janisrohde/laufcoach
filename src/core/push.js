// Benachrichtigungen (VAPID) – unverändert übernommen
import { api } from '../api.js';
import { VAPID_PUBLIC_KEY } from '../vapid-public.js';
import { toast } from './ui.js';

function urlB64ToUint8Array(b) {
  const pad = '='.repeat((4 - (b.length % 4)) % 4);
  const raw = atob((b + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export async function enablePush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    toast(isStandalone() ? 'Dieses Gerät kann keine Benachrichtigungen.' : 'Erst zum Home-Bildschirm hinzufügen und von dort öffnen.', 4000);
    return false;
  }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') { toast('Benachrichtigungen sind nicht erlaubt. In den iPhone-Einstellungen → Laufcoach → Mitteilungen einschalten.', 5000); return false; }
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8Array(VAPID_PUBLIC_KEY) });
  await api('/push/subscribe', { method: 'POST', body: { subscription: sub.toJSON() } });
  toast('Benachrichtigungen sind an');
  return true;
}
