#!/bin/bash
# record-case-guide.sh <light|dark> [every] — three Chromes share the frames; fails if any of them does
cd "$(dirname "$0")" && t=$1 e=${2:-1} o=${OUT:-/var/tmp/ooo-hero}; mkdir -p $o/$t; rm -f $o/$t/*.png $o/$t.done
p=(); for i in 0 1 2; do nice node case-guide.mjs $t $i/3 $e & p+=($!); done; r=0; for x in "${p[@]}"; do wait $x || r=1; done; echo $r > $o/$t.done; exit $r
