"""테스트판(아티팩트)용: js 를 index.html 차례대로 js/all.js 하나로 묶고, css 와 함께 <나갈 폴더>에 둠. 테스트판에는 이 셋(js/all.js · css/game.css · index.html)과 바뀐 그림 · 소리만 올리면 됨
사용: python3 scripts/elevator/testpack.py <나갈 폴더>     index.html 도 테스트판용으로 만듦(놀이터 링크 · 파비콘 없음, lite)"""
import hashlib, os, re, sys
R = "assets/elevator/"; out = sys.argv[1]; html = open(R + "index.html", encoding="utf-8").read()
js = "\n;\n".join(f"/* {p} */\n" + open(R + p, encoding="utf-8").read() for p in re.findall(r'<script src="(js/[^?"]+)', html)) + "\n;"
v = hashlib.sha256(js.encode()).hexdigest()[:8]; css = open(R + "css/game.css", encoding="utf-8").read()
html = re.sub(r'(<script src="js/[^>]+></script>\n?)+', f'<script>window.EV = {{ lite: true }};</script>\n<script src="js/all.js?v={v}"></script>\n', html)
html = re.sub(r'<link rel="icon"[^>]*>\n', "", html); html = re.sub(r'<a href="\.\./\.\./[^>]*>.*?</a>', "", html)
html = re.sub(r"<title>.*?</title>\n", '<title>심야 승강기 테스트판</title>\n<meta name="claude:search" content="도트 공포 게임. 승강기 문이 열리면 복도에서 다가오는 것이 사람인지 보고, 사람이 아니면 CLOSE 버튼으로 문을 닫으며 1층까지 내려간다.">\n', html)
for p, t in (("js/all.js", js), ("css/game.css", css), ("index.html", html)):
    os.makedirs(os.path.dirname(f"{out}/{p}") or out, exist_ok=True); open(f"{out}/{p}", "w", encoding="utf-8").write(t)
print(v)
