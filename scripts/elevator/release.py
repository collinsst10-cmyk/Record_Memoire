"""사이트에 올리기 직전에 한 번: 짧은 소리 약 200개를 두 덩어리(audio/pack0 · pack1.mp3, js/pack.js)로 묶음. 원본 소리는 그대로 둠.
사용: python3 scripts/elevator/release.py [--check]   (--check 는 묶음이 지금 소리와 같은지만 봄. 묶음이 없으면 통과 — sound.js 가 하나씩 받음)"""
import os, shutil, subprocess, sys, tempfile
R = "assets/elevator/"; OUT = ["audio/pack0.mp3", "audio/pack1.mp3", "js/pack.js"]; check = "--check" in sys.argv
if check and not os.path.exists(R + OUT[2]): sys.exit(0)
with tempfile.TemporaryDirectory() as t:
    for d in ("audio", "js"): shutil.copytree(R + d, f"{t}/{d}")
    subprocess.run([sys.executable, "scripts/elevator/soundpack.py", t], check=True, stdout=subprocess.DEVNULL if check else None)
    if check: sys.exit(any(not os.path.exists(R + f) or open(R + f, "rb").read() != open(f"{t}/{f}", "rb").read() for f in OUT))
    for f in OUT: shutil.copy(f"{t}/{f}", R + f)
if 'js/pack.js' not in open(R + "index.html").read(): print('index.html 에서 sound.js 앞에 <script src="js/pack.js?v=…"> 를 넣을 것')
