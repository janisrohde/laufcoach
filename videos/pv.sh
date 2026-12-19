#!/bin/bash
# pv.sh id1,id2 [sekunden]  -> Vorschau rendern + Bogen
cd /c/Users/Admin/Desktop/Lauftraining/videos/blender2
for i in ${1//,/ }; do rm -rf test/$i; done
"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b -P run2.py -- $1 vorschau $2 2>&1 | grep -E "Error|File|line |WARN|ZEIT"
python ../sheet.py ${1//,/ }
