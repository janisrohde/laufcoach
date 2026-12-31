# Laufcoach-App – Hinweise für Claude

Wenn Janis schreibt **„ich bin wieder da“** (oder „weiter“, „weitermachen“):
1. `FORTSCHRITT.md` lesen und in 2–3 Zeilen sagen, wo wir stehen und was als Nächstes kommt. Oben steht der Abschnitt „Wiedereinstieg“.
2. Die Tabs öffnen: `powershell -ExecutionPolicy Bypass -File weiter.ps1` (öffnet MORGEN.html mit der Anleitung, claude.ai/code, die Trainer-Routine und die App).
3. Ist die Cloud-Umgebung noch nicht eingerichtet: `npm run coach-token` ausführen (Schlüssel in die Zwischenablage, nie anzeigen), dann Janis durch MORGEN.html Abschnitt 1 führen.
4. Danach Testlauf der Routine, dann Uhr, dann iPhone-Schritte nachfragen (siehe FORTSCHRITT.md „Wiedereinstieg“).

Auftrag: Obsidian `Projekte/Laufcoach-App Auftrag.md` · Stand: Obsidian `Projekte/Laufcoach-App.md`.
Begleit-Modus: alles selbst machen, Janis nur Logins und Handy. Schritte nummeriert, „Schreib mir ‚erledigt‘, wenn du fertig bist.“

## (Erledigt 18.11. abends, Routine-Prompt ersetzt) Auftrag (18.11.2026): „verbessere die Laufcoach-App“
Wenn Janis das schreibt: **`AUFTRAG-18-11.md` komplett ausführen, ohne Nachfrage** (tiefe Fehlersuche, alle Chats zurückholen, Übungen genau erklären, max. 60 min, Coach schlauer, Agenten-Team). Der Auftrag vom 17.11. unten ist erledigt.

## (Erledigt) Auftrag (17.11.2026): „verbessere die Laufcoach-App“
Wenn Janis das schreibt, ohne Nachfrage komplett umsetzen:
1. Prüfen, ob das Training von Di 17.11. wieder drin ist (sonst `TRAINING-HEUTE.cmd` bzw. `scripts/heute-training.sql` ausführen).
2. Regeln in `shared/coach.js` lockerer: anpassen statt absagen. Absagen (pause) nur bei echtem Grund (krank, Schmerz ≥ 5, Hinken, Knochenpunkt) oder wenn Janis Pause will. Schlaf/HRV/Ruhepuls/kleines Zwicken → höchstens leichter machen. Tests anpassen, `npm test` grün, deployen, pushen.
3. Prompt der Trainer-Routine (claude.ai/code/routines/trig_01J4pL9GAaocm5yPvZoNAnLE) durch `COACH-PROMPT-NEU.txt` ersetzen (Claude darf sie nicht selbst ändern → Janis Schritt für Schritt anleiten: Seite öffnen, Text einfügen, speichern).
4. Coach-Chat soll Janis' Nachrichten von heute (athlete_notes 2026-11-17) nochmal lesen und antworten: Routine einmal „Jetzt ausführen“.
5. Functional-Patterns-Teil in der App überprüfen – Janis findet die FP-Übung dort schlecht/unklar: einfacher, klarer, passend zum Plan.
6. Kurz zeigen, was geändert wurde; Gehirn `Projekte/Laufcoach-App.md` aktualisieren.


## ⭐ NEUER AUFTRAG (18.12.2026): Remake
Wenn Janis „Remake starten“ oder „weiter mit dem Remake“ schreibt: `AUFTRAG-REMAKE.md` lesen und komplett ausführen (Stand in `remake/FORTSCHRITT-REMAKE.md`). Skizzen in `remake/skizzen/`.

## Neujahr 2027 (31.12.2026): Claudes Teil erledigt und online
Offen sind nur Janis’ Schritte und danach Uhr, iPhone und eigenes Dehn-Video. Bei „weiter“: Liste „NUR JANIS“ am Ende von `remake/FORTSCHRITT-NEUJAHR.md` durchgehen. Auftrag: `AUFTRAG-NEUJAHR-2027.md`. Stand in `remake/FORTSCHRITT-NEUJAHR.md`. Ältere Aufträge oben sind erledigt.
