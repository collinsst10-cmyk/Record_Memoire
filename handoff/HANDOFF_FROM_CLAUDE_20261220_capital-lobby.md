# PLAY 대기 화면(로비) 카드 테이블 — Claude · 2026-12-20

- 요청: 사용자 휴대폰 캡처 「여기 레이아웃 개선」 — 설명 글 줄이고 카드게임 느낌 · 아래 빈 공간 없애기.
- 브랜치 `claude/project-thread-brcorf` = 경기 화면 스레드의 `claude/capital-play-v61`(PR 195 위) + main(v6.0.4 음성) 병합 + 로비 작업. v6.1 병합 후 main 기준으로 옮김 · v6.1.1.
- 바꾼 곳: `views/capital.js` seatsHtml · matchState · lobby · render 머리(제목 | 음성 단추) · `again()`(끝난 판 close → invite), `capital.css` 맨 아래 블록. 승패 기록(record · winsHtml · .cap-seat__rec · .cap-vs · .cap-past)은 그대로 씀.
- 휴대폰 세로는 영역 하나를 꽉 채움(테이블이 남는 높이), 휴대폰 가로는 카드 그림 숨기고 두 칸. 미리보기 연습 모드 띠는 접기로.
- 확인: 로컬 ?preview 휴대폰 390×844 · 가로 844×390 · PC 1440×900, check.sh 통과. 로그인 후 확인은 준호 담당.
- 규칙 설명(규칙 카드 · 규칙 창)은 사용자 「규칙은 굳이 설명 안해도됨」으로 뺌.
- PR #198, 사용자 「배포」 승인 2026-12-20 02:04 KST. 푸시 알림은 다른 스레드.
