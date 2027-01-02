# 귤이의 책방

개인용 전자책 뷰어. 한국어 소설 txt/epub/pdf를 폰에서 읽는다. 사용자는 한 명뿐이다.

## 먼저 읽을 문서

맡아서 작업하려면 위에서부터 차례로 읽는다.

- `docs/작업규칙.md` — 여러 AI가 돌아가며 맡을 때 지킬 것. 승인, 확인, 끝낼 때 남길 것.
- `docs/현황.md` — 지금 맡은 사람, 남은 문제, 다음 할 일, 폰 확인 결과.
- `docs/결정기록.md` — 사용자가 정한 것과 날짜.
- `docs/기획서.md` — 왜 이렇게 생겼는가. 캐릭터, 화면 의도, 비목표, 작업 방식.
- `docs/기술서.md` — 어떻게 만들었는가. 구조, 데이터, 빌드·배포, 스크린샷 찍는 법.
- `docs/그림목록.md` — 어떤 그림이 어디에 들어가는가.
- `docs/screenshots/` — 화면 모습 (`.png.b64` 텍스트, 디코드해서 본다).
- `CHANGELOG.md` — 버전별 변경 이력.

## 구조 한눈에

- 화면·로직: `app/src/main/assets/index.html` 한 파일.
- 네이티브: `app/src/main/java/com/example/viewertrial/MainActivity.kt` 하나.
- 그림: `design-assets/`의 `.webp.b64`를 빌드 때 디코드해 넣는다.
- 빌드: GitHub Actions가 푸시마다 빌드해 릴리스를 만든다. 올릴 때는 버전을 올린다
  (`app/build.gradle`, `update.json`, `CHANGELOG.md` 세 곳).
- 책과 기록은 폰 안에만 저장된다. 서버는 없다.
