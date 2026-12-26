#!/usr/bin/env bash
# Rebuild the MP4 from the saved narration: bash build.sh [output.mp4] [render processes]
set -euo pipefail
cd "$(dirname "$0")"
OUT=${1:-escape-fire.mp4}; N=${2:-4}; PY=${PYTHON:-python3}; LAST=2087
$PY audio.py && $PY mix.py
pids=(); for ((i=0;i<N;i++)); do node render.mjs frames "0-$LAST" "$i" "$N" & pids+=($!); done
for p in "${pids[@]}"; do wait "$p"; done
[ "$(ls frames/*.jpg | wc -l)" -eq $((LAST+1)) ] || { echo "frames missing: run again, finished frames are kept"; exit 1; }
bash finish.sh "$OUT" && echo "wrote $OUT"
