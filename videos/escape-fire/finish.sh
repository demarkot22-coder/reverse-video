set -e
OUT=$1
P=$(ffmpeg -hide_banner -i work/mix.wav -af loudnorm=print_format=json -f null - 2>&1 | grep input_i | grep -o '[-0-9.]*' | tail -1)
G=$(python3 -c "print(round(-14-($P),2))"); echo "mix $P LUFS, gain $G dB"
ffmpeg -v error -y -framerate 30 -start_number 0 -i frames/f%04d.jpg -i work/mix.wav -map 0:v -map 1:a -af "volume=${G}dB,alimiter=limit=0.84:level=false:attack=3:release=60" -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:v libx264 -preset veryfast -crf 22 -maxrate 7M -bufsize 14M -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest -metadata title="He Set Fire to the Grass at His Own Feet" "$OUT"
