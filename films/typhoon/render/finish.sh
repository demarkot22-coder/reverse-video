#!/bin/bash
# bash render/finish.sh voice.mp3 [out/typhoon.mp4]
# Join the chunks and add the narration: one gain to -14 LUFS and a peak limiter, nothing else done to the voice. Then check the file.
set -euo pipefail; V=$(realpath "${1:?give it the narration file: bash render/finish.sh voice.mp3}"); cd "$(dirname "$0")/.."; OUT=${2:-out/typhoon.mp4}
for f in $(ls out/chunks/c?????.mkv | sort); do echo "file '$PWD/$f'"; done > out/list.txt
CH='aresample=176400,alimiter=level=disabled:limit=0.861:attack=2:release=50:latency=1,aresample=48000,pan=stereo|c0=c0|c1=c0'
lufs() { ffmpeg -hide_banner -nostats -i "$V" -af "${1}ebur128" -f null - 2>&1 | grep -oE 'I: +-?[0-9.]+ LUFS' | tail -1 | grep -oE -- '-?[0-9.]+'; }
G=$(python3 -c "print(round(-14-($(lufs '')),2))"); for _ in 1 2 3 4; do L=$(lufs "volume=${G}dB,$CH,"); G=$(python3 -c "print(round($G+(-14-($L)),2))"); done; echo "voice gain: $G dB"
# the chunks hold RGB as BT.601; HD players expect BT.709, so convert (without this, colours shift by up to 15 levels)
ffmpeg -v error -y -f concat -safe 0 -i out/list.txt -i "$V" -filter_complex "[0:v]scale=in_color_matrix=bt601:in_range=tv:out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p[v];[1:a]pan=mono|c0=c0,volume=${G}dB,$CH[a]" -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 20 -maxrate 11M -bufsize 22M -profile:v high -g 60 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 192k -movflags +faststart "$OUT"
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames:format=duration,size -of default=nw=1 "$OUT" | paste -sd' '; ffmpeg -hide_banner -nostats -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | grep -E '^\s+(I|Peak):' | paste -sd' '
ffmpeg -hide_banner -nostats -i "$OUT" -vf "freezedetect=n=-58dB:d=0.35,blackdetect=d=0.05:pix_th=0.06" -an -f null - 2>&1 | grep -E "freeze_|black_" || echo "frozen or black stretches: none"
