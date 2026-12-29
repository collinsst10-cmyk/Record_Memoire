"""CREW MARBLE — 사용자가 만든 테이블 배경을 게임용으로 굽기
쓰는 법: python3 scripts/marble/tableart.py table-walnut-v1.png (요트 갑판: table-deck-v1.png)
결과: board/table-*.webp (2560x1440). 원본은 프로젝트 파일 crew-marble/assets/originals. 쓰는 그림은 css/table.css 의 --table 한 줄
"""
import os, sys
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/board')
for src in sys.argv[1:]:
    name = os.path.basename(src).split('-')[1]
    Image.open(src).convert('RGB').resize((2560, 1440), Image.LANCZOS).save(f'{OUT}/table-{name}.webp', quality=72, method=6)
