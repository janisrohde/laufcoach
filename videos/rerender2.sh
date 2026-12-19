#!/bin/bash
cd /c/Users/Admin/Desktop/Lauftraining/videos/blender2
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"; O=C:/Users/Admin/Desktop/Lauftraining/videos/blender2/out
for ex in b2 a1 b1 a2e a3v; do rm -rf out/$ex; "$B" -b -P run.py -- $ex $O/$ex 2>&1 | grep -E "Error|Trace|FERTIG" | tail -2; done
echo ALLES_FERTIG2
