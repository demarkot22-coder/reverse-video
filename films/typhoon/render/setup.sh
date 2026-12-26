#!/bin/bash
# Compile the graphics bridge. Linux only (Debian/Ubuntu names below); Node 22 or newer.
set -euo pipefail; cd "$(dirname "$0")"
miss=(); command -v g++ >/dev/null || miss+=(g++); command -v ffmpeg >/dev/null || miss+=(ffmpeg); command -v python3 >/dev/null || miss+=(python3); [ -f /usr/include/EGL/egl.h ] || miss+=(libegl-dev); [ -f /usr/include/GLES3/gl32.h ] || miss+=(libgles-dev)
if [ ${#miss[@]} -gt 0 ]; then echo "Install these first:  sudo apt-get install -y ${miss[*]} libegl-mesa0 libgl1-mesa-dri"; exit 1; fi
inc="$(dirname "$(dirname "$(node -p 'process.execPath')")")/include/node"; [ -f "$inc/node_api.h" ] || { echo "Node's headers (node_api.h) aren't in $inc: use Node from nodejs.org or nvm."; exit 1; }
g++ -O2 -fPIC -shared -std=c++17 -I"$inc" ngl.cc -o ngl.node -lEGL -lGLESv2
EGL_PLATFORM=surfaceless node --input-type=commonjs -e "console.log('graphics:', require('./ngl.node').init())"
