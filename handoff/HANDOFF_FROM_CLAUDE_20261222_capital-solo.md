# CAPITAL 혼자 하기 · 게임 완성도 (v6.10.0, Claude, 2026-12-22)

- 브랜치 `claude/project-thread-ca3byj`, 기준 f23c160. 사이트만 바뀜 — 규칙 엔진 · Code.gs · functions 는 그대로.
- `capital-bot.js` = 컴퓨터의 판단(가려진 화면 `CapitalCore.view` 만 봄), `capital-solo.js` = 진행 · 전적(이 기기 localStorage `jj.capital.solo*`), 주소 `#play--solo`. 둘의 승패 기록과 섞이지 않음.
- 새 카드 · 새 규칙을 넣으면 `capital-bot.js` 의 판단도 같이 고치고 `node scripts/test-capital-bot.js 40` 으로 확인(막히는 수 · 카드 장수 · 단계별 세기).
- 균형 시험(어려움끼리 300판씩): 선공 승률 오리지널 51% · LONG 58%, 무승부 없음 → 규칙은 바꾸지 않음.
- 중앙은행 그림은 가벼운 `central-bank.webp`(294KB)를 씀, 원본 PNG(3.6MB)는 남겨 둠.
- #248(ChatGPT)이 먼저 병합되면 `config.js` 버전 · `index.html` 의 `?v=` 만 맞추면 됨.
- 남은 확인: 실제 휴대폰에서 소리 · 손맛(준호).

- 장기전 단계 전환: 도시 그림(`board/city-{boom,heat}.webp`)은 전환 화면(`.cap-stagefx`)에만, 판 배경에는 깔지 않음. 띠 · 줄 없음(사용자). 전환 2.5초 동안은 카드 2장 고르기 창을 숨김.
- 단계별 판 효과: 새 `capital-aura.js`(작은 WebGL 캔버스, 어두운 바탕 + 가장자리 빛). 갈색 · 와인 가죽은 사용자 「촌스럽다」로 뺌.
- 판 7칸 제한을 색 종류 → 묶음 수로 고침(`capital-core.js` + 복사본) → **배포 때 Apps Script · Functions 도 바뀜**.
- 공항 = 청록 · 인프라 = 올리브로 다시 칠한 그림 `art/*-teal.webp` · `*-olive.webp`(원본 보존, `capital-cards.js` 의 `tint`).
- 임대료(`rentFace` · `.cap-rn`) · 와일드(`wildFace` · `allWildFace` · `.cap-ww`) 앞면 다시: 도시 색 면이 먼저, 그림은 옅게, 이름 크게. 임대료 = 네이비 틀 + RENT 띠, 와일드 = 금테 + WILD 띠, 만능 와일드 = 도시 목록. 돌리기 · 뒤집힌 글자는 없앰(사용자 요청).
