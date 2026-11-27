#!/usr/bin/env bash
# 배포용 단일 HTML 만들기
# index.html 의 본문 + assets/css/*.css + assets/js/*.js 를 한 파일(dist/record-jj.html)로 묶습니다.
# 소스 구조는 그대로 두고, 배포 직전에만 실행하면 됩니다.
#   사용법: bash scripts/build-artifact.sh
set -euo pipefail
cd "$(dirname "$0")/.."

OUT="dist/record-jj.html"
mkdir -p dist

CSS_FILES=(tokens base layout components pages decor)
# index.html 에 적힌 순서 그대로 스크립트를 가져옴
mapfile -t JS_FILES < <(grep -o 'src="assets/js/[^"]*"' index.html | sed 's/src="//; s/"$//')
# 아티팩트에서는 구글 로그인 스크립트를 불러올 수 없으므로 클라우드 설정은 빼고 미리보기 모드로 묶음
mapfile -t JS_FILES < <(printf '%s\n' "${JS_FILES[@]}" | grep -v "cloud-config.js")

{
  echo '<title>Record JJ</title>'
  echo '<meta name="theme-color" content="#FFF7D6">'
  echo '<link rel="preconnect" href="https://fonts.googleapis.com">'
  echo '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
  echo '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Gowun+Batang:wght@400;700&display=swap">'
  echo '<style>'
  echo ':root { color-scheme: light; }'
  for f in "${CSS_FILES[@]}"; do
    echo "/* ===== assets/css/$f.css ===== */"
    cat "assets/css/$f.css"
  done
  echo '</style>'
  # <body> 다음 줄부터 스크립트 주석 직전까지가 공통 레이아웃 마크업
  sed -n '/<body>/,/<!-- 스크립트 순서/p' index.html | sed '1d;$d'
  echo '<script>'
  for f in "${JS_FILES[@]}"; do
    echo "/* ===== $f ===== */"
    cat "$f"
    echo
  done
  echo '</script>'
} > "$OUT"

echo "built $OUT ($(wc -c < "$OUT") bytes, ${#JS_FILES[@]} scripts)"
