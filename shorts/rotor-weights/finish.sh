#!/bin/bash
# frames + mix -> out/<name>.mp4 : one linear gain to about -14 LUFS plus a -1 dBFS limiter
set -e; N="$1"; I=$(ffmpeg -hide_banner -i work/mix.wav -af ebur128=framelog=quiet -f null - 2>&1 | awk '/I:/{print $2}' | tail -1)
G=$(python3 -c "print(round(-14-($I),2))"); echo "mix $I LUFS, gain $G dB"
ffmpeg -v error -y -framerate 30 -i work/frames/f%04d.jpg -i work/mix.wav -af "volume=${G}dB,alimiter=limit=0.89:level=false:attack=2:release=60" -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset fast -crf 23 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 192k -ar 48000 -movflags +faststart -metadata title="$N" out/rotor-weights.mp4
