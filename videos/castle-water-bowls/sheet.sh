# sheet.sh dir out cols
n=$(ls $1/*.jpg | wc -l); ffmpeg -v error -y -framerate 1 -pattern_type glob -i "$1/*.jpg" -vf "scale=${4:-270}:-1,tile=$3x$(( (n+$3-1)/$3 ))" -frames:v 1 -q:v 3 $2
