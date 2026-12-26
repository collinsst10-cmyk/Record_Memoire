"""CREW MARBLE — 큰 알림 글자의 글꼴(Black Han Sans, SIL OFL)에서 게임 코드에 나오는 글자만 추려 fonts/black-han-sans.woff2 로.
새 알림 말을 넣으면 다시 실행(빠진 글자는 도현으로 보임): python3 scripts/marble/showfont.py BlackHanSans-Regular.ttf   (pip install fonttools brotli)
"""
import glob, os, sys
from fontTools import subset
M = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble')
text = {c for p in glob.glob(M + '/js/*.js') for c in open(p, encoding='utf8').read() if '가' <= c <= '힣'} | set('0123456789+-−×%.,!?만억천원월급환급 ')
o = subset.Options(); o.flavor = 'woff2'; f = subset.load_font(sys.argv[1], o); s = subset.Subsetter(o); s.populate(text=''.join(text)); s.subset(f); subset.save_font(f, M + '/fonts/black-han-sans.woff2', o)
print(len(text), os.path.getsize(M + '/fonts/black-han-sans.woff2'))
