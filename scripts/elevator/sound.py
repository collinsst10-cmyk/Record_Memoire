"""심야 승강기 소리 굽기 — Freesound CC0 녹음(번호.mp3)을 자르고 겹쳐 assets/elevator/audio/*.mp3 로
  python3 scripts/elevator/sound.py <번호.mp3 가 든 폴더>      출처: assets/elevator/README.md"""
import os, subprocess, sys
import numpy as np
SR = 44100; SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "elevator", "audio"); os.makedirs(OUT, exist_ok=True)
def get(n, a=0, z=None, rate=1.0, lp=0, hp=0):
    f = ([f"asetrate={int(SR*rate)},aresample={SR}"] if rate != 1 else []) + ([f"lowpass=f={lp}"] if lp else []) + ([f"highpass=f={hp}"] if hp else [])
    cmd = ["ffmpeg", "-v", "error", "-ss", str(a)] + (["-t", str(z - a)] if z else []) + ["-i", f"{SRC}/{n}.mp3", "-af", ",".join([f"aresample={SR}"] + f), "-ac", "1", "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).copy()
def fade(x, i=.005, o=.05):
    n, m = int(i * SR), int(o * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def norm(x, p): return x / max(1e-6, np.abs(x).max()) * p
def mix(*ls):
    L = max(int(at * SR) + len(x) for x, v, at in ls); o = np.zeros(L, np.float32)
    for x, v, at in ls: i = int(at * SR); o[i:i + len(x)] += norm(x, v)
    return o
def loop(x, c=1.5):                                       # 끝을 앞에 겹쳐 이음매를 없앰
    n = int(c * SR); w = np.sqrt(np.linspace(0, 1, n)); y = x[:-n].copy(); y[:n] = x[:n] * w + x[-n:] * w[::-1]; return y
def flat(x, w=.8):                                        # 크기를 고르게
    k = int(w * SR) // 2; c = np.cumsum(np.pad((x * x).astype(np.float64), (k + 1, k), "edge")); e = np.sqrt((c[2 * k + 1:] - c[:-2 * k - 1])[:len(x)] / (2 * k)) + 1e-4; return x / e * e.mean() ** .3
def save(name, x, p, kb=96):
    x = np.tanh(norm(x, p) * 1.05); subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-b:a", f"{kb}k", f"{OUT}/{name}.mp3"], input=x.astype(np.float32).tobytes(), check=True)
save("ding", fade(get(588718), o=.1), .6)
save("open", mix((fade(get(434571, 1.65, 3.3), .03, .4), .8, 0), (fade(get(878048, 1, 2.4, .8, lp=1800), .1, .5), .25, 0)), .6)
save("close", mix((fade(get(828119, 1.35, 2.6, 1.15), .01, .3), .9, 0), (fade(get(636880, 0, .9, lp=700), .002, .6), .7, .34)), .75)
save("ride", loop(flat(get(841263, 70, 88, lp=900))), .4, 64)
save("drone", loop(flat(get(864808, 5, 41, lp=2400), 3)), .5, 64)
save("buzz", loop(get(777053, 0, 8.9), .3), .35, 64)
save("zap", fade(get(777053, 2.0, 2.6), .002, .2), .6)
save("whisper", fade(get(193812, 3.6, 9.6, .92), .5, 1), .6)
save("scream", mix((fade(get(705784, .45, 3.2, .95), .002, .8), .95, 0), (fade(get(366168, 0, 1.9), .002, .8), .7, 0), (fade(get(879263, 0, 3), .002, 1), .6, 0)), .98)
save("sting", mix((fade(get(636880, 0, 3.4, .85), .002, 1.6), .8, 0), (fade(get(540213, 0, 3), .002, 1.2), .6, 0)), .7)
save("bang", mix((fade(get(879263, 0, .7, 1.2, lp=1500), .001, .5), .9, 0), (fade(get(636880, 0, .5, 1.5), .001, .3), .5, 0)), .85)
save("breath", fade(get(592449, 30.5, 36.5, .9), .3, .8), .6)
save("groan", fade(get(496836, 4, 8.6, .8, lp=1800), .5, 1.2), .5)
save("heart", fade(get(22440, 0, .9), .002, .1), .8)
save("radio", fade(get(264995, .8, 2.6, hp=300), .02, .3), .4)
s = get(365412); k = int(.01 * SR); e = np.array([np.abs(s[i:i + k]).max() for i in range(0, len(s) - k, k)]); on = []     # 발소리: 센 곳 셋
for i in np.argsort(-e):
    if all(abs(i - j) > 60 for j in on) and 5 < i < len(e) - 45: on.append(int(i))
    if len(on) == 3: break
for n, i in enumerate(on): save(f"step{n + 1}", fade(s[(i - 2) * k:(i + 38) * k].copy(), .003, .25), .6)
print({f: os.path.getsize(f"{OUT}/{f}") // 1024 for f in sorted(os.listdir(OUT))})
