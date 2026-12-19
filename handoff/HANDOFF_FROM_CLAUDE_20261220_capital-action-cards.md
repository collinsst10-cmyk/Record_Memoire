# CAPITAL 액션 카드 10종 새 그림 (v6.2.2)

- 작업 AI: Claude · 브랜치 claude/project-thread-tf86gt · 기준 origin/main 7fcce3a (v6.2)
- 사용자 그림 Memoire-Action10.png(10장 한 판)을 장마다 600×900 으로 잘라 `assets/img/capital/actions/card/{동물}.webp`(모서리 투명).
- `views/capital.js` actionFace: 그림 한 장이 앞면(손패 · 기록 · 확대 · 고르기 창 모두). 못 불러오면 그 카드만 예전 코드 앞면(onActionErr). 예전 동물 그림 `actions/{동물}.webp` 는 건물 표식 · 실패 대비로 그대로.
- 검증: check.sh · test-capital.js 30개 통과, `?preview#play--demo` 휴대폰 가로 캡처(프로젝트 파일 capital/v6.2.2/), 그림 막았을 때 예전 앞면.
- 주의: #207 병합 뒤 main 반영. 열린 #208(돈 카드)도 v6.2.2 라 그쪽이 다음 번호로 올려야 함. 서버(Apps Script) 재배포 필요 없음.
