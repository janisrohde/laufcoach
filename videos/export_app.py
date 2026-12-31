"""Fertige Videos in die App legen: public/videos/<Datei>.mp4 + .jpg + index.json (Kapitel aus den RICHTIG/FALSCH-Zeiten im Drehbuch)."""
import json, subprocess, sys, os
ROOT = 'C:/Users/Admin/Desktop/Lauftraining'
OUT = ROOT + '/public/videos'
# id -> (Schlüssel in der App, Dateiname, Kapiteltexte Aufbau/Richtig/Fehler/Nochmal)
VIDEOS = {
  'a7': ('A7', 'A7', ["Sitzen, Bein lang. Band um die Fußmitte, anderes Ende innen am Tischbein.",
                       "Spitze leicht runter, dann den Fuß nach innen ziehen. 3 Sekunden langsam zurück.",
                       "Nicht das ganze Bein eindrehen. Das Knie zeigt die ganze Zeit nach oben.",
                       "Nur der Fuß bewegt sich. Du spürst es innen am Unterschenkel."]),
  'a4': ('A4', 'A4', ["Rücken liegt, Füße flach. Fersen eine Hand breit vor dem Po.",
                       "Po anspannen, Becken hoch bis Knie, Hüfte und Schulter eine Linie sind. 2 Sek. halten.",
                       "Kein Hohlkreuz: Nicht mit dem Rücken hochdrücken, der Po macht die Arbeit.",
                       "Po drückt hoch, Rücken bleibt flach. Langsam ablegen."]),
  'a4e': ('A4:Brücke auf einem Bein', 'A4-einbeinig', ["Ein Fuß steht, das andere Bein gestreckt in der Luft. Beide Knie gleich hoch.",
                       "Mit dem Fuß am Boden das Becken hochdrücken bis zur geraden Linie. 2 Sek. halten, langsam ab.",
                       "Das Becken darf nicht zur Seite vom freien Bein kippen.",
                       "Beide Hüften bleiben gleich hoch, wie ein Brett. Alle Wdh., dann Bein wechseln."]),
  'a3': ('A3:Ausfallschritt (halb tief)', 'A3-halb', ["Großer Schritt nach vorn, ca. 2 Fußlängen. Füße hüftbreit wie auf Schienen, hinten auf dem Ballen.",
                       "Hinteres Knie langsam runter, nur halb so tief. Vorderes Bein drückt dich hoch.",
                       "Das vordere Knie darf nicht nach innen fallen.",
                       "Knie über dem Fuß, Oberkörper gerade. Alle Wdh., dann Bein wechseln."]),
  'a3v': ('A3:Ausfallschritt', 'A3', ["Großer Schritt nach vorn, ca. 2 Fußlängen. Füße hüftbreit wie auf Schienen, hinten auf dem Ballen.",
                       "Hinteres Knie langsam runter, so tief es sauber geht. Es berührt den Boden nicht.",
                       "Das vordere Knie darf nicht nach innen fallen.",
                       "Knie über dem Fuß, Oberkörper gerade. Alle Wdh., dann Bein wechseln."]),
  'a6': ('A6', 'A6', ["Rücken an die Wand, Fersen 2 Fußlängen (50 cm) weg, Handtuch unter die Fersen.",
                       "Spitzen so hoch es geht, Fersen bleiben unten. 2 Sek. halten, 2 Sek. runter, nur kurz antippen.",
                       "Füße zu nah an der Wand: dann spürst du fast nichts.",
                       "Füße weit weg, dann brennt es nach ca. 10× vorn am Schienbein."]),
  'b2': ('B2', 'B2', ["Po an die Wand, Füße eine Fußlänge davor, Knie leicht gebeugt wie beim Skifahren.",
                       "Hoch auf die Zehen, Knie bleiben krumm. 1 Sek. halten, in 3 Sek. runter.",
                       "Die Beine dürfen sich beim Hochgehen nicht strecken.",
                       "Knie die ganze Zeit gebeugt. Du spürst es tief unten in der Wade."]),
  'b2e': ('B2:einbeinig', 'B2-einbeinig', ["Po an die Wand, auf einem Bein, Knie leicht gebeugt wie beim Skifahren. Der andere Fuß hängt frei.",
                       "Hoch auf die Zehen, Knie bleibt krumm. 1 Sek. halten, in 3 Sek. runter.",
                       "Das Bein darf sich beim Hochgehen nicht strecken.",
                       "Knie die ganze Zeit gebeugt. Alle Wdh., dann Bein wechseln."]),
  'a1': ('A1', 'A1', ["Gerade hinstellen, Füße hüftbreit, Knie fast gerade.",
                       "Klein und schnell hüpfen, ca. 3 cm, nur aus den Füßen. Leise auf dem Vorfuß landen.",
                       "Nicht hoch springen und nicht tief in die Knie gehen.",
                       "Wie ein Flummi: klein, schnell, leise."]),
  'b1': ('B1', 'B1', ["Neben die Wand stellen, Fingerspitzen an die Wand, anderes Knie leicht hoch.",
                       "Kurzer Fuß: Zehen bleiben lang, große Zehe drückt leicht in den Boden. Still halten.",
                       "Die Hüfte vom Standbein darf nicht zur Seite rausschieben.",
                       "Hüfte über dem Fuß, Becken gerade wie ein Tablett."]),
  'a2': ('A2', 'A2', ["Ballen auf die Stufenkante, Fersen hängen frei, Ball zwischen den Fersen, Hand am Geländer.",
                       "In 1 Sek. hoch, 1 Sek. halten, in 3 Sek. runter bis auf Höhe der Stufe.",
                       "Die Füße dürfen nicht nach außen kippen, sonst fällt der Ball raus.",
                       "Gerade hoch und runter, der Ball bleibt drin. Du spürst es in der Wade."]),
  'a2e': ('A2:Wadenheben auf einem Bein', 'A2-einbeinig', ["Ballen eines Fußes auf die Kante, anderen Fuß hinten an der Wade einhaken, Hand am Geländer.",
                       "Hoch auf die Zehen, 1 Sek. halten, in 3 Sek. runter bis knapp unter die Stufe.",
                       "Der Fuß darf nicht auf die Außenkante rollen.",
                       "Gewicht unter der großen Zehe, Ferse zeigt gerade nach hinten. Dann Bein wechseln."]),
}


def chapters(id, texts):
    s = json.load(open(f'remotion/public/uebungen/{id}/script.json', encoding='utf-8'))
    badges = [e for e in s['elements'] if e['type'] == 'badge']
    r1 = next(e['from'] for e in badges if e['kind'] == 'RICHTIG')
    f1 = next(e['from'] for e in badges if e['kind'] == 'FALSCH')
    r2 = [e['from'] for e in badges if e['kind'] == 'RICHTIG'][-1]
    t = [0, max(0, r1 - 0.3), max(0, f1 - 0.5), max(0, r2 - 0.4)]
    return [{'t': round(t[i], 1), 'label': l, 'text': texts[i]} for i, l in enumerate(['Aufbau', 'Richtig', 'Fehler', 'Nochmal'])]


idx_path = OUT + '/index.json'
idx = json.load(open(idx_path, encoding='utf-8')) if os.path.exists(idx_path) else {}
for id in sys.argv[1:]:
    key, name, texts = VIDEOS[id]
    src = f'remotion/out/{id}.mp4'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', src, '-vf', 'scale=720:720', '-c:v', 'libx264', '-crf', '25', '-preset', 'slow',
                    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', f'{OUT}/{name}.mp4'], check=True)
    ch = chapters(id, texts)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', str(ch[1]['t'] + 1.5), '-i', src, '-frames:v', '1', '-vf', 'scale=720:720', '-q:v', '4', f'{OUT}/{name}.jpg'], check=True)
    idx[key] = {'src': f'videos/{name}.mp4', 'poster': f'videos/{name}.jpg', 'chapters': ch}
    print('ok', key, os.path.getsize(f'{OUT}/{name}.mp4') // 1024, 'kB')
json.dump(idx, open(idx_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# Gleiche Bewegung in späteren Wochen -> gleiches Video (Text in der App nennt die Zusätze wie Hantel oder 3 s halten)
ALIAS = {
    'A4:Brücke auf einem Bein (3 s halten)': 'A4:Brücke auf einem Bein',
    'A3:Ausfallschritt mit Hanteln': 'A3:Ausfallschritt',
    'A2:Wadenheben auf einem Bein mit Hantel': 'A2:Wadenheben auf einem Bein',
}
for k, src in ALIAS.items():
    if src in idx:
        idx[k] = idx[src]
json.dump(idx, open(idx_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
