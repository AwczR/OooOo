#!/bin/bash
# record-states.sh [every] — three Chromes share the frames; fails if any of them does
cd "$(dirname "$0")" && export OUT=${OUT:-/var/tmp/ooo-reel}; rm -rf $OUT/reel-*; p=(); for i in 0 1 2; do nice node states.mjs $i/3 ${1:-1} & p+=($!); done; r=0; for x in "${p[@]}"; do wait $x || r=1; done; exit $r
