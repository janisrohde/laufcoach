#!/bin/bash
# Nach dem laufenden Batch: A3 komplett, A4e und A6 nur betroffene Bilder + Anker neu
cd /c/Users/Admin/Desktop/Lauftraining/videos/blender2
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"; O=C:/Users/Admin/Desktop/Lauftraining/videos/blender2/out
rm -rf out/a3; "$B" -b -P run.py -- a3 $O/a3 2>&1 | grep -E "Error|Trace|FERTIG" | tail -2
"$B" -b -P run.py -- a4e $O/a4e x 385-505 2>&1 | grep -E "Error|Trace|FERTIG" | tail -2
"$B" -b -P run.py -- a6 $O/a6 x 0-95 2>&1 | grep -E "Error|Trace|FERTIG" | tail -2
"$B" -b -P run.py -- a6 $O/a6 x 410-530 2>&1 | grep -E "Error|Trace|FERTIG" | tail -2
for ex in a4e a6; do mkdir -p out/${ex}_m; NUR_META=1 "$B" -b -P run.py -- $ex $O/${ex}_m 2>&1 | grep FERTIG; cp out/${ex}_m/meta.json out/$ex/meta.json; done
rm -rf out/a2; "$B" -b -P run.py -- a2 $O/a2 2>&1 | grep -E "Error|Trace|FERTIG" | tail -2
echo ALLES_FERTIG
