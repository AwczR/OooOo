#!/bin/bash
# encode-case-guide.sh <light|dark> — frames to a looping GIF and a still PNG
cd "$(dirname "$0")" && d=${DEST:-../../docs/readme} t=$1 o=${OUT:-/var/tmp/ooo-hero}; 
ffmpeg -v error -y -framerate 50 -i $o/$t/%04d.png -filter_complex "scale=${W:-1200}:-1:flags=lanczos,split[x][y];[x]palettegen=max_colors=64:stats_mode=full:reserve_transparent=1[p];[y][p]paletteuse=dither=none:diff_mode=rectangle" -loop 0 $d/case-guide-$t.gif || exit 1
ffmpeg -v error -y -i $o/$t/$(printf %04d ${STILL:-216}).png -frames:v 1 $d/case-guide-$t.png; ls -la $d/case-guide-$t.*
