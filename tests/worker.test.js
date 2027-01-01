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

describe('Serie, Kalender und Bericht zählen gleich (Prüfung 31.12.)', () => {
  const ex = (sql, ...a) => DB.db.prepare(sql).run(...a);
  const addRun = (d) => ex("INSERT INTO runs (date, workout, duration_s, distance_m, source, created_at) VALUES (?, 'Locker (frei)', 2400, 7000, 'app', ?)", d, `${d}T17:00:00Z`);
  const doAll = async (t, d, share = 1) => {
    const day = (await (await call(`/day?date=${d}`, { token: t })).json()).day;
    if (day.type === 'run') return addRun(d);
    if (day.type !== 'strength') return null;
    const items = day.items.filter((i) => i.kind === 'exercise');
    for (const i of items.slice(0, Math.ceil(items.length * share))) ex('INSERT OR REPLACE INTO done (date, item_id, value, done_at) VALUES (?, ?, ?, ?)', d, i.id, Math.max(1, (i.setList || []).length), `${d}T17:00:00Z`);
    return null;
  };
  const get = async (p, t) => (await call(p, { token: t })).json();
  const range = (a, b) => { const o = []; for (let x = Date.parse(a); x <= Date.parse(b); x += 864e5) o.push(new Date(x).toISOString().slice(0, 10)); return o; };
  const cal = async (t, d) => (await get(`/month?m=${d.slice(0, 7)}`, t)).days.find((x) => x.date === d);

  it('Pausentag wird 60 Tage alt: Serie bleibt; nach 120 Tagen zählt sie weiter', async () => {
    const t = await login();
    ex("INSERT INTO overrides (date, field, value, reason, created_at) VALUES ('2027-01-05', 'pause', '1', 'Pause gewünscht', '2027-01-05T05:00:00Z')");
    for (const d of range('2026-12-20', '2027-05-01')) if (d !== '2027-01-05') { at(`${d}T20:00:00Z`); await doAll(t, d); }
    let last = 0;
    for (const d of ['2027-02-28', '2027-03-01', '2027-03-04', '2027-03-20', '2027-04-20', '2027-05-01']) { at(`${d}T21:00:00Z`); const s = await get('/streak', t); expect(s.count).toBeGreaterThanOrEqual(last); expect(s.best).toBeGreaterThanOrEqual(s.count); last = s.count; }
    expect(last).toBeGreaterThan(90);
  }, 60000);
  it('Training gemacht, abends Schmerz oder krank: zählt überall weiter', async () => {
    const t = await login(); at('2027-01-06T18:00:00Z'); await doAll(t, '2027-01-06');
    const vorher = (await get('/streak', t)).count; expect(vorher).toBeGreaterThan(0);
    for (const body of [{ date: '2027-01-06', squat: 7, shin: 0 }, { date: '2027-01-06', squat: 0, shin: 0, sick: true }]) {
      expect((await call('/check', { method: 'POST', token: t, body })).status).toBe(200);
      expect((await get('/streak', t)).count).toBe(vorher);
      expect(await cal(t, '2027-01-06')).toMatchObject({ done: true, sick: false });
      expect((await get('/week?date=2027-01-06', t)).days.find((x) => x.date === '2027-01-06')).toMatchObject({ complete: true, type: 'strength' });
      expect((await get('/day?date=2027-01-06', t)).complete).toBe(true);
    }
  });
  it('„Wieder fit“ hebt Krank-Einträge ab diesem Tag auf, nicht die Tage davor', async () => {
    const t = await login();
    for (const d of ['05', '06', '07']) ex("INSERT INTO overrides (date, field, value, reason, created_at) VALUES (?, 'pause', '1', 'Krank', '2027-01-05T06:00:00Z')", `2027-01-${d}`);
    ex("INSERT INTO athlete_notes (date, text, created_at) VALUES ('2027-01-06', 'Ich bin wieder fit', '2027-01-06T08:00:00Z')");
    at('2027-01-07T09:00:00Z');
    expect((await cal(t, '2027-01-05')).sick).toBe(true); expect((await cal(t, '2027-01-06')).sick).toBe(false); expect((await cal(t, '2027-01-07')).sick).toBe(false);
    expect((await get('/day?date=2027-01-07', t)).day.type).toBe('run');
  });
  it('Wochenbericht: ein Satz je Übung oder ein Lauf am Kraft-Tag reicht nicht', async () => {
    const t = await login(); at('2027-01-10T20:00:00Z');
    for (const d of ['2027-01-05', '2027-01-07', '2027-01-10']) addRun(d);
    await doAll(t, '2027-01-06'); addRun('2027-01-08');
    for (const i of (await get('/day?date=2027-01-08', t)).day.items.filter((x) => x.kind === 'exercise')) ex("INSERT INTO done (date, item_id, value, done_at) VALUES ('2027-01-08', ?, 1, '2027-01-08T17:00:00Z')", i.id);
    const w = (await get('/week?date=2027-01-10', t)).days.filter((x) => x.complete && ['run', 'strength'].includes(x.type)).length;
    const r = await get('/report?date=2027-01-10', t); expect(r).toMatchObject({ planned: 5, done: w }); expect(w).toBe(4);
  });
  it('fertiges Training lässt sich nicht verschieben, ein vergangenes auch nicht', async () => {
    const t = await login(); at('2027-01-06T18:00:00Z'); await doAll(t, '2027-01-06');
    expect((await call('/move', { method: 'POST', token: t, body: { date: '2027-01-06' } })).status).toBe(400);
    expect((await call('/move', { method: 'POST', token: t, body: { date: '2027-01-05' } })).status).toBe(400);
    expect(rows('SELECT * FROM overrides')).toHaveLength(0);
  });
});

describe('Anmeldung ist einfach und bleibt', () => {
  it('Striche, Leerzeichen und kleine Buchstaben sind egal', async () => {
    for (const code of ['test-2222', ' TEST 2222 ', 'Test–22 22']) expect((await call('/auth', { method: 'POST', body: { code } })).status).toBe(200);
    expect((await call('/auth', { method: 'POST', body: { code: '---' } })).status).toBe(401);
    expect(rows('SELECT * FROM login_attempts')).toHaveLength(1);
  });
  it('wer die App benutzt, wird nie abgemeldet; alt und unbenutzt läuft ab', async () => {
    const t = await login();
    expect((await call('/streak', { token: t })).headers.get('X-Token')).toBeNull();
    at('2027-03-01T08:00:00Z'); const r = await call('/streak', { token: t }); const neu = r.headers.get('X-Token'); expect(neu).toBeTruthy();
    at('2028-02-01T08:00:00Z'); expect((await call('/streak', { token: neu })).status).toBe(200); expect((await call('/streak', { token: t })).status).toBe(401);
  });
  it('Coach- und Uhr-Schlüssel bekommen keinen App-Schlüssel', async () => {
    for (const [p, token] of [['/coach/summary', 'coach'], ['/watch/plan', 'watch'], ['/day', 'coach'], ['/day', 'falsch']]) expect((await call(p, { token })).headers.get('X-Token')).toBeNull();
  });
});

describe('Coach-Anfragen: strenger und sauber zurücknehmbar', () => {
  const post = (p, body) => call(p, { method: 'POST', token: 'coach', body });
  it('ungültige Tage, zu lange Daten und falsche Werte werden abgelehnt', async () => {
    for (const date of ['2027-13-45', '2027-02-31', '9999-12-31', '2027-01-04']) expect((await post('/coach/plan', { date, kind: 'run', data: { runNote: 'x' } })).status).toBe(400);
    expect((await post('/coach/plan', { date: '2027-01-07', kind: 'strength', data: { reason: 'x'.repeat(5000) } })).status).toBe(400);
    expect((await post('/coach/plan', { date: '2027-01-07', kind: 'run', data: { pause: 'ja' } })).status).toBe(400);
    for (const days of [null, 5, [null]]) expect((await post('/coach/wellness', { days })).status).toBeLessThan(500);
    const r = await (await post('/coach/runs', { runs: [{ date: '2027-01-05', ext_id: 'leer' }] })).json(); expect(r.added).toBe(0);
  });
  it('Lauf ändern und zurücknehmen: wieder der Lauf aus dem Plan', async () => {
    const t = await login(); const w = async () => (await (await call('/day?date=2027-01-12', { token: t })).json()).day.workout;
    const plan = await w();
    expect((await (await post('/coach/plan', { date: '2027-01-12', kind: 'run', data: { workout: 'Locker (frei)', runNote: 'Ruhig.', reason: 'müde' } })).json()).ok).toBe(true); expect(await w()).toBe('Locker (frei)');
    expect((await (await post('/coach/plan-change', { action: 'undo', date: '2027-01-12' })).json()).ok).toBe(true); expect(await w()).toBe(plan);
    expect(rows("SELECT * FROM coach_plan WHERE kind = 'run'")).toHaveLength(0);
  });
  it('Plan verschieben nimmt die Hinweise des Coachs mit', async () => {
    await post('/coach/plan', { date: '2027-01-12', kind: 'run', data: { runNote: 'Ruhig.' } }); await post('/coach/plan', { date: '2027-01-17', kind: 'run', data: { runNote: 'Lang.' } });
    expect((await (await post('/coach/plan-change', { action: 'shift', from: '2027-01-07', days: 5, reason: 'krank gewesen' })).json()).ok).toBe(true);
    expect(rows("SELECT date FROM coach_plan WHERE kind = 'run' ORDER BY date").map((r) => r.date)).toEqual(['2027-01-17', '2027-01-22']);
  });
  it('Kurzfassung gilt nicht mehr, wenn Janis danach krank meldet', async () => {
    const t = await login(); await post('/coach/brief', { gestern: 'Gut gelaufen.', geaendert: 'Nichts geändert.', heute: 'Heute: Tempo-Lauf.', achten: 'Trinken.' });
    const b = async () => (await call('/coach/brief', { token: t })).json(); expect((await b()).source).toBe('coach');
    await call('/check', { method: 'POST', token: t, body: { date: '2027-01-05', squat: 0, shin: 0, sick: true } });
    const x = await b(); expect(x).toMatchObject({ source: 'auto', gestern: 'Gut gelaufen.' }); expect(x.heute).not.toMatch(/Tempo/); expect(x.geaendert).toMatch(/krank/);
  });
});

it('App: ein Datum, das es nicht gibt, wird abgelehnt statt auf heute zu landen', async () => {
  const t = await login();
  expect((await call('/done', { method: 'POST', token: t, body: { date: '2027-02-31', item_id: 'x', value: 1 } })).status).toBe(400);
  expect((await call('/day?date=9999-12-31', { token: t })).status).toBe(400);
  expect(rows('SELECT * FROM done')).toHaveLength(0);
});

// Das ganze Jahr: jeder Tag wird abends geöffnet, auch Sonntage, Monatsenden, Sommerzeit und die Zeit nach dem Plan
it.each([['2027-01-01', 91], ['2027-04-02', 91], ['2027-07-02', 91], ['2027-10-01', 92]])('Jahreslauf ab %s: jede Seite antwortet an jedem Tag', async (from, n) => {
  seedCaps(); at(`${from}T12:00:00Z`); const bad = [];
  let t = await login();
  for (let i = 0; i < n; i++) {
    const d = new Date(Date.parse(from) + i * 864e5).toISOString().slice(0, 10); at(`${d}T17:30:00Z`);
    if (i % 14 === 0) t = await login();
    for (const p of ['/day', `/month?m=${d.slice(0, 7)}`, '/streak', '/kapseln', '/week']) {
      const r = await call(p, { token: t }); const txt = await r.text();
      if (r.status !== 200 || /NaN|undefined|Invalid Date/.test(txt)) bad.push(`${d} ${p} ${r.status}`);
    }
  }
  expect(bad).toEqual([]);
}, 60000);
