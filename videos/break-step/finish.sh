#!/bin/bash
# finish.sh <frames dir> <mix.wav> <out.mp4> : linear gain to about -14 LUFS, peak limiter, encode, QA
set -e; F=$1; M=$2; O=$3
g(){ ffmpeg -hide_banner -i "$1" -af "$2ebur128" -f null - 2>&1 | grep -E "^ +I:" | tail -1 | awk '{print $2}'; }
I=$(g "$M" ""); G=$(python3 -c "print(round(-14-($I),2))"); C="volume=${G}dB,alimiter=limit=0.84:attack=2:release=60:level=0,"
I2=$(g "$M" "$C"); G=$(python3 -c "print(round($G+(-14-($I2)),2))"); C="volume=${G}dB,alimiter=limit=0.84:attack=2:release=60:level=0"
ffmpeg -v error -y -framerate 30 -i "$F/f%04d.jpg" -i "$M" -af "$C" -c:v libx264 -preset fast -crf 19 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -vf "scale=out_color_matrix=bt709:out_range=tv" -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$O"
ffmpeg -hide_banner -i "$O" -af ebur128=peak=true -vf "scale=270:-1,freezedetect=n=0.0008:d=0.35,blackdetect=d=0.05" -f null - 2>&1 | grep -E "^ +(I|Peak|LRA):|freeze|black_start|Duration" || true
