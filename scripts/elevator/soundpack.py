"""테스트판의 파일 수(512개까지)를 줄이려고 짧은 소리를 두 덩어리로 묶음. 사용: python3 soundpack.py <테스트 폴더>
audio/pack0.mp3 첫 층에 쓰는 소리 · pack1.mp3 나머지, js/pack.js 에 자리표. 층마다 그때 받는 긴 소리(a_ e_ b_)와 배경 노래는 그대로 둠.
묶인 mp3 는 테스트 폴더에서 지움. 저장소의 소리는 그대로이고, js/pack.js 가 없으면 sound.js 는 하나씩 받음"""
import hashlib, json, os, re, sys

R = os.path.join(sys.argv[1], "audio"); src = open(os.path.join(sys.argv[1], "js/sound.js")).read()
first = re.compile(re.search(r"const FIRST = /(.*?)/;", src).group(1)); ver = re.search(r'const V = "(\?v=\d+)"', src).group(1)
off = re.compile(re.search(r"const OFF = /(.*?)/;", src).group(1)); own = re.compile(r"^([aeb]_|n_(arrive|home|intro|left|stop|m\d)$|pack\d$)"); at, out = {}, [b"", b""]
for f in sorted(os.listdir(R)):
    n = f[:-4]
    if not f.endswith(".mp3") or own.match(n): continue
    if off.match(n): os.remove(os.path.join(R, f)); continue          # 아직 안 쓰는 소리(sound.js 의 OFF)
    k = 0 if first.match(n) else 1; b = open(os.path.join(R, f), "rb").read(); at[n] = [k, len(out[k]), len(b)]; out[k] += b; os.remove(os.path.join(R, f))
for k, b in enumerate(out): open(os.path.join(R, f"pack{k}.mp3"), "wb").write(b)
tag = hashlib.sha256(out[0] + out[1]).hexdigest()[:8]
open(os.path.join(sys.argv[1], "js/pack.js"), "w").write("/* scripts/elevator/soundpack.py 가 만듦. 이름: [덩어리, 시작, 길이] */\nwindow.EV = window.EV || {};\nEV.pack = " + json.dumps({"v": tag, "at": at}, separators=(",", ":")) + ";\n")
print("묶음", len(at), [len(b) // 1024 for b in out], ver)
