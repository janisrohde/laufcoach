// Einführung (4 Schritte) – Texte wie bisher
import { api } from '../api.js';
import { app } from '../core/state.js';
import { hideNav, logo } from '../core/ui.js';
import { enablePush } from '../core/push.js';
import { route } from '../core/router.js';

const ONB = [
  ['So funktioniert deine Woche', `<p>Jeden Tag steht hier genau, was dran ist. Du hakst ab, fertig.</p>
    <ul class="weeklist"><li><b>Mo</b> Ruhetag + Lockern</li><li><b>Di</b> Tempo-Lauf</li><li><b>Mi</b> Kraft A (Beine & Fuß)</li><li><b>Do</b> Lockerer Lauf</li><li><b>Fr</b> Kraft B (Hüfte, Rumpf, Oberkörper)</li><li><b>Sa</b> Ruhetag + Dehnen</li><li><b>So</b> Langer Lauf</li></ul>
    <p>Nach jedem Lauf trägst du kurz ein, wie es war. Dann passt der Coach den Plan an.</p>`],
  ['Deine Zonen in einem Satz', `<p><b>Locker heißt: Puls 145–162. Du kannst noch ganze Sätze reden.</b> Die Uhr piept über 164. Dann langsamer laufen oder gehen.</p>
    <p class="muted">Schnelle Stücke am Dienstag sagt dir die Uhr. Bergauf zählt nur der Puls, Gehen ist richtig.</p>`],
  ['So startest du ein Training auf der Uhr', `<ol class="steps"><li>START drücken und „Laufen“ wählen</li><li><b>UP</b> (links in der Mitte) lange halten</li><li>Training, dann Trainings</li><li>Heutiges Training wählen, dann <b>Training ausführen</b></li></ol>
    <p class="muted">Welches Training es heute ist, steht immer oben in der App.</p>`],
  ['Nachrichten einschalten', `<p>Jeden Morgen kommt: „Heute ist dran: …“, auch auf deiner Uhr.</p>
    <ol class="steps"><li>Diese App muss vom <b>Home-Bildschirm</b> geöffnet sein (Safari → Teilen → Zum Home-Bildschirm).</li><li>Unten auf <b>Nachrichten einschalten</b> tippen.</li><li>Damit sie auch auf der Uhr kommen: In Garmin Connect die Benachrichtigungen vom Handy einschalten.</li></ol>`],
];
export function renderOnboarding(i = 0) {
  hideNav();
  const [title, body] = ONB[i];
  const last = i === ONB.length - 1;
  app.innerHTML = `<main class="onb" id="main">${logo()}<div class="dots" aria-label="Schritt ${i + 1} von ${ONB.length}">${ONB.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div><h1>${title}</h1><div class="onb-body">${body}</div>
    <div class="onb-btns">${last ? '<button class="btn primary block" id="allow">Nachrichten einschalten</button><button class="btn block" id="next">Später</button>' : '<button class="btn primary block" id="next">Weiter</button>'}</div></main>`;
  const finish = async () => { await api('/settings', { method: 'POST', body: { onboarded: true } }).catch(() => {}); if (location.hash === '#heute') route(); else location.hash = '#heute'; };
  document.getElementById('next').onclick = () => (last ? finish() : renderOnboarding(i + 1));
  if (last) document.getElementById('allow').onclick = async () => { await enablePush(); finish(); };
}
