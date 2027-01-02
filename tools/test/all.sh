#!/bin/bash
# 전부 돌리기: bash all.sh [assets 폴더]. 없으면 setup.sh가 놓은 지금 코드
H=$(cd "$(dirname "$0")" && pwd); export TRIAL_WORK=${TRIAL_WORK:-/tmp/trial-test}; W=$TRIAL_WORK; A=${1:-$W/new/assets}; K="1 2 3 6a 6b 7 8 9a 9b 10"
for k in $K; do timeout 260 node "$H/run.js" $k $A > $W/tmp/out.$k 2>&1 & done; wait
ok=0; ng=0; i=0; for k in $K; do i=$((i+1)); o=$(grep -c '^OK' $W/tmp/out.$k); f=$(grep -c '^FAIL' $W/tmp/out.$k); grep -q "^\[$k\] 성공" $W/tmp/out.$k && s=OK || { s=중단; f=$((f+1)); }; [ $f = 0 ] || s=FAIL; echo "[$i/10] 묶음 $k $s (성공 $o, 실패 $f)"; ok=$((ok+o)); ng=$((ng+f)); grep -E '^FAIL|^중단' $W/tmp/out.$k; done
echo "합계: 성공 $ok / 실패 $ng"; [ $ng = 0 ]
