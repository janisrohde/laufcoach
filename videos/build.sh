#!/usr/bin/env bash
# Usage: ./build.sh <exercise_module> [samples]   e.g. ./build.sh foot_circles 10
# Output: out/<exercise>.mp4   (work files in work/<exercise>/)
set -euo pipefail
EX=${1:?exercise module name}; SAMPLES=${2:-10}
ROOT="$(cd "$(dirname "$0")" && pwd)"; W="$ROOT/work/$EX"; mkdir -p "$W/frames" "$ROOT/out"
# 1) Blender: 720x720 PNG frames + meta.json (screen anchors).  ~5 s/frame on 2 CPU cores
[ -f "$W/frames/meta.json" ] || (cd "$ROOT/blender" && python3 render.py "$EX" --out "$W/frames" --samples "$SAMPLES")
# 2) overlay data for Remotion
(cd "$ROOT/blender" && python3 export_config.py "$EX" "$W/frames/meta.json" "$ROOT/remotion/public")
# 3) Remotion: transparent PNG sequence (1080x1080)
rm -rf "$W/overlay"
(cd "$ROOT/remotion" && [ -d node_modules ] || npm install)
(cd "$ROOT/remotion" && npx remotion render src/index.jsx Overlay "$W/overlay" --sequence --image-format=png \
   --browser-executable=/usr/bin/google-chrome --gl=swangle)
# 4) FFmpeg: upscale to 1080, overlay, H.264 (<1.5 MB target)
OV=$(ls "$W/overlay" | head -1); PAT=$(echo "$OV" | sed -E 's/[0-9]+\.png/%0'"$(echo "$OV" | sed -E 's/.*-([0-9]+)\.png/\1/' | awk '{print length($0)}')"'d.png/')
ffmpeg -y -v error -framerate 30 -i "$W/frames/f_%04d.png" -framerate 30 -i "$W/overlay/$PAT" \
  -filter_complex "[0]scale=1080:1080:flags=lanczos[b];[b][1]overlay=0:0:format=auto,format=yuv420p" \
  -c:v libx264 -preset slow -crf "${CRF:-25}" -maxrate 2200k -bufsize 4400k -r 30 -movflags +faststart "$ROOT/out/$EX.tmp.mp4"
mv "$ROOT/out/$EX.tmp.mp4" "$ROOT/out/$EX.mp4"
ls -la "$ROOT/out/$EX.mp4"
