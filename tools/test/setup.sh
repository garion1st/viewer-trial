#!/bin/bash
# 시험 준비: 옛 판 APK를 릴리스에서 받아 풀고, 시험용 책을 만들고, 지금 코드를 APK와 같은 자리로 놓는다
set -e
H=$(cd "$(dirname "$0")" && pwd); R=$(cd "$H/../.." && pwd); export TRIAL_WORK=${TRIAL_WORK:-/tmp/trial-test}; W=$TRIAL_WORK
mkdir -p $W/shots $W/tmp $W/edge
for v in 3.2.1 3.2.2 3.2.3; do d=$W/apk${v//./}; [ -f $d/assets/index.html ] && continue
  curl -sSfL -o $W/$v.apk https://github.com/garion1st/viewer-trial/releases/download/v$v/viewer.apk; mkdir -p $d; unzip -qo $W/$v.apk -d $d; echo "받음 $v"; done
python3 -c 'import reportlab' 2>/dev/null || pip install -q reportlab
python3 "$H/fx.py"
rm -rf "$W/new"; mkdir -p $W/new/assets/assets; cp -r $R/app/src/main/assets/. $W/new/assets/
cd $R/design-assets; find . -name '*.b64' | while read f; do t=$W/new/assets/assets/${f%.b64}; mkdir -p $(dirname $t); base64 -d $f > $t; done
echo "준비 끝: $W"
