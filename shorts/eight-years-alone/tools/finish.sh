#!/usr/bin/env bash
# finish.sh <framesDir> <out.mp4> "<Title>"  -> H.264 + AAC, correct colour, then freeze / black / loudness checks.
# CRF 23 by default: at 1080x1920 this looks the same as CRF 17 side by side, at under half the size. LIGHT=1 also writes a ~28 MB copy.
set -euo pipefail
F=$1 O=$2 T=$3; cd "$(dirname "$0")/.."
ffmpeg -v error -y -framerate 30 -i "$F/f%05d.jpg" -i work/mix.wav -map 0:v -map 1:a \
  -vf "scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd,format=yuv420p" \
  -c:v libx264 -preset "${PRESET:-slow}" -crf "${CRF:-23}" -maxrate 18M -bufsize 36M -profile:v high -level 4.2 -bf 3 -g 60 -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:a aac -b:a 256k -ar 48000 -movflags +faststart -metadata title="$T" "$O"
ffprobe -v error -show_entries format=duration,size,bit_rate:stream=codec_name,width,height,r_frame_rate,nb_frames,pix_fmt,color_space,sample_rate,channels -of default=nw=1 "$O"
echo "--- freezes of 0.4 s or more, black frames:"; ffmpeg -hide_banner -nostats -i "$O" -vf "freezedetect=n=-60dB:d=0.4,blackdetect=d=0.03:pix_th=0.06" -af ebur128=peak=true -f null - 2>&1 | grep -E "freeze_|black_start|^ +I:|^ +Peak:" | tail -20 || true
if [ "${LIGHT:-0}" = 1 ]; then L="${O%.mp4}-light.mp4"; P=$(mktemp -d); for n in 1 2; do ffmpeg -v error -y -i "$O" -map 0:v -map 0:a -vf "hqdn3d=1.5:1.2:3:2.5" -c:v libx264 -preset medium -b:v 2900k -maxrate 6M -bufsize 9M -pass $n -passlogfile "$P/x" -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart $([ $n = 1 ] && echo "-f mp4 /dev/null" || echo "$L"); done; rm -r "$P"; ls -la "$L"; fi
echo FINISHED
