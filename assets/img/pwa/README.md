# 홈 화면 앱 아이콘 (PWA, 사용자 제공)

| 파일 | 크기 | 쓰는 곳 |
| --- | --- | --- |
| `icon-192.png` · `icon-512.png` | 192 · 512 정사각 | `assets/manifest.webmanifest` (안드로이드 · 크롬 설치 아이콘, 512 는 maskable 도 겸함) |
| `apple-touch-icon.png` | 180 정사각 | `index.html` 의 `apple-touch-icon` (아이폰 「홈 화면에 추가」) |
| `../brand/app-icon-jj-source.webp` | 1254 정사각 | 사용자가 준 원본(크림 배경 · 네이비 JJ, 2026-12-04) — 보관용 |

- 원본을 그대로 줄이기만 함(Windows WPF 로 PNG 저장). 그림을 고치거나 다시 그리지 말 것.
- JJ 가 가운데 80% 안에 있어 안드로이드의 동그란 · 둥근 네모 아이콘으로 잘려도 글자가 잘리지 않음.
- 아이콘을 바꾸면 index.html 의 `apple-touch-icon` · manifest 의 `?v=` 를 바꿀 것. 이미 설치한 폰은 앱을 지우고 다시 추가해야 바뀔 수 있음.
