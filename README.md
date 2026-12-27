# 내 서재 뷰어 시험 앱

진짜 앱과 이름·applicationId가 다른 시험용 앱이다.
- 앱 이름: 내 서재 뷰어 시험
- applicationId: `com.example.viewertrial`
- 고정 주소: `https://appassets.androidplatform.net/assets/index.html` (WebViewAssetLoader. 바꾸면 책·기록이 안 보인다)

## 범위
책 몇 권 가져오기, 뒤로가기, 전체화면, 50MB급 책, 오프라인, 자동 백업 파일.
읽어주기는 뺐다. 단추를 숨겼고 본판에도 넣지 않는다.
기록 이전은 하지 않는다. 책은 폰에 있는 원본을 다시 넣는다.

## 오프라인
인터넷 권한이 없다. jszip·pdf.js는 앱 안에 넣었다(`assets/lib/`).
글꼴 파일은 인계 자료에 없어서(글꼴 css만 있고 실제 파일 없음) 시험 앱에서는 시스템 글꼴로 떨어진다. 본판에서 글꼴을 앱에 넣을지 정해야 한다.

## 뒤로가기 규약
전체화면 해제 → 시트 닫기 → 메뉴 닫기 → 책 닫기(서재로) → 앱 종료. 네이티브가 한 곳에서 처리한다.

## 자동 백업
책을 닫을 때, 앱이 뒤로 갈 때, 앱을 켤 때 바뀐 것이 있으면 JSON 파일을 쓴다.
처음 한 번만 SAF로 폴더를 고르면 그 폴더에 `viewer-backup-날짜-시각.json`으로 쌓이고 최근 7개만 남는다.
폴더가 앱 밖에 있어 앱을 지워도 파일은 남는다. 내용이 안 바뀌었으면 다시 쓰지 않는다.

## 빌드
GitHub Actions가 push마다 `gradle assembleDebug`를 돌리고 apk를 아티팩트 `viewer-trial-apk`로 올린다.

## 서명 키 (중요)
키와 비밀번호는 코드·채팅·저장소 파일에 적지 않는다.
판마다 같은 시험용 키를 쓰려면 저장소 Settings → Secrets and variables → Actions에 아래 네 개를 넣는다.
- `TRIAL_KEYSTORE_BASE64`: 키스토어 파일을 base64로 바꾼 값
- `TRIAL_KEYSTORE_PASSWORD`
- `TRIAL_KEY_ALIAS`
- `TRIAL_KEY_PASSWORD`

Secrets가 없으면 빌드 기계의 디버그 키로 서명된다. 그 키는 빌드마다 달라서, 새 apk를 옛 앱 위에 덮어 설치하지 못할 수 있다(지우고 다시 깔아야 하고, 그러면 시험 앱 안 책·기록이 사라진다).
키스토어 만들기와 Secrets 넣기는 주인님 손이 필요하다. 만든 키스토어 파일은 저장소 밖에 따로 보관한다.
