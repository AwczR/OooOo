#!/bin/bash
# encode-states.sh <light|dark> <ink> <background> — a fixed 9-shade palette so ffmpeg never holds the whole take in memory, 50 fps, 25 fps while snow, rain or fireworks fill the frame
cd "$(dirname "$0")" && d=${DEST:-../../docs/readme} t=$1 o=${OUT:-/var/tmp/ooo-reel} W=${W:-600}
python3 - $2 $3 $o/pal-$t.pam <<'P'
import sys
a, b = [[int(h[i:i + 2], 16) for i in (0, 2, 4)] for h in sys.argv[1:3]]; n = 9
px = [bytes(round(x + (y - x) * i / (n - 1)) for x, y in zip(a, b)) for i in range(n)]; px = [p + b'\xff' for p in px]; px += [px[-1]] * (255 - n) + [bytes(4)]
open(sys.argv[3], 'wb').write(b'P7\nWIDTH 16\nHEIGHT 16\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n' + b''.join(px))
P
read a b < <(python3 -c "
import json,re; m=dict(json.loads(re.search(r'\[\[.*\]\]',open('$o/marks').read()).group())); print(m['snow']+1, m['doze']+.5)")
ffmpeg -v error -y -framerate 50 -i $o/reel-$t/%04d.png -i $o/pal-$t.pam -filter_complex "[0]select='not(between(t,$a,$b))+not(mod(n,2))',scale=$W:-1:flags=lanczos,split[p][q];[p]drawbox=c=0x$3:t=fill:replace=1[bg];[bg][q]overlay=format=auto[y];[y][1]paletteuse=dither=none:diff_mode=rectangle" -fps_mode vfr -loop 0 $d/states-$t.gif && ls -la $d/states-$t.gif
ffmpeg -v error -y -i $o/reel-$t/$(printf %04d ${STILL:-1850}).png -filter_complex "[0]split[p][q];[p]drawbox=c=0x$3:t=fill:replace=1[bg];[bg][q]overlay=format=auto" -frames:v 1 $d/states-$t.png
