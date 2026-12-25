#!/bin/bash
# stills.sh <outdir> "<t1 t2 ...seconds>" : parallel contact stills + sheet (12 per row)
out=$1; ts=($2); W=${W:-450}; rm -rf "$out"; mkdir -p "$out"
for k in 0 1 2 3; do l=""; for ((i=k;i<${#ts[@]};i+=4)); do l+="$(python3 -c "print(round(${ts[i]}*30))"),"; done
 [ -n "$l" ] && node "$(dirname "$0")/render.mjs" "$out" "${l%,}" http://127.0.0.1:8123 $W 1.4 & done; wait
ffmpeg -v error -y -pattern_type glob -i "$out/f*.jpg" -vf "scale=${T:-240}:-1,tile=${C:-8}x${L:-4}:padding=4" -frames:v 1 "$out/sheet.jpg"
