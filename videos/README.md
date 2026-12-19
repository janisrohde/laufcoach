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
