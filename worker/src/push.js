// Versand der Nachrichten: merkt sich jede Zustellung, wiederholt Fehler, schickt nie doppelt.
import { buildPushPayload } from '@block65/webcrypto-web-push';
import { MAX_TRIES } from '../../shared/notify.js';

const now = () => new Date().toISOString();
const APP_URL = 'https://janisrohde.github.io/laufcoach/';
/** Kontakt für Apple/Google: echte Adresse der App statt Platzhalter-Mail (VAPID erlaubt https oder mailto). */
export const vapidSubject = (s) => (!s || /example\.(com|org)|localhost/i.test(s) ? APP_URL : s);

/** Nur echte Push-Dienste als Ziel (sonst könnte der Server beliebige Adressen aufrufen). */
export function pushHostOk(endpoint, env = {}) {
  let u; try { u = new URL(endpoint); } catch { return false; }
  if (env.DEV_PUSH === '1' && ['localhost', '127.0.0.1'].includes(u.hostname)) return true;
  if (u.protocol !== 'https:' || u.port) return false;
  return u.hostname === 'web.push.apple.com' || u.hostname.endsWith('.push.apple.com') || u.hostname === 'fcm.googleapis.com'
    || u.hostname === 'updates.push.services.mozilla.com' || u.hostname.endsWith('.notify.windows.com');
}

async function logAttempt(env, kind, key, status, ok, reason) {
  try {
    await env.DB.prepare('INSERT INTO push_attempts (at, kind, key, status, ok, reason) VALUES (?, ?, ?, ?, ?, ?)').bind(now(), kind, key, String(status), ok ? 1 : 0, reason ? String(reason).slice(0, 200) : null).run();
  } catch (e) { console.log('push_attempts', e.message); }
}

/** An alle angemeldeten Geräte schicken. Rückgabe: { sent, devices, status } (status = letzter Fehler). */
export async function sendPush(env, payload, { kind = 'coach', key = null } = {}) {
  const { results } = await env.DB.prepare('SELECT * FROM push_subs').all();
  if (!results.length) { await logAttempt(env, kind, key, 'none', false, 'kein Gerät angemeldet'); return { sent: 0, devices: 0, status: 'none' }; }
  const vapid = { subject: vapidSubject(env.VAPID_SUBJECT), publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY };
  let sent = 0; let status = null;
  for (const row of results) {
    try {
      const sub = { endpoint: row.endpoint, expirationTime: null, keys: JSON.parse(row.keys_json) };
      const req = await buildPushPayload({ data: JSON.stringify(payload), options: { ttl: 3600 * 6, urgency: 'high' } }, sub, vapid);
      const res = await fetch(sub.endpoint, { ...req, signal: AbortSignal.timeout(10000) });
      if (res.ok) { sent++; await logAttempt(env, kind, key, res.status, true, null); continue; }
      status = res.status;
      await logAttempt(env, kind, key, res.status, false, await res.text().catch(() => ''));
      if (res.status === 404 || res.status === 410) await env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(row.endpoint).run();
    } catch (e) { status = 0; await logAttempt(env, kind, key, 0, false, e.message); }
  }
  return { sent, devices: results.length, status: sent ? null : status };
}

/**
 * Genau einmal pro Schlüssel. Erst reservieren, dann senden. Scheitert es, wird die Reservierung gelöst
 * und der nächste Cron-Lauf versucht es wieder (höchstens MAX_TRIES echte Versuche).
 */
export async function sendOnce(env, keys, kind, payload) {
  const [key, ...others] = keys;
  const tries = await env.DB.prepare("SELECT COUNT(*) AS n FROM push_attempts WHERE key = ? AND ok = 0 AND status != 'none'").bind(key).first();
  if (tries.n >= MAX_TRIES) return { sent: 0, status: 'tries' };
  // Ohne Gerät: nichts reservieren und nur einmal je Nachricht vermerken. Meldet sich das Handy im Zeitfenster an, kommt sie noch.
  const { n: devices } = await env.DB.prepare('SELECT COUNT(*) AS n FROM push_subs').first();
  if (!devices) {
    const seen = await env.DB.prepare("SELECT 1 AS x FROM push_attempts WHERE key = ? AND status = 'none'").bind(key).first();
    if (!seen) await logAttempt(env, kind, key, 'none', false, 'kein Gerät angemeldet');
    return { sent: 0, status: 'none' };
  }
  const claim = await env.DB.prepare(`INSERT INTO push_log (key, sent_at) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET sent_at = excluded.sent_at WHERE push_log.sent_at LIKE 'offen %' AND push_log.sent_at < ?`)
    .bind(key, `offen ${now()}`, `offen ${new Date(Date.now() - 600000).toISOString()}`).run();
  if (!claim.meta.changes) return { sent: 0, status: 'done' };
  const r = await sendPush(env, payload, { kind, key });
  if (r.sent) await env.DB.batch([key, ...others].map((k) => env.DB.prepare('INSERT OR REPLACE INTO push_log (key, sent_at) VALUES (?, ?)').bind(k, now())));
  else await env.DB.prepare("DELETE FROM push_log WHERE key = ? AND sent_at LIKE 'offen %'").bind(key).run();
  return r;
}

/** Stand für die Einstellungen: Geräte, letzte Zustellung, letzter Fehler danach. */
export async function pushStatus(env) {
  try {
    const [subs, ok, bad] = await Promise.all([
      env.DB.prepare('SELECT COUNT(*) AS n FROM push_subs').first(),
      env.DB.prepare('SELECT at, kind FROM push_attempts WHERE ok = 1 ORDER BY id DESC LIMIT 1').first(),
      env.DB.prepare('SELECT at, kind, status FROM push_attempts WHERE ok = 0 ORDER BY id DESC LIMIT 1').first(),
    ]);
    return { devices: subs.n, lastOk: ok || null, lastError: bad && (!ok || bad.at > ok.at) ? bad : null };
  } catch { return { devices: null, lastOk: null, lastError: null }; }
}
