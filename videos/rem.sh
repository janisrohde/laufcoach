#!/bin/bash
# rem.sh id … -> Beschriftung drauf (Remotion, 810 px) + Kontaktbogen check/<id>_sheet.jpg. Braucht: node bilder-server.mjs und out/bundle (npx remotion bundle)
cd /c/Users/Admin/Desktop/Lauftraining/videos/remotion; mkdir -p out check
for id in "$@"; do
  npx remotion render out/bundle_neu Uebung out/$id.mp4 --props="{\"id\":\"$id\"}" --scale=0.75 --concurrency=6 --codec=h264 --crf=16 > out/$id.log 2>&1 || { echo "FEHLER $id"; tail -5 out/$id.log; rm -f out/$id.mp4; continue; }
  python ../bogen.py $id; echo "FERTIG $id"
done
