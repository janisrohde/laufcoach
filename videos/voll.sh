#!/bin/bash
# voll.sh id1,id2|alle -> alle Bilder rendern (ueberschreibt)
cd /c/Users/Admin/Desktop/Lauftraining/videos/blender2
"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b -P run2.py -- $1 voll 2>&1 | grep -E --line-buffered "Error|line |WARN|ZEIT"
