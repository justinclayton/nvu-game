#!/bin/sh
# usage: runcal.sh <tag> <n> <oracleRuns> [overridesJson] [levels]
TAG=$1; N=$2; OR=$3; OV=$4; LEVELS=${5:-"first-game novice regular careful"}
W=/tmp/claude-0/s/779543128524/scratchpad/novice/wt
OUT=/tmp/claude-0/s/779543128524/scratchpad/novice/out/$TAG; mkdir -p $OUT
for n in 14 13 12 11 10 09 08 07 05; do
  cap=150; [ $n = 07 ] && cap=25
  for lv in $LEVELS; do
    (cd $W/$n/app && ORACLE_LIMIT=6000 node_modules/.bin/tsx --tsconfig tsconfig.json src/cli/lab/calib.ts model $lv 10000 $N $cap $OR "$OV" > $OUT/model-$n-$lv.jsonl 2>$OUT/model-$n-$lv.err)
  done
done
echo done > $OUT/DONE
