#!/bin/bash
# kette.sh <anzahl>: beschriftet jede Uebung, sobald ihre Bilder fertig sind (meta.json neuer als voll.sh, Video aelter)
cd /c/Users/Admin/Desktop/Lauftraining/videos; n=0
while [ $n -lt $1 ]; do
  neu=0
  for m in $(ls -tr remotion/public/uebungen/*/frames/meta.json); do
    id=$(echo $m | cut -d/ -f4)
    [ $m -nt voll.sh ] || continue
    [ remotion/out/$id.mp4 -nt $m ] && [ remotion/out/$id.mp4 -nt remotion/out/bundle/index.html ] && continue
    bash rem.sh $id; n=$((n+1)); neu=1
  done
  if [ $neu = 0 ]; then tasklist | grep -qi blender.exe || break; sleep 5; fi
done
echo ENDE $n
