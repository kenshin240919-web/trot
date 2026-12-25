# 트롯응원석 (trot.guidejung.com)

미스터트롯4 투표를 찾는 시청자를 공식 투표 화면으로 보내는 비공식 안내 사이트. (2026-12-25 공개)

## 구조
- `build.mjs`: 맨 위 `SITE` 설정 + 모든 페이지 문구. `node build.mjs` → `dist/` (`test.mjs` 검사를 먼저 돌림)
- `singers.mjs`: 참가자 87팀. `static/core.js`: 초성 검색·카운트다운 계산. `static/app.js`: 화면 동작
- `node check.mjs`: 빌드 결과 검사(끊긴 링크, 제목 중복, 필수 버튼)
- 미리보기: `.claude/launch.json`의 `trot` (8796)

- 배포: `main`에 push하면 `.github/workflows/pages.yml`이 빌드·검사 뒤 GitHub Pages로 올림 (저장소 kenshin240919-web/trot, 공개). 도메인은 Cloudflare DNS `trot` CNAME → kenshin240919-web.github.io

## 자주 바꾸는 것 (`build.mjs`의 `SITE`, 바꾼 뒤 `node build.mjs && node check.mjs`)
- **카카오톡 채널**: '트롯응원석' `https://pf.kakao.com/_UwxdkX` (12/25 개설, 관리자센터 business.kakao.com, 프로필 그림 `channel/profile.png`). 바꿀 때는 `kakao: 'https://pf.kakao.com/_채널코드'` (끝에 `/friend`를 붙이지 않음). 비어 있으면 채널 버튼은 '준비 중 + 달력 알림' 창을 띄움. 사주 채널(`_rrxoFX`)은 쓰지 않음
- **투표가 열리면**: `vote: 'open'`, `voteUrl: '공식 투표 주소'`. 끝나면 `vote: 'closed'`
- `checked`: 공식 정보를 다시 확인한 날
- **재방송 시간표** (`/rerun/`): `schedule.mjs`가 TV CHOSUN 공식 편성표(TV조선·2·3, 8일치)를 읽어 `schedule.json`에 저장. 매일 아침 6시 20분 GitHub Actions가 다시 읽어 올리므로 손댈 것 없음(못 읽으면 저장된 파일로 만들고 Actions에 경고). 바로 고치려면 `node schedule.mjs` 뒤 push
- 방송 뒤: 공식 '방송클립'을 보고 `singers.mjs`의 `stages`에 `[회차, 노래, 클립 번호]` 추가, 새 회차는 `build.mjs`의 `EPISODES`에 클립 주소의 회차 번호 추가

## 지킬 것 (사용자 지시)
- 꼭 있어야 하는 버튼: 상단 '채널 추가'·'투표하기', 첫 화면 큰 버튼 두 개, 가로로 긴 투표 버튼, 노란 카톡 띠
- 발표 전인 투표 일정·번호·횟수는 지난 시즌 기준이라고 적음. 방송 사진·로고·닉네임 문구는 옮기지 않음
- 어린이 참가자는 학교·유치원 이름과 학년을 쓰지 않음
- 디자인: 플래카드(초록=현역, 다홍=비현역). Black Han Sans는 플래카드와 숫자에만, 제목·버튼은 Noto Sans KR 900
