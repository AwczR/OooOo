#!/bin/bash
# Records every README picture again: tools/readme/all.sh. Needs Chrome, ffmpeg, python3 and the Inter font; takes a few minutes.
# OUT is where frames go (about 6,000 PNGs), DEST where the pictures go (docs/readme by default).
set -e; cd "$(dirname "$0")"; node logo.mjs
for t in light dark; do ./record-case-guide.sh $t; ./encode-case-guide.sh $t; done
./record-states.sh; ./encode-states.sh light 1f2328 ffffff; ./encode-states.sh dark f0f6fc 0d1117
