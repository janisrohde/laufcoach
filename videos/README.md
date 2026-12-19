# Übungsvideos der Laufcoach-App (Stand 19.12.2026)

Alle Übungen der App haben ein Video. `npm test` (tests/videos.test.js) meldet jede Übung ohne Video.

## Ein Video ändern oder neu bauen
1. Übung beschreiben: `blender2/exercises/set_*.py` (Posen, Kamera, Texte in einem Eintrag `EX['id']`; Werkzeug: `blender2/fig.py`, Drehbuch: `blender2/skript.py`)
2. Vorschau: `bash pv.sh id1,id2 [sekunden]` → `blender2/test/sheet.jpg`
3. Alle Bilder: `bash voll.sh id1,id2` (ca. 5 Bilder/s auf der RTX 3080)
4. Einmal pro Sitzung in `remotion/`: `node bilder-server.mjs` (laufen lassen) und `npx remotion bundle src/index.jsx --out-dir=out/bundle_neu --public-dir=<leerer Ordner>`
5. Beschriften: `bash rem.sh id1 id2` (ca. 20 s) → Kontaktbogen `remotion/check/<id>_sheet.jpg` ansehen
6. In die App: `python export2.py id1 id2` → `public/videos/` + `index.json`

Nur Text oder Pfeile geändert? Statt Schritt 3 reicht `run2.py -- id meta`.
Die ersten Videos (A1, A2, A3, A4, A6, A7, B2) stammen aus `blender2/run.py` + `mk.sh` + `export_app.py`.

## Logo
`blender -b -P blender2/logo.py -- <ordner>` (Figur) → `logo_bild.py` (Icons) → `logo_svg.py` (flaches Zeichen für `LOGO_MARK` in `src/core/ui.js` und `public/icons/logo.svg`).

---

# Alt: erster Test (Fußkreise)

# Erklärvideo-Pipeline (Blender -> Remotion -> FFmpeg)

Ergebnis: `final.mp4` (1080x1080, 30 fps, H.264, 9.6 s, ca. 0.9 MB).

## Voraussetzungen
`pip install bpy` (Blender 5.3 headless), Node 22, `ffmpeg`, Google Chrome.

## Alles bauen
    ./build.sh foot_circles 10      # 10 = Cycles-Samples; Ergebnis: out/foot_circles.mp4
Schritte: (1) `blender/render.py` -> 288 PNG (720x720, ca. 5 s/Frame auf 2 CPU-Kernen = ca. 25 min) + meta.json,
(2) `blender/export_config.py` -> `remotion/public/data.json`, (3) Remotion rendert transparente Overlays (ca. 30 s),
(4) FFmpeg skaliert auf 1080 und legt Overlays darüber.
Nur Teile neu rendern: `python3 render.py foot_circles --out DIR --frames 45-142`, danach `--meta-only` für alle Frames und meta.json ersetzen.

## Dateien
- `blender/figure.py`   Mannequin (graue Kapsel-Figur, Gelenke, rotes Fehler-Material `set_error`)
- `blender/rig.py`      Hilfen: liegende Grundpose, Arm-IK
- `blender/scene.py`    Studio (Boden, Matte, Licht, Kamera, Band)
- `blender/exercises/foot_circles.py`  Übung: Phasen-Tabelle (PHASES), Kameras (CAMS), pose(t), Texte (CAPTIONS)
- `keyframes_foot_circles.csv`  Übersicht der Phasen
- `remotion/src/Overlay.jsx`  Titel, RICHTIG/FALSCH-Badge, Untertitel, grüner Pfeil, rotes X, Wipes

## Neue Übung hinzufügen
Kopiere `blender/exercises/foot_circles.py` zu `exercises/<name>.py`, passe `PHASES`, `CAMS`, `CAPTIONS` und `pose(t)`
(Gelenkpunkte J[...] pro Zeit) an, dann `./build.sh <name>`. Für andere Körperlagen eine neue Basis-Pose in `rig.py` ergänzen.
Pfeil-/X-Anker in `render.py` (meta) bzw. `Overlay.jsx` bei Bedarf anpassen.
