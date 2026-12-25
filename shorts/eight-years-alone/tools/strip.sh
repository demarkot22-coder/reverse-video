# strip.sh <framesDir> <out.jpg> <cols> <width> f0 f1 step  -> contact strip of consecutive frames
D=$1 O=$2 C=$3 W=$4 A=$5 B=$6 S=$7; T=$(mktemp -d); i=0; for f in $(seq $A $S $B); do ln -s "$D/f$(printf %05d $f).jpg" "$T/$(printf %04d $i).jpg"; i=$((i+1)); done; ffmpeg -v error -y -i "$T/%04d.jpg" -vf "scale=$W:-1,tile=${C}x$(( (i+C-1)/C ))" -frames:v 1 -q:v 3 "$O"; rm -r "$T"
