#!/bin/bash
# finish.sh <frames dir> <mix.wav> <out.mp4> : gain to about -14 LUFS, oversampled peak limiter, encode, QA
# (the default AAC coder overshoots by 5 dB on the bang at 0:43.9, hence -aac_coder fast)
set -e; F=$1; M=$2; O=$3; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
ffmpeg -v error -y -framerate 30 -i "$F/f%04d.jpg" -c:v libx264 -preset veryfast -crf 23 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -vf "scale=out_color_matrix=bt709:out_range=tv" "$T/v.mp4" &
G=3.5; for i in 1 2 3; do
 ffmpeg -v error -y -i "$M" -af "volume=${G}dB,aresample=192000,alimiter=limit=0.72:attack=3:release=80:level=0,aresample=48000" -c:a aac -aac_coder fast -b:a 256k "$T/a.m4a"
 I=$(ffmpeg -hide_banner -i "$T/a.m4a" -af ebur128 -f null - 2>&1 | grep -E "^ +I:" | tail -1 | awk '{print $2}'); G=$(python3 -c "print(round($G+(-14-($I)),2))"); done
wait; ffmpeg -v error -y -i "$T/v.mp4" -i "$T/a.m4a" -c copy -shortest -movflags +faststart "$O"
ffmpeg -hide_banner -i "$O" -vn -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|Peak|LRA):" &
ffmpeg -hide_banner -i "$O" -an -vf "scale=270:-1,freezedetect=n=0.0008:d=0.35,blackdetect=d=0.05" -f null - 2>&1 | grep -E "freeze|black_start|Duration" & wait
