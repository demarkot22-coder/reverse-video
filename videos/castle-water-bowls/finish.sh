# bash finish.sh out.mp4 : loudness to -14 LUFS (one linear gain + peak limiter), encode, QA
set -e
I=$(ffmpeg -hide_banner -i work/mix.wav -af ebur128 -f null - 2>&1 | grep 'I:' | tail -1 | grep -oE '\-[0-9.]+'); G=$(python3 -c "print(round(-14-($I),2))"); echo "mix $I LUFS, gain $G dB"
[ -f work/video.mp4 ] || ffmpeg -v error -y -framerate 30 -i frames/f%04d.jpg -c:v libx264 -preset veryfast -crf 21 -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 work/video.mp4 &
ffmpeg -v error -y -i work/mix.wav -af "volume=${G}dB,alimiter=limit=0.84:level=false:attack=2:release=60" -ar 48000 -c:a aac -b:a 192k work/audio.m4a & wait
ffmpeg -v error -y -i work/video.mp4 -i work/audio.m4a -c copy -movflags +faststart "$1"
