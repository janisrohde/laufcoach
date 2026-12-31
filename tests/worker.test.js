// Ganzer Server gegen eine echte SQLite-Datenbank im Speicher: Nachrichten-Uhrwerk, Uhr-Schlüssel, Kapseln, Zugriff.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createRequire } from 'node:module';
import { webcrypto, createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { Decoder, Stream } from '@garmin/fitsdk';
import worker from '../worker/src/index.js';
import { pushHostOk, vapidSubject } from '../worker/src/push.js';

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite');
const b64 = (x) => Buffer.from(x).toString('base64url');

function d1() {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync('worker/migrations').sort()) db.exec(readFileSync(`worker/migrations/${f}`, 'utf8'));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
  });
  return { db, prepare: (sql) => stmt(sql), batch: async (l) => { const r = []; db.exec('BEGIN'); try { for (const s of l) r.push(await s.run()); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } return r; } };
}

let env; let DB; let vapid; let userKeys; let pushed; let answer; let waits;
const at = (iso) => vi.setSystemTime(new Date(iso)); // Januar: Berlin = UTC + 1
const cronAt = async (iso) => { at(iso); waits = []; await worker.scheduled({}, env, { waitUntil: (p) => waits.push(p) }); await Promise.all(waits); };
const call = async (path, { method = 'GET', body, token } = {}) => {
  waits = [];
  const res = await worker.fetch(new Request(`https://api.test${path}`, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined }), env, { waitUntil: (p) => waits.push(p) });
  await Promise.all(waits); return res;
};
const login = async () => (await (await call('/auth', { method: 'POST', body: { code: 'TEST2222' } })).json()).token;
const EP = 'https://web.push.apple.com/abc';
const subscribe = async (token, endpoint = EP, old) => call('/push/subscribe', { method: 'POST', token, body: { old, subscription: { endpoint, keys: userKeys } } });
const rows = (sql) => DB.db.prepare(sql).all();
const CAPS = [
  { id: 'a', name: 'A', on: true, substances: ['X'], stock: 10 },
  { id: 'z', name: 'Z', on: true, days: [1, 4], maxPerWeek: 2, substances: ['Zi'] },
  { id: 'm', name: 'M', slot: 'pm', on: true },
  { id: 'd', name: 'D', on: false, needsOk: true, needsLabel: true },
];
const seedCaps = () => DB.db.prepare("INSERT INTO settings (key, value) VALUES ('kapseln', ?)").run(JSON.stringify(CAPS));

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); at('2027-01-05T05:00:00Z');
  if (!vapid) {
    const kp = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    vapid = { pub: b64(await webcrypto.subtle.exportKey('raw', kp.publicKey)), priv: (await webcrypto.subtle.exportKey('jwk', kp.privateKey)).d };
    const uk = await webcrypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    userKeys = { p256dh: b64(await webcrypto.subtle.exportKey('raw', uk.publicKey)), auth: b64(webcrypto.getRandomValues(new Uint8Array(16))) };
  }
  DB = d1();
  env = { DB, ALLOWED_ORIGIN: 'https://app.test', ACCESS_CODE_HASH: `s:${createHash('sha256').update('sTEST2222').digest('hex')}`, SESSION_SECRET: 'x', COACH_TOKEN: 'coach', WATCH_TOKEN: 'watch', STRAVA_VERIFY_TOKEN: 'v', VAPID_PUBLIC_KEY: vapid.pub, VAPID_PRIVATE_KEY: vapid.priv, VAPID_SUBJECT: 'mailto:x@example.com' };
  pushed = []; answer = () => new Response('', { status: 201 });
  vi.stubGlobal('fetch', async (u, o) => { pushed.push({ u: String(u), at: new Date().toISOString(), o }); return answer(u); });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('Nachrichten-Uhrwerk', () => {
  it('ohne Gerät: nie als gesendet eintragen; nach Anmeldung im Zeitfenster kommt sie doch', async () => {
    const t = await login();
    await cronAt('2027-01-05T05:45:00Z');
    expect(pushed).toHaveLength(0); expect(rows('SELECT * FROM push_log')).toHaveLength(0);
    expect(rows("SELECT * FROM push_attempts WHERE status='none'")).toHaveLength(1);
    expect((await subscribe(t)).status).toBe(200);
    await cronAt('2027-01-05T06:00:00Z'); await cronAt('2027-01-05T06:15:00Z');
    expect(pushed).toHaveLength(1);
  });
  it('Fehler: nächster Lauf versucht es wieder, nach 3 Fehlern Schluss', async () => {
    await subscribe(await login()); answer = () => new Response('kaputt', { status: 500 });
    for (const m of ['05:45', '06:00', '06:15', '06:30']) await cronAt(`2027-01-05T${m}:00Z`);
    expect(pushed).toHaveLength(3); expect(rows('SELECT * FROM push_log')).toHaveLength(0);
  });
  it('Fehler, dann Erfolg: genau eine Zustellung', async () => {
    await subscribe(await login()); let n = 0; answer = () => new Response('', { status: n++ ? 201 : 503 });
    for (const m of ['05:45', '06:00', '06:15', '06:30']) await cronAt(`2027-01-05T${m}:00Z`);
    expect(pushed).toHaveLength(2); expect(rows('SELECT ok FROM push_attempts').map((r) => r.ok)).toEqual([0, 1]);
  });
  it('zwei gleichzeitige Läufe schicken nicht doppelt', async () => {
    await subscribe(await login()); at('2027-01-05T05:45:00Z'); const w = [];
    await worker.scheduled({}, env, { waitUntil: (p) => w.push(p) }); await worker.scheduled({}, env, { waitUntil: (p) => w.push(p) }); await Promise.all(w);
    expect(pushed).toHaveLength(1);
  });
  it('410: totes Gerät wird entfernt', async () => {
    const t = await login(); await subscribe(t); answer = () => new Response('', { status: 410 });
    const r = await (await call('/push/test', { method: 'POST', token: t })).json();
    expect(r.ok).toBe(false); expect(r.error).toBeTruthy(); expect(rows('SELECT * FROM push_subs')).toHaveLength(0);
  });
  it('eine ganze Woche: höchstens 5 am Tag, keine doppelt', async () => {
    seedCaps(); await subscribe(await login());
    for (let d = 4; d <= 10; d++) {
      const before = pushed.length;
      for (let q = 0; q < 96; q++) await cronAt(new Date(Date.UTC(2027, 0, d, -1, q * 15)).toISOString());
      expect(pushed.length - before).toBeGreaterThan(0); expect(pushed.length - before).toBeLessThanOrEqual(5);
    }
    const keys = rows('SELECT key FROM push_attempts WHERE ok = 1').map((r) => r.key); expect(new Set(keys).size).toBe(keys.length);
  }, 60000);
  it('Coach ändert den Lauf nach der Morgen-Nachricht: eine „Plan geändert“-Nachricht', async () => {
    await subscribe(await login()); await cronAt('2027-01-05T05:45:00Z'); expect(pushed).toHaveLength(1);
    const r = await call('/coach/override', { method: 'POST', token: 'coach', body: { date: '2027-01-05', field: 'workout', value: 'Locker (frei)', reason: 'Du bist müde.' } });
    expect(r.status).toBe(200);
    const n = pushed.length; await cronAt('2027-01-05T07:00:00Z'); await cronAt('2027-01-05T07:15:00Z');
    expect(rows("SELECT * FROM push_attempts WHERE kind='change'")).toHaveLength(1); expect(pushed.length).toBe(n + 1);
  });
  it('eigene Verschiebung löst keine Nachricht aus', async () => {
    const t = await login(); await subscribe(t); await cronAt('2027-01-05T05:45:00Z'); at('2027-01-05T06:50:00Z');
    expect((await call('/move', { method: 'POST', token: t, body: { from: '2027-01-05', to: '2027-01-06', date: '2027-01-05' } })).status).toBe(200);
    await cronAt('2027-01-05T07:00:00Z'); expect(rows("SELECT * FROM push_attempts WHERE kind='change'")).toHaveLength(0);
  });
  it('fremde Adressen werden nie aufgerufen', async () => {
    const t = await login();
    for (const e of ['https://evil.test/x', 'http://web.push.apple.com/x', 'https://web.push.apple.com.evil.test/x', 'http://127.0.0.1/x', 'https://x@evil.test', 'nix']) { expect(pushHostOk(e)).toBe(false); expect((await subscribe(t, e)).status).toBe(400); }
    expect(vapidSubject('mailto:x@example.com')).toMatch(/^https:/);
  });
  it('neue Anmeldung ersetzt die alte', async () => { const t = await login(); await subscribe(t); await subscribe(t, `${EP}2`, EP); expect(rows('SELECT endpoint FROM push_subs').map((r) => r.endpoint)).toEqual([`${EP}2`]); });
});

describe('Uhr', () => {
  it('nur mit eigenem Schlüssel, und der darf sonst nichts', async () => {
    const t = await login();
    for (const token of [undefined, 'falsch', 'coach', t]) expect((await call('/watch/plan', { token })).status).toBe(401);
    for (const p of ['/day', '/kapseln', '/coach/summary', '/settings', '/month']) expect((await call(p, { token: 'watch' })).status).toBe(401);
    env.WATCH_TOKEN = undefined; expect((await call('/watch/plan', { token: '' })).status).toBe(401); expect((await call('/watch/plan', { token: 'undefined' })).status).toBe(401);
  });
  it('Plan, Datei, Bestätigung und Anzeige in der App gehören zusammen', async () => {
    const t = await login(); const plan = await (await call('/watch/plan', { token: 'watch' })).json();
    expect(plan.runs[0].d).toBe('2027-01-05');
    const f = await call('/watch/workout/2027-01-05.fit', { token: 'watch' }); const bytes = Buffer.from(await f.arrayBuffer());
    const dec = new Decoder(Stream.fromBuffer(bytes)); expect(dec.checkIntegrity()).toBe(true); expect(dec.read().messages.workoutMesgs[0].wktName).toBe(plan.runs[0].n);
    expect((await call('/watch/workout/2027-01-06.fit', { token: 'watch' })).status).toBe(404);
    let w = (await (await call('/day?date=2027-01-05', { token: t })).json()).watch; expect(w).toMatchObject({ setup: false, onWatch: false });
    expect(await (await call('/watch/ack', { method: 'POST', token: 'watch', body: { v: 'alt', ok: ['2027-01-05'] } })).json()).toMatchObject({ ok: false });
    expect(await (await call('/watch/ack', { method: 'POST', token: 'watch', body: { v: plan.v, ok: ['2027-01-05', '2030-01-01'], fail: [] } })).json()).toEqual({ ok: true });
    w = (await (await call('/day?date=2027-01-05', { token: t })).json()).watch; expect(w).toMatchObject({ setup: true, onWatch: true });
    const bg = async (v) => call('/watch/ack', { method: 'POST', token: 'watch', body: { v, ok: [], fail: [], src: 'bg', err: 'bg ungeprueft: 2027-01-05' } });
    await bg(plan.v); expect((await (await call('/day?date=2027-01-05', { token: t })).json()).watch.onWatch).toBe(true); // Bestätigtes bleibt
    await call('/coach/override', { method: 'POST', token: 'coach', body: { date: '2027-01-05', field: 'workout', value: 'Locker (frei)', reason: 'Müde.' } });
    w = (await (await call('/day?date=2027-01-05', { token: t })).json()).watch; expect(w.onWatch).toBe(false);
    await bg((await (await call('/watch/plan', { token: 'watch' })).json()).v); w = (await (await call('/day?date=2027-01-05', { token: t })).json()).watch; expect(w).toMatchObject({ onWatch: false, loaded: true });
    const f2 = Buffer.from(await (await call('/watch/workout/2027-01-05.fit', { token: 'watch' })).arrayBuffer()); expect(f2.equals(bytes)).toBe(false);
  });
});

describe('Kapseln über die App', () => {
  it('ohne Anmeldung nichts', async () => { for (const [p, method] of [['/kapseln', 'GET'], ['/kapseln/take', 'POST'], ['/kapseln/product', 'POST'], ['/kapseln/box', 'POST']]) expect((await call(p, { method, body: method === 'POST' ? {} : undefined })).status).toBe(401); });
  it('abhaken, zurücknehmen, Bestand, doppelt tippen', async () => {
    seedCaps(); const t = await login(); const take = async (on, product = 'a', date = '2027-01-05') => { const r = await call('/kapseln/take', { method: 'POST', token: t, body: { date, product, on } }); return { status: r.status, ...(await r.json()) }; };
    const stock = (k) => k.products.find((p) => p.id === 'a').stock;
    expect(stock(await take(true))).toBe(9); expect(stock(await take(true))).toBe(9); expect(stock(await take(false))).toBe(10); expect(stock(await take(false))).toBe(10);
    expect((await take(true, 'z')).status).toBe(400); expect((await take(true, 'd')).status).toBe(400); expect((await take(true, 'a', '2027-01-04')).status).toBe(400); expect((await take(false, 'a', '2027-01-04')).status).toBe(400); expect((await take(true, 'gibtsnicht')).status).toBe(400);
  });
  it('gesperrtes Produkt bleibt aus; Box füllen und leeren', async () => {
    seedCaps(); const t = await login(); const post = (p, body) => call(p, { method: 'POST', token: t, body });
    expect((await post('/kapseln/product', { product: 'd', on: true })).status).toBe(400);
    let k = await (await post('/kapseln/box', { filled: true })).json(); expect(k.filledAt).toBeTruthy(); expect(k.changed).toEqual([]);
    k = await (await post('/kapseln/box', { filled: false })).json(); expect(k.filledAt).toBeNull(); expect(k.raw).toBeUndefined();
  });
  it('der Coach hat keinen Pfad zum Ändern von Kapseln', async () => {
    seedCaps(); const before = rows("SELECT value FROM settings WHERE key='kapseln'")[0].value;
    for (const p of ['/coach/kapseln', '/coach/kapseln/product', '/kapseln/product', '/settings']) expect((await call(p, { method: 'POST', token: 'coach', body: { product: 'd', on: true, ok: true, label: 'x', kapseln: '[]' } })).status).toBeGreaterThanOrEqual(400);
    expect(rows("SELECT value FROM settings WHERE key='kapseln'")[0].value).toBe(before);
  });
});

it('alle App-Seiten antworten ohne Serverfehler', async () => {
  seedCaps(); const t = await login();
  for (const p of ['/day', '/day?date=2027-01-10', '/week', '/month', '/month?m=2027-03', '/streak', '/kapseln', '/settings', '/history', '/report', '/chat']) expect((await call(p, { token: t })).status, p).toBe(200);
  for (const p of ['/coach/summary', '/coach/brief']) expect((await call(p, { token: 'coach' })).status, p).toBe(200);
});
