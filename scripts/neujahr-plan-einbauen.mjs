// Baut remake/neu/{uebungen,dehnen,plan2}.json in src/data/plan.json ein (mehrfach ausführbar).
import { readFileSync, writeFileSync } from 'node:fs';
import { structureTotals } from '../shared/fit.js';
const J = (f) => JSON.parse(readFileSync(f, 'utf8'));
const plan = J('src/data/plan.json');
const { exercises, rotation } = J('remake/neu/uebungen.json');
const dehnen = J('remake/neu/dehnen.json');
const p2 = J('remake/neu/plan2.json');
const ohneVideo = ({ video, study, source, muscle, ...e }) => e;
plan.weeks = [...plan.weeks.filter((w) => w.n <= 12), ...p2.weeks];
plan.planEndExclusive = p2.planEndExclusive;
plan.block2 = { from: p2.firstWeek, start: p2.planStart, status: p2.status, goal: p2.goal, rules: p2.rules, startCheck: p2.startCheck.otherwise };
plan.paceZones = p2.paceZones;
for (const [k, w] of Object.entries(p2.workouts)) plan.workouts[k] = { ...w, ...(w.kind === 'long' ? {} : { minutes: structureTotals(w.structure).open ? 45 : Math.round(structureTotals(w.structure).estMinutes / 5) * 5 }) };
plan.newExercises = exercises.map(ohneVideo);
const { text, newLabel, gate, phases, rules } = rotation;
plan.rotation = { text, newLabel, gate, rules, phases: phases.filter((p) => p.A) };
plan.stretch = {
  from: '2027-01-01', rules: dehnen.rules, honest: dehnen.honest, warmupSec: dehnen.timing.warmupSec, setupSec: dehnen.timing.setupSec, changeSec: dehnen.timing.changeSec,
  sessions: Object.fromEntries(Object.values(dehnen.sessions).map((s) => [String(s.weekday), { title: s.title, warmup: s.warmup, note: s.note, items: s.items }])),
  exercises: dehnen.exercises.map(({ existingVideo, videoChapter, ...e }) => ({ ...ohneVideo(e), ...(existingVideo ? { videoKey: existingVideo } : {}) })),
};
writeFileSync('src/data/plan.json', `${JSON.stringify(plan, null, 2)}\n`);
console.log(Object.keys(exercises[0]), Object.entries(p2.workouts).map(([k]) => [k, plan.workouts[k].minutes]));
