#!/bin/bash
# Render every frame at 1080x1920 with motion blur, one worker per core (allow 2 GB of memory each), into out/chunks.
# Stop and restart it whenever you like: finished chunks are kept. One part only:  FROM=600 TO=720 bash render/film.sh
# After changing the film, delete the chunks it touches (cNNNNN.mkv is named by its first frame), or all of out/chunks.
set -euo pipefail; cd "$(dirname "$0")/.."; export EGL_PLATFORM=surfaceless LP_NUM_THREADS=1; N=${WORKERS:-$(nproc)}; mkdir -p out/chunks; rm -f out/chunks/*.lock out/chunks/*.part.mkv
node render/render.mjs build; pids=(); for ((i = 0; i < N; i++)); do node --expose-gc render/render.mjs render --nobuild --chunk 30 --from "${FROM:-0}" --to "${TO:-2004}" --out out/chunks --worker "$i/$N" & pids+=($!); done; ok=0; for p in "${pids[@]}"; do wait "$p" || ok=1; done
[ $ok -eq 0 ] && ! ls out/chunks/*.lock >/dev/null 2>&1 && echo "rendered: $(ls out/chunks/c?????.mkv | wc -l) chunks" || { echo "a worker stopped early: run this again, it carries on where it left off"; exit 1; }
