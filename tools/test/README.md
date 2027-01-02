# 시험 도구

앱 안 웹 화면을 크롬에서 앱과 같은 주소(`https://appassets.androidplatform.net/assets/`)로 돌려 보는 시험이다.
사람 책이나 기록은 쓰지 않는다. 시험용 책은 `fx.py`가 만든다.

## 바로 돌리기

```
bash tools/test/setup.sh
bash tools/test/all.sh
```

- 작업 자리는 `/tmp/trial-test`이고 `TRIAL_WORK`로 바꿀 수 있다. 저장소에는 아무것도 남지 않는다.
- APK로 돌릴 때는 푼 자리를 준다: `bash tools/test/all.sh <푼 자리>/assets`
- 묶음 하나만: `node tools/test/run.js 10`. 화면 그림은 작업 자리의 `shots/`에 남는다.
- 코드를 고치면 `setup.sh`를 다시 돌려야 시험에 반영된다.

필요한 것: node와 Playwright(크롬 포함), python3와 `reportlab`, `numpy`, `Pillow`, curl, unzip.
지금까지는 Claude Code 클라우드에 미리 깔린 node 22, Playwright 1.63, `/opt/pw-browsers`의 크롬을 썼다. 따로 받지 않았다.
다른 곳에서는 `npm i playwright && npx playwright install chromium`으로 받는다(이 방법은 여기서 안 해 봄).

## 묶음

| 묶음 | 보는 것 |
|---|---|
| 1, 2 | 글꼴, 글꼴 없는 한글 PDF |
| 3 | 색 돌리기, 새벽 4시, 고정, 백업과 되살리기 |
| 6a, 6b | 3.2.1에서 올리기, 옛 백업, 위치와 책장 순서 |
| 7 | 옛 PDF 표지 다시 만들기 |
| 8 | 보기 설정 창, 글자를 키웠을 때 |
| 9a, 9b | 3.2.2에서 올리기, 설정 단계, 모든 화면의 글자 대비 (너비 360, 412) |
| 10 | 3.2.3에서 올리기, 읽는 동안 전체화면 신호, 뒤로가기 한 단계씩 |

따로 돌리는 것: `sim.js`(색 뽑기 110만 날), `edge.js`와 `edge.py`(홈 그림 흰 줄, `node edge.js <assets>` 뒤 `python3 edge.py`),
`fs.js`(3.2.3에서 전체화면이 안 되던 원인 재현).

## APK 굽기

- 안드로이드 SDK: `https://dl.google.com/android/repository/repository2-3.xml`에 적힌 `commandlinetools-linux-…_latest.zip`을 작업 자리의 `sdk/`에 푼다.
  `sdk/cmdline-tools/bin/sdkmanager --sdk_root=<sdk> "platforms;android-34" "build-tools;34.0.0"`
- `apksigner`와 `aapt`는 `sdk/build-tools/34.0.0/`에 있다. 서명 확인: `apksigner verify --print-certs viewer.apk`
- 서명은 `keytool`로 그때 만든 임시 키를 쓰고, `build.gradle`이 읽는 환경 변수 넷에 넣는다. 저장소에 올리지 않는다.
  서명이 달라 폰에 깔린 앱 위에는 설치되지 않는다.
- 저장소 복사본에서 `gradle assembleRelease`를 돌린다. Gradle 8.14.9로 구웠다(CI는 8.7).
- Maven 중앙 저장소가 429로 막으면 복사본의 `settings.gradle`에서만 `mavenCentral()`을
  `maven { url "https://maven-central.storage-download.googleapis.com/maven2" }`로 바꾼다.

## 가상 폰

1. `sdkmanager`로 `"emulator" "platform-tools" "system-images;android-34;default;x86_64"`를 받는다(풀면 3GB쯤).
2. `bash tools/test/emu.sh`를 뒤에서 켠다. 가속 장치가 없으면 아주 느리다.
3. `gradle assembleDebug`로 구운 APK를 깐다. debug라야 웹뷰 안을 볼 수 있다.
4. `node tools/test/emu.js "<JS 식>"`으로 앱 안에서 식을 돌린다.

어디까지 됐는지는 `docs/넘김_3.2.4.md`에 있다.
