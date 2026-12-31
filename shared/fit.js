// Baut aus der maschinenlesbaren `structure` eines Laufs (src/data/plan.json → workouts) eine Garmin-FIT-Workout-Datei.
// Läuft im Worker und in Node. Gleicher Input ergibt immer dieselben Bytes.

/** Höchstlängen, damit die Texte auf das kleine Display des Forerunner 55 passen. */
export const MAX_STEP_NAME = 15;
export const MAX_WATCH_NAME = 24;

const INTENSITIES = ['warmup', 'active', 'rest', 'recovery', 'cooldown'];
const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

// Schätzwerte nur für estMinutes, passend zu runMinutes() in plan.js
const EASY_MIN_PER_KM = 6.5;
const TEST_MIN_PER_KM = 5;
const OPEN_MINUTES = { active: 50, cooldown: 5 };

const isRepeat = (s) => s.repeat !== undefined;

/** "4:30" (min pro km) → Sekunden pro km */
function paceSeconds(pace) {
  const m = /^(\d{1,2}):([0-5]\d)$/.exec(pace);
  if (!m) throw new Error(`Tempo unlesbar: ${pace}`);
  return Number(m[1]) * 60 + Number(m[2]);
}

function checkStep(s) {
  const fail = (why) => { throw new Error(`Schritt „${s.name}“: ${why}`); };
  if (!s.name || s.name.length > MAX_STEP_NAME) fail(`Name fehlt oder ist länger als ${MAX_STEP_NAME} Zeichen`);
  if (!INTENSITIES.includes(s.intensity)) fail(`unbekannte Art ${s.intensity}`);
  if ([s.time, s.km, s.open].filter((v) => v !== undefined).length !== 1) fail('genau eines von time, km, open angeben');
  if (s.time !== undefined && !(s.time > 0)) fail('time muss größer als 0 sein');
  if (s.km !== undefined && !(s.km > 0)) fail('km muss größer als 0 sein');
  if (s.open !== undefined && s.open !== true) fail('open darf nur true sein');
  if (s.hr && s.pace) fail('höchstens ein Ziel je Schritt (Forerunner 55)');
  if (s.hr && !(s.hr.length === 2 && s.hr[0] > 0 && s.hr[0] < s.hr[1])) fail('hr muss [min, max] sein');
  if (s.pace && !(s.pace.length === 2 && paceSeconds(s.pace[0]) < paceSeconds(s.pace[1]))) fail('pace muss [schnell, langsam] sein');
}

function checkStructure(structure) {
  if (!Array.isArray(structure) || !structure.length) throw new Error('structure fehlt');
  for (const s of structure) {
    if (!isRepeat(s)) { checkStep(s); continue; }
    if (!(Number.isInteger(s.repeat) && s.repeat >= 2) || !s.steps?.length) throw new Error('Wiederholung braucht repeat ≥ 2 und steps');
    if (s.steps.some(isRepeat)) throw new Error('Wiederholung in einer Wiederholung geht nicht');
    s.steps.forEach(checkStep);
  }
}

function durationFields(s) {
  if (s.time !== undefined) return { durationType: 'time', durationValue: Math.round(s.time * 1000) }; // ms
  if (s.km !== undefined) return { durationType: 'distance', durationValue: Math.round(s.km * 100000) }; // cm
  return { durationType: 'open', durationValue: 0 }; // endet mit der Runden-Taste
}

function targetFields(s) {
  // targetValue 0 = eigener Bereich statt Zone. Werte unter 100 wären Prozent, deshalb bpm + 100.
  if (s.hr) return { targetType: 'heartRate', targetValue: 0, customTargetValueLow: s.hr[0] + 100, customTargetValueHigh: s.hr[1] + 100 };
  if (s.pace) {
    const mmPerS = (pace) => Math.round(1000000 / paceSeconds(pace)); // m/s × 1000
    return { targetType: 'speed', targetValue: 0, customTargetValueLow: mmPerS(s.pace[1]), customTargetValueHigh: mmPerS(s.pace[0]) };
  }
  return { targetType: 'open', targetValue: 0 };
}

/** Flache FIT-Schritte; eine Wiederholung steht als eigener Schritt HINTER ihren Teilen. */
function workoutSteps(structure) {
  const out = [];
  const push = (fields) => out.push({ messageIndex: out.length, ...fields });
  const pushStep = (s) => push({ wktStepName: s.name, intensity: s.intensity, ...durationFields(s), ...targetFields(s) });
  for (const s of structure) {
    if (!isRepeat(s)) { pushStep(s); continue; }
    const first = out.length;
    s.steps.forEach(pushStep);
    push({ durationType: 'repeatUntilStepsCmplt', durationValue: first, targetType: 'open', targetValue: s.repeat });
  }
  return out;
}

/**
 * FIT-Workout-Datei als Uint8Array.
 * serial: Zahl 1 … 4294967295, created: Date, ISO-Text oder ms. Beides bestimmt der Aufrufer,
 * damit die Datei bei gleichem Plan gleich bleibt.
 */
export function workoutFit(name, structure, { serial, created } = {}) {
  if (!name) throw new Error('Name fehlt');
  checkStructure(structure);
  if (!(Number.isInteger(serial) && serial > 0 && serial <= 0xffffffff)) throw new Error('serial muss eine ganze Zahl von 1 bis 4294967295 sein');
  const ms = created === undefined || created === null ? NaN : new Date(created).getTime();
  if (Number.isNaN(ms)) throw new Error('created fehlt oder ist kein Datum');

  const steps = workoutSteps(structure);
  const file = new FitFile();
  // Zeit in FIT = Sekunden seit 31.12.1989
  file.message(0, [[0, 'enum', 5], [1, 'u16', 255], [2, 'u16', 0], [3, 'u32z', serial], [4, 'u32', Math.floor(ms / 1000) - 631065600]]);
  file.message(26, [[4, 'enum', 1], [11, 'enum', 0], [6, 'u16', steps.length], [8, 'text', name]]);
  for (const x of steps) {
    file.message(27, [[254, 'u16', x.messageIndex], [0, 'text', x.wktStepName], [1, 'enum', DURATION[x.durationType]], [2, 'u32', x.durationValue],
      [3, 'enum', TARGET[x.targetType]], [4, 'u32', x.targetValue], [5, 'u32', x.customTargetValueLow], [6, 'u32', x.customTargetValueHigh], [7, 'enum', INTENSITY[x.intensity]]]);
  }
  return file.close();
}

// ---------- FIT schreiben ----------
// Selbst geschrieben: Der Encoder von Garmin reserviert 500 MB Speicher, das verbietet Cloudflare. Die Tests vergleichen mit ihm.
const DURATION = { time: 0, distance: 1, open: 5, repeatUntilStepsCmplt: 6 };
const TARGET = { speed: 0, heartRate: 1, open: 2 };
const INTENSITY = { active: 0, rest: 1, warmup: 2, cooldown: 3, recovery: 4 };
const TYPES = { enum: [0x00, 1], u16: [0x84, 2], u32: [0x86, 4], u32z: [0x8c, 4], text: [0x07, 0] };
const CRC = [0x0000, 0xcc01, 0xd801, 0x1400, 0xf001, 0x3c00, 0x2800, 0xe401, 0xa001, 0x6c00, 0x7800, 0xb401, 0x5000, 0x9c01, 0x8801, 0x4400];
function crc16(bytes) {
  let c = 0;
  for (const b of bytes) for (const n of [b & 15, b >> 4]) c = ((c >> 4) & 0x0fff) ^ CRC[c & 15] ^ CRC[n];
  return c;
}
const le = (v, n) => Array.from({ length: n }, (_, i) => Math.floor(v / 256 ** i) & 255);
class FitFile {
  data = [];
  /** fields = [[Feldnummer, Typ, Wert]]; fehlende Werte werden weggelassen. */
  message(global, fields) {
    const f = fields.filter(([, , v]) => v !== undefined).map(([num, type, v]) => {
      const bytes = type === 'text' ? [...new TextEncoder().encode(v), 0] : le(v, TYPES[type][1]);
      return { def: [num, bytes.length, TYPES[type][0]], bytes };
    });
    this.data.push(0x40, 0, 0, ...le(global, 2), f.length, ...f.flatMap((x) => x.def), 0x00, ...f.flatMap((x) => x.bytes));
  }
  close() {
    const head = [14, 0x20, ...le(21225, 2), ...le(this.data.length, 4), 0x2e, 0x46, 0x49, 0x54]; // „.FIT“
    const all = [...head, ...le(crc16(head), 2), ...this.data];
    return Uint8Array.from([...all, ...le(crc16(all), 2)]);
  }
}

function stepMinutes(s) {
  if (s.time !== undefined) return s.time / 60;
  if (s.open) return OPEN_MINUTES[s.intensity] ?? 0;
  if (s.pace) return (s.km * (paceSeconds(s.pace[0]) + paceSeconds(s.pace[1]))) / 120;
  // Schneller Teil ohne Ziel = Test, alles andere locker
  return s.km * (s.intensity === 'active' && !s.hr ? TEST_MIN_PER_KM : EASY_MIN_PER_KM);
}

/** Summen: seconds = Zeit-Schritte, km = Strecken-Schritte, open = hat Schritte mit Runden-Taste, estMinutes = geschätzte Gesamtdauer. */
export function structureTotals(structure) {
  checkStructure(structure);
  const t = { seconds: 0, km: 0, open: false, estMinutes: 0 };
  const add = (s, times) => {
    t.seconds += (s.time ?? 0) * times;
    t.km += (s.km ?? 0) * times;
    if (s.open) t.open = true;
    t.estMinutes += stepMinutes(s) * times;
  };
  for (const s of structure) {
    if (isRepeat(s)) s.steps.forEach((x) => add(x, s.repeat));
    else add(s, 1);
  }
  t.km = Math.round(t.km * 1000) / 1000;
  t.estMinutes = Math.round(t.estMinutes);
  return t;
}

/** Name auf der Uhr, z. B. ('2027-01-07', 'Locker (frei)') → „Do 7.1. Locker“. */
export function watchName(date, workoutName) {
  const [y, m, d] = date.split('-').map(Number);
  const day = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const short = workoutName
    .replace(/^(Mo|Di|Mi|Do|Fr|Sa|So) /, '')
    .replace(/ \([^)]*\)/g, '')
    .replace(/(\d+x[\d:]+) min\b/, '$1')
    .replace(/(\d) min\b/, '$1min')
    .replace('Puls-Pace-Check', 'Puls-Check');
  return `${day} ${d}.${m}. ${short}`.slice(0, MAX_WATCH_NAME).trim();
}
