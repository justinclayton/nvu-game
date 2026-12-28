#!/bin/sh
# copy the current novice player + calib harness into every calibration worktree
SRC=/home/user/nvu-game/.claude/worktrees/agent-aa7dbd0049ebd01ad/app/src/sim/players/novice
W=/tmp/claude-0/s/779543128524/scratchpad/novice/wt
for n in 05 07 08 09 10 11 12 13 14 now; do rm -rf $W/$n/app/src/sim/players/novice; mkdir -p $W/$n/app/src/sim/players $W/$n/app/src/cli/lab; cp -r $SRC $W/$n/app/src/sim/players/novice; cp /tmp/claude-0/s/779543128524/scratchpad/novice/tools/calib.ts $W/$n/app/src/cli/lab/calib.ts; done
