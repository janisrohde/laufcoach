#!/bin/bash
# Nutzung: mk.sh <id> "<zeiten>"  -> Remotion-Render + Kontaktbogen
id=$1; shift
mkdir -p remotion/public/uebungen/$id/frames
rm -f remotion/public/uebungen/$id/frames/*.png
cp blender2/out/$id/*.png blender2/out/$id/meta.json remotion/public/uebungen/$id/frames/
cd remotion
npx remotion render src/index.jsx Uebung out/$id.mp4 --props="{\"id\":\"$id\"}" --codec=h264 --crf=20 > render_$id.log 2>&1 || { tail -20 render_$id.log; exit 1; }
args=""; n=0
for t in $1; do ffmpeg -loglevel error -y -ss $t -i out/$id.mp4 -frames:v 1 -vf scale=420:420 check/${id}_$t.png; args="$args -i check/${id}_$t.png"; n=$((n+1)); done
ffmpeg -loglevel error -y $args -filter_complex "$(for i in $(seq 0 $((n-1))); do printf "[$i]"; done)xstack=inputs=$n:layout=$(python -c "
n=$n;c=3;print('|'.join(f'{(i%c)*420}_{(i//c)*420}' for i in range(n)))")" check/${id}_sheet.jpg
echo OK $id
