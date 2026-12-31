// Hilfe: alle Regeln und Erklärungen (aufklappbar)
import { PLAN } from '../../shared/plan.js';
import { coachHoursText } from '../../shared/config.js';
import { app, esc } from '../core/state.js';
import { nav } from '../core/ui.js';
import { dot } from './shared-cards.js';
import { subHead } from './mehr.js';

export function renderHelp() {
  nav('mehr');
  const z = PLAN.zones.map((x) => `<tr><td><b>${x.z}</b> ${x.name}</td><td>${x.hr}</td><td>${x.pace}</td><td>${x.feel}</td></tr>`).join('');
  const lib = Object.keys(PLAN.workouts).map((k) => `<li><b>${esc(k)}:</b> ${esc(PLAN.workouts[k].steps.join(' · '))}</li>`).join('');
  const ex = (key) => PLAN.strength[key].exercises.map((e) => `<li><b>${esc(e.name)}</b>: ${esc(e.why)}</li>`).join('');
  const sections = [
    ['Deine Woche', `<ul><li>Mo: Ruhetag + 8–12 min Lockern + 9 min Dehnen</li><li>Di: Tempo-Lauf</li><li>Mi: Kraft A – Beine & Fuß</li><li>Do: Lockerer Lauf</li><li>Fr: Kraft B – Hüfte, Rumpf, Oberkörper</li><li>Sa: Ruhetag + 15 min Dehnen</li><li>So: Langer Lauf</li></ul><p>Level 1 = Woche 1–4, Level 2 = Woche 5–8, Level 3 = Woche 9–12. Jede 4. Woche ist leicht. Ab 8. Februar beginnt Teil 2 mit 12 neuen Wochen. Den kannst du dir unter Mehr → Plan ansehen.</p><p>${esc(PLAN.rules.weekDone)}</p>`],
    ['Die App in 4 Teilen', '<p><b>Heute:</b> was dran ist, oben rechts deine Serie (Flamme = Trainings in Folge geschafft).</p><p><b>Kalender:</b> R = Lauf, K = Kraft, – = Ruhe. Grün = gemacht. Der Balken zeigt, wo du bist und wo du sein solltest.</p><p><b>Training:</b> oben ein Balken pro Übung (grün fertig, blau jetzt, grau kommt noch). Jeden Satz einzeln abhaken, die Pause läuft von allein.</p><p><b>Coach:</b> Schreib ihm, wenn etwas zwickt oder du den Plan ändern willst.</p>'],
    ['Deine Zonen', `<div class="scroll-x"><table class="plan"><tr><th>Zone</th><th>Puls</th><th>Tempo</th><th>Gefühl</th></tr>${z}</table></div><p>${esc(PLAN.zonesNote)}</p>`],
    ['Training auf der Uhr starten', `<ol>${PLAN.runCards.tempo.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>`],
    ['Alle Lauf-Trainings', `<ul>${lib}</ul>`],
    ['Kraft A – Übungen', `<ul>${ex('A')}</ul><p>${esc(PLAN.strength.A.general)}</p>`],
    ['Kraft B – Übungen', `<ul>${ex('B')}</ul>`],
    ['Neue Übungen', `<p>${esc(PLAN.rotation.text)}</p><p>Neue Übungen haben das Schild „${esc(PLAN.rotation.newLabel)}“. Danach sagst du, ob du sie magst und ob sie zu leicht oder zu schwer war. Zweimal „Mag ich nicht“: Die alte Übung kommt zurück. Tut sie weh, tippe auf „Die Übung tut mir weh“.</p><ul>${PLAN.newExercises.map((e) => `<li><b>${esc(e.name)}</b>: ${esc(e.why)}</li>`).join('')}</ul>`],
    ['Dehnen', `<p>Montag und Samstag. Es ist freiwillig und zählt nicht für deine Serie.</p><ul>${PLAN.stretch.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul><p class="muted">${esc(PLAN.stretch.honest)}</p>`],
    ['Ampel: Grün, Gelb, Pause', `<p><b>Morgen-Check (30 s):</b> ${esc(PLAN.rules.morningCheck.join(' · '))}</p><p class="pt">${dot('ok')}${esc(PLAN.rules.ampel.gruen)}</p><p class="pt">${dot('warn')}${esc(PLAN.rules.ampel.gelb)}</p><p class="pt">${dot('sick')}${esc(PLAN.rules.ampel.rot)}</p><p class="pt">${dot('info')}${esc(PLAN.rules.ampel.kraft)}</p>`],
    ['Schmerz-Regel und wann Eltern/Arzt', '<p><b>0–3 von 10:</b> okay. <b>4:</b> leichter machen. <b>Ab 5:</b> aufhören, heute nicht laufen.</p><p><b>Sag es deinen Eltern</b>, wenn ein Punkt am Knochen beim Drücken richtig wehtut, du hinkst, nach Umknicken etwas dick wird oder eine Stelle seit über einer Woche nicht besser wird. Dann sollte ein Arzt oder Physio draufschauen.</p>'],
    ['Wenn etwas zwickt (Schwachstellen)', '<p>Trag nach dem Lauf ein, <b>wo</b> und auf <b>welcher Seite</b> es gezwickt hat und ob es schnell wieder weg war. War es schnell weg, bleibt dein Lauf-Plan gleich. Die App gibt dir dann in Kraft A und B bei der passenden Übung 1 Satz mehr (höchstens 2×) und höchstens 2 <b>Extra-Übungen</b> für genau diese Stelle. Die Einheit bleibt unter 60 min. Bleibt der Schmerz oder ist der Morgen-Check gelb oder Pause, wird auch das Laufen angepasst.</p>'],
    ['Langer Lauf – Regeln', `<p>${esc(PLAN.rules.long)}</p>`],
    ['Tauschen und Verschieben', `<ul>${PLAN.rules.swap.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`],
    ['Lockern (Functional Patterns)', `<p>${esc(PLAN.fp.intro)}</p><p>${esc(PLAN.fp.explain)}</p><p><b>So läuft es:</b> Montag 8–12 min Lockern (die App zeigt dir jede Stelle) · Mittwoch und Freitag 2 Stellen beim Aufwärmen · ab Woche 4 jeden Montag 1–2 neue Übungen.</p><p><b>Rollen:</b> ${esc(PLAN.fp.rollRules)}</p><p>${esc(PLAN.fp.unlockNote)}</p><p><a href="${PLAN.fp.courseUrl}" target="_blank" rel="noopener">Kurs öffnen (freiwillig)</a></p>`],
    ['Deine Ausstattung', `<ul>${PLAN.equipment.have.map((s) => `<li>${esc(s)}</li>`).join('')}</ul><p><b>Hantel-Regeln:</b></p><ul>${PLAN.equipment.rules.map((s) => `<li>${esc(s)}</li>`).join('')}</ul><p><b>Fehlt noch:</b> ${esc(PLAN.equipment.missing)}</p>`],
    ['Essen', `<p>${esc(PLAN.rules.food)}</p>`],
    ['Dein Coach', `<p>Schreib ihm im Tab <b>Coach</b>, wenn etwas zwickt, du müde bist, eine Frage hast oder den Plan ändern willst. Claude liest alles um ${coachHoursText()} und antwortet dir.</p><p>Nach jedem Lauf fragt dich die App kurz: <b>Wie war es?</b> und <b>Hat etwas wehgetan?</b> Hast du eine Stelle genannt, fragt er in den nächsten Tagen nach. Die Extra-Übungen werden mit der Zeit schwerer (Stufe 1–3) und fallen weg, wenn alles gut ist.</p>`],
  ];
  app.innerHTML = `<main class="page" id="main">${subHead('Hilfe')}<div class="acc">${sections.map(([t, b]) => `<details><summary>${esc(t)}</summary><div class="body">${b}</div></details>`).join('')}</div></main>`;
}
